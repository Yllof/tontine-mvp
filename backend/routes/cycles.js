import { Router } from 'express';
import { validationResult } from 'express-validator';
import db from '../db.js';
import { scheduleRemindersForCycle } from '../services/reminderService.js';
import { validateCycleCreate } from '../middleware/validate.js';

const router = Router();

function addInterval(dateStr, frequency, n = 1) {
  const d = new Date(dateStr);
  if (frequency === 'weekly') d.setDate(d.getDate() + 7 * n);
  else d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
}

router.get('/', (req, res, next) => {
  try {
    const { group_id } = req.query;
    const rows = db.prepare(`
      SELECT c.*, m.full_name AS recipient_name
      FROM cycles c
      LEFT JOIN members m ON m.id = c.recipient_id
      ${group_id ? 'WHERE c.group_id = ?' : ''}
      ORDER BY c.cycle_number ASC
    `).all(...(group_id ? [group_id] : []));
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/:id', (req, res, next) => {
  try {
    const cycle = db.prepare(`
      SELECT c.*, m.full_name AS recipient_name
      FROM cycles c LEFT JOIN members m ON m.id = c.recipient_id
      WHERE c.id = ?
    `).get(req.params.id);
    if (!cycle) return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });

    const contributions = db.prepare(`
      SELECT ct.*, m.full_name, m.phone
      FROM contributions ct
      JOIN members m ON m.id = ct.member_id
      WHERE ct.cycle_id = ?
      ORDER BY m.turn_order ASC
    `).all(cycle.id);

    const expected = contributions.reduce((s, c) => s + c.amount, 0);
    const collected = contributions.filter(c => c.status === 'paid').reduce((s, c) => s + c.amount, 0);

    res.json({
      ...cycle,
      contributions,
      expected,
      collected,
      shortfall: Math.max(0, expected - collected),
      rate: contributions.length
        ? Math.round((contributions.filter(c => c.status === 'paid').length / contributions.length) * 100)
        : 0
    });
  } catch (err) { next(err); }
});

// Create next cycle for a group (atomic: cycle + contributions in single transaction)
router.post('/', validateCycleCreate, (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(422).json({ error: first.msg, field: first.path, code: 'INVALID_INPUT' });
    }

    const { group_id } = req.body;
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(group_id);
    if (!group) return res.status(404).json({ error: 'Group not found', code: 'NOT_FOUND' });

    const members = db.prepare('SELECT * FROM members WHERE group_id = ? AND status = \'active\' ORDER BY turn_order ASC').all(group_id);
    if (!members.length) return res.status(400).json({ error: 'No active members', code: 'INVALID_INPUT' });

    const existing = db.prepare('SELECT * FROM cycles WHERE group_id = ? ORDER BY cycle_number ASC').all(group_id);
    const cycleNumber = existing.length + 1;

    const receivedIds = new Set(
      existing.filter(c => c.recipient_id).map(c => c.recipient_id)
    );
    let candidates = members.filter(m => !receivedIds.has(m.id));
    if (!candidates.length) candidates = members;

    const recipient = candidates[0];
    const dueDate = existing.length
      ? addInterval(existing[existing.length - 1].due_date, group.frequency, 1)
      : group.start_date;

    const insertCycle = db.prepare(`
      INSERT INTO cycles (group_id, cycle_number, recipient_id, due_date, status)
      VALUES (?, ?, ?, ?, 'collecting')
    `);
    const insertContrib = db.prepare(`
      INSERT INTO contributions (cycle_id, member_id, amount, status)
      VALUES (?, ?, ?, 'unpaid')
    `);

    // Atomic: cycle + all contributions in one transaction
    const cycleId = db.transaction(() => {
      const r = insertCycle.run(group_id, cycleNumber, recipient.id, dueDate);
      const cId = r.lastInsertRowid;
      for (const m of members) insertContrib.run(cId, m.id, group.contribution_amount);
      return cId;
    })();

    scheduleRemindersForCycle(cycleId);
    res.status(201).json(db.prepare('SELECT * FROM cycles WHERE id = ?').get(cycleId));
  } catch (err) { next(err); }
});

// Mark cycle as paid out
router.post('/:id/payout', (req, res, next) => {
  try {
    const cycle = db.prepare('SELECT * FROM cycles WHERE id = ?').get(req.params.id);
    if (!cycle) return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
    db.prepare(`UPDATE cycles SET status = 'paid_out', payout_date = date('now') WHERE id = ?`).run(cycle.id);
    res.json(db.prepare('SELECT * FROM cycles WHERE id = ?').get(cycle.id));
  } catch (err) { next(err); }
});

// CSV export
router.get('/:id/export', (req, res, next) => {
  try {
    const cycle = db.prepare(`
      SELECT c.*, m.full_name AS recipient_name, g.name AS group_name, g.currency
      FROM cycles c
      JOIN groups g ON g.id = c.group_id
      LEFT JOIN members m ON m.id = c.recipient_id
      WHERE c.id = ?
    `).get(req.params.id);
    if (!cycle) return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });

    const rows = db.prepare(`
      SELECT m.full_name, m.phone, ct.amount, ct.status, ct.paid_at
      FROM contributions ct
      JOIN members m ON m.id = ct.member_id
      WHERE ct.cycle_id = ?
      ORDER BY m.turn_order ASC
    `).all(cycle.id);

    const header = 'Groupe,Cycle,Echeance,Beneficiaire,Membre,Telephone,Montant,Statut,Paye_le\n';
    const csv = header + rows.map(r =>
      [cycle.group_name, cycle.cycle_number, cycle.due_date, cycle.recipient_name || '',
        r.full_name, r.phone, r.amount, r.status, r.paid_at || '']
        .map(v => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cycle-${cycle.cycle_number}.csv"`);
    res.send(csv);
  } catch (err) { next(err); }
});

export default router;
