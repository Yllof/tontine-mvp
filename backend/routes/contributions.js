import { Router } from 'express';
import { validationResult } from 'express-validator';
import db from '../db.js';
import { validateContributionIds } from '../middleware/validate.js';

const router = Router();

router.get('/', (req, res, next) => {
  try {
    const { cycle_id, member_id } = req.query;
    const where = [];
    const params = [];
    if (cycle_id) { where.push('ct.cycle_id = ?'); params.push(cycle_id); }
    if (member_id) { where.push('ct.member_id = ?'); params.push(member_id); }
    const sql = `
      SELECT ct.*, m.full_name, m.phone, c.cycle_number, c.due_date
      FROM contributions ct
      JOIN members m ON m.id = ct.member_id
      JOIN cycles c ON c.id = ct.cycle_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY c.cycle_number ASC, m.turn_order ASC
    `;
    res.json(db.prepare(sql).all(...params));
  } catch (err) { next(err); }
});

// Mark contribution as paid manually (cash, etc.)
router.post('/:id/mark-paid', validateContributionIds, (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(422).json({ error: first.msg, field: first.path, code: 'INVALID_INPUT' });
    }

    const c = db.prepare('SELECT * FROM contributions WHERE id = ?').get(req.params.id);
    if (!c) return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
    db.prepare(`UPDATE contributions SET status = 'paid', paid_at = datetime('now') WHERE id = ?`).run(c.id);
    res.json(db.prepare('SELECT * FROM contributions WHERE id = ?').get(c.id));
  } catch (err) { next(err); }
});

router.post('/:id/mark-unpaid', validateContributionIds, (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(422).json({ error: first.msg, field: first.path, code: 'INVALID_INPUT' });
    }

    db.prepare(`UPDATE contributions SET status = 'unpaid', paid_at = NULL WHERE id = ?`).run(req.params.id);
    res.json(db.prepare('SELECT * FROM contributions WHERE id = ?').get(req.params.id));
  } catch (err) { next(err); }
});

export default router;
