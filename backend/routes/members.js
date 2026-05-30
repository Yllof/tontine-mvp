import { Router } from 'express';
import { validationResult } from 'express-validator';
import db from '../db.js';
import { upload } from '../middleware/upload.js';
import { sanitize } from '../utils/sanitize.js';
import { validateMember, validateMemberPatch } from '../middleware/validate.js';

const router = Router();

router.get('/', (req, res, next) => {
  try {
    const { group_id } = req.query;
    const rows = group_id
      ? db.prepare('SELECT * FROM members WHERE group_id = ? ORDER BY turn_order ASC').all(group_id)
      : db.prepare('SELECT * FROM members ORDER BY created_at DESC').all();
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/:id', (req, res, next) => {
  try {
    const m = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!m) return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });

    const history = db.prepare(`
      SELECT c.cycle_number, c.due_date, ct.amount, ct.status, ct.paid_at
      FROM contributions ct
      JOIN cycles c ON c.id = ct.cycle_id
      WHERE ct.member_id = ?
      ORDER BY c.cycle_number ASC
    `).all(m.id);

    res.json({ ...m, history });
  } catch (err) { next(err); }
});

router.post('/', upload.single('photo'), validateMember, (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(422).json({ error: first.msg, field: first.path, code: 'INVALID_INPUT' });
    }

    const { group_id, full_name, phone, id_type, id_number, status } = req.body;
    const photo_path = req.file ? `/uploads/${req.file.filename}` : null;
    const maxOrder = db.prepare('SELECT COALESCE(MAX(turn_order), -1) AS m FROM members WHERE group_id = ?').get(group_id).m;

    const result = db.prepare(`
      INSERT INTO members (group_id, full_name, phone, id_type, id_number, photo_path, status, turn_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(group_id, sanitize(full_name), sanitize(phone), sanitize(id_type || ''), sanitize(id_number || ''), photo_path, status || 'pending_kyc', maxOrder + 1);

    res.status(201).json(db.prepare('SELECT * FROM members WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) { next(err); }
});

router.patch('/:id', upload.single('photo'), validateMemberPatch, (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const first = errors.array()[0];
      return res.status(422).json({ error: first.msg, field: first.path, code: 'INVALID_INPUT' });
    }

    const m = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!m) return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });

    const fields = ['full_name', 'phone', 'id_type', 'id_number', 'status'];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = ?`);
        values.push(sanitize(req.body[f]));
      }
    }
    if (req.file) {
      updates.push('photo_path = ?');
      values.push(`/uploads/${req.file.filename}`);
    }
    if (!updates.length) return res.json(m);
    values.push(req.params.id);
    db.prepare(`UPDATE members SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    res.json(db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id));
  } catch (err) { next(err); }
});

router.delete('/:id', (req, res, next) => {
  try {
    db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
    res.status(204).end();
  } catch (err) { next(err); }
});

export default router;
