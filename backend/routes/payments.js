import { Router } from 'express';
import { validationResult } from 'express-validator';
import db from '../db.js';
import { getProvider, listProviders } from '../providers/index.js';
import { validatePaymentInitiate } from '../middleware/validate.js';

const router = Router();

router.get('/providers', (_req, res, next) => {
  try {
    const mode = process.env.PAYMENT_MODE || 'mock';
    res.json({ providers: listProviders(), default: mode === 'fedapay' ? 'fedapay' : 'mock' });
  } catch (err) { next(err); }
});

router.get('/', (_req, res, next) => {
  try {
    res.json(db.prepare('SELECT * FROM payments ORDER BY created_at DESC LIMIT 100').all());
  } catch (err) { next(err); }
});

// Initiate a payment for a contribution
router.post('/initiate', validatePaymentInitiate, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(422).json({ error: first.msg, field: first.path, code: 'INVALID_INPUT' });
    }

    const { contribution_id, provider: providerName } = req.body;

    const contribution = db.prepare(`
      SELECT ct.*, m.phone, m.full_name
      FROM contributions ct
      JOIN members m ON m.id = ct.member_id
      WHERE ct.id = ?
    `).get(contribution_id);
    if (!contribution) return res.status(404).json({ error: 'Contribution introuvable', code: 'NOT_FOUND' });

    const providerImpl = getProvider(providerName || process.env.PAYMENT_MODE || 'mock');
    const reference = `TT-${contribution.cycle_id}-${contribution.member_id}-${Date.now()}`;
    const callbackUrl = `${process.env.APP_URL || 'http://localhost:4000'}/api/payments/webhook`;

    let result;
    try {
      result = await providerImpl.collect({
        msisdn: contribution.phone,
        amount: contribution.amount,
        reference,
        callback_url: callbackUrl,
        member: { full_name: contribution.full_name }
      });
    } catch (err) {
      console.error('[Payment] Provider error:', err.message);
      return res.status(502).json({ error: 'Erreur opérateur', detail: err.message, code: 'PROVIDER_ERROR' });
    }

    const insert = db.prepare(`
      INSERT INTO payments (contribution_id, provider, msisdn, amount, reference, transaction_ref, status, raw_payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      contribution.id,
      result.provider,
      contribution.phone,
      contribution.amount,
      reference,
      result.transaction_ref || null,
      result.status,
      JSON.stringify(result.raw || {})
    );

    const paymentId = insert.lastInsertRowid;
    db.prepare('UPDATE contributions SET payment_id = ? WHERE id = ?').run(paymentId, contribution.id);

    if (result.status === 'confirmed') {
      db.prepare(`UPDATE contributions SET status = 'paid', paid_at = datetime('now') WHERE id = ?`).run(contribution.id);
    }

    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
    const raw = JSON.parse(payment.raw_payload || '{}');
    res.json({ ...payment, checkout_url: raw.checkout_url || null });
  } catch (err) { next(err); }
});

// Poll payment status (live check against provider if fedapay)
router.get('/:id/status', async (req, res, next) => {
  try {
    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
    if (!payment) return res.status(404).json({ error: 'Paiement introuvable', code: 'NOT_FOUND' });

    if (payment.provider === 'fedapay' && payment.transaction_ref && payment.status === 'pending') {
      try {
        const fedapay = getProvider('fedapay');
        const result = await fedapay.getStatus(payment.transaction_ref);

        if (result.status !== payment.status) {
          db.prepare(`UPDATE payments SET status = ?, updated_at = datetime('now') WHERE id = ?`)
            .run(result.status, payment.id);
          if (result.status === 'confirmed') {
            db.prepare(`UPDATE contributions SET status = 'paid', paid_at = datetime('now') WHERE id = ?`)
              .run(payment.contribution_id);
          } else if (result.status === 'failed') {
            db.prepare(`UPDATE contributions SET status = 'failed' WHERE id = ?`)
              .run(payment.contribution_id);
          }
          return res.json({ status: result.status, payment_id: payment.id, updated: true });
        }
      } catch (err) {
        console.warn('[Payment] Status check error:', err.message);
        return res.json({ status: payment.status, payment_id: payment.id, error: err.message });
      }
    }

    const raw = JSON.parse(payment.raw_payload || '{}');
    res.json({ status: payment.status, payment_id: payment.id, checkout_url: raw.checkout_url || null });
  } catch (err) { next(err); }
});

// FedaPay webhook callback
router.post('/webhook', (req, res, next) => {
  try {
    const { name, object: tx } = req.body;
    console.log('[FedaPay Webhook]', name, tx?.id);

    if (!tx?.id) return res.status(400).json({ error: 'Payload invalide', code: 'INVALID_INPUT' });

    const statusMap = {
      'transaction.approved': 'confirmed',
      'transaction.canceled': 'failed',
      'transaction.declined': 'failed'
    };
    const newStatus = statusMap[name];
    if (!newStatus) return res.json({ ok: true, ignored: true });

    const payment = db.prepare(`SELECT * FROM payments WHERE transaction_ref = ? AND provider = 'fedapay'`)
      .get(String(tx.id));
    if (!payment) return res.status(404).json({ error: 'Transaction inconnue', code: 'NOT_FOUND' });

    db.prepare(`UPDATE payments SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(newStatus, payment.id);

    if (newStatus === 'confirmed') {
      db.prepare(`UPDATE contributions SET status = 'paid', paid_at = datetime('now') WHERE id = ?`)
        .run(payment.contribution_id);
    } else if (newStatus === 'failed') {
      db.prepare(`UPDATE contributions SET status = 'failed' WHERE id = ?`)
        .run(payment.contribution_id);
    }

    console.log(`[FedaPay Webhook] Paiement #${payment.id} → ${newStatus}`);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Simulate provider callback (dev helper)
router.post('/callback', (req, res, next) => {
  try {
    const { reference, status, transaction_ref } = req.body;
    const payment = db.prepare('SELECT * FROM payments WHERE reference = ?').get(reference);
    if (!payment) return res.status(404).json({ error: 'Référence inconnue', code: 'NOT_FOUND' });

    db.prepare(`UPDATE payments SET status = ?, transaction_ref = COALESCE(?, transaction_ref), updated_at = datetime('now') WHERE id = ?`)
      .run(status, transaction_ref, payment.id);

    if (status === 'confirmed') {
      db.prepare(`UPDATE contributions SET status = 'paid', paid_at = datetime('now') WHERE id = ?`)
        .run(payment.contribution_id);
    } else if (status === 'failed') {
      db.prepare(`UPDATE contributions SET status = 'failed' WHERE id = ?`)
        .run(payment.contribution_id);
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
