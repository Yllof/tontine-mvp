import { Router } from 'express';
import { validationResult } from 'express-validator';
import db from '../db.js';
import { sanitize } from '../utils/sanitize.js';
import { validateGroup } from '../middleware/validate.js';

const router = Router();

router.get('/', (_req, res, next) => {
  try {
    const groups = db.prepare(`
      SELECT g.*,
        (SELECT COUNT(*) FROM members WHERE group_id = g.id) AS member_count,
        (SELECT COUNT(*) FROM cycles WHERE group_id = g.id) AS cycle_count
      FROM groups g
      ORDER BY g.created_at DESC
    `).all();
    res.json(groups);
  } catch (err) { next(err); }
});

router.get('/:id', (req, res, next) => {
  try {
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found', code: 'NOT_FOUND' });

    const members = db.prepare('SELECT * FROM members WHERE group_id = ? ORDER BY turn_order ASC').all(group.id);
    const cycles = db.prepare(`
      SELECT c.*, m.full_name AS recipient_name
      FROM cycles c
      LEFT JOIN members m ON m.id = c.recipient_id
      WHERE c.group_id = ?
      ORDER BY c.cycle_number ASC
    `).all(group.id);

    res.json({ ...group, members, cycles });
  } catch (err) { next(err); }
});

router.post('/', validateGroup, (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(422).json({ error: first.msg, field: first.path, code: 'INVALID_INPUT' });
    }

    const { name, contribution_amount, frequency, start_date, order_mode } = req.body;
    const result = db.prepare(`
      INSERT INTO groups (name, contribution_amount, currency, frequency, start_date, order_mode)
      VALUES (?, ?, 'XOF', ?, ?, ?)
    `).run(sanitize(name), contribution_amount, frequency, start_date, order_mode || 'manual');
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(group);
  } catch (err) { next(err); }
});

router.delete('/:id', (req, res, next) => {
  try {
    db.prepare('DELETE FROM groups WHERE id = ?').run(req.params.id);
    res.status(204).end();
  } catch (err) { next(err); }
});

// Reorder members (manual mode)
router.post('/:id/reorder', (req, res, next) => {
  try {
    const { order } = req.body;
    if (!Array.isArray(order)) return res.status(400).json({ error: 'order must be array', code: 'INVALID_INPUT' });

    const stmt = db.prepare('UPDATE members SET turn_order = ? WHERE id = ? AND group_id = ?');
    const tx = db.transaction((ids) => {
      ids.forEach((id, idx) => stmt.run(idx, id, req.params.id));
    });
    tx(order);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Random shuffle (Fisher-Yates)
router.post('/:id/shuffle', (req, res, next) => {
  try {
    const members = db.prepare('SELECT id FROM members WHERE group_id = ?').all(req.params.id);
    const ids = members.map(m => m.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const stmt = db.prepare('UPDATE members SET turn_order = ? WHERE id = ?');
    const tx = db.transaction((arr) => arr.forEach((id, idx) => stmt.run(idx, id)));
    tx(ids);
    res.json({ ok: true, order: ids });
  } catch (err) { next(err); }
});

// Dashboard summary
router.get('/:id/summary', (req, res, next) => {
  try {
    const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(req.params.id);
    if (!group) return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });

    const memberCount = db.prepare('SELECT COUNT(*) AS c FROM members WHERE group_id = ? AND status = \'active\'').get(group.id).c;
    const currentCycle = db.prepare(`
      SELECT c.*, m.full_name AS recipient_name
      FROM cycles c
      LEFT JOIN members m ON m.id = c.recipient_id
      WHERE c.group_id = ? AND c.status IN ('open','collecting')
      ORDER BY c.cycle_number ASC LIMIT 1
    `).get(group.id);

    let collected = 0, expected = 0, paidCount = 0, totalContribs = 0;
    if (currentCycle) {
      const stats = db.prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS collected,
          COALESCE(SUM(amount), 0) AS expected,
          SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count,
          COUNT(*) AS total
        FROM contributions WHERE cycle_id = ?
      `).get(currentCycle.id);
      collected = stats.collected;
      expected = stats.expected;
      paidCount = stats.paid_count || 0;
      totalContribs = stats.total;
    }

    res.json({
      group,
      active_members: memberCount,
      current_cycle: currentCycle,
      collected, expected,
      paid_count: paidCount,
      total_contributions: totalContribs,
      collection_rate: totalContribs ? Math.round((paidCount / totalContribs) * 100) : 0
    });
  } catch (err) { next(err); }
});

export default router;
