import { Router } from 'express';
import db from '../db.js';
import { sendReminderNow, processDueReminders } from '../services/reminderService.js';
import { sanitize } from '../utils/sanitize.js';

const router = Router();

router.get('/', (req, res, next) => {
  try {
    const { cycle_id } = req.query;
    const rows = cycle_id
      ? db.prepare(`
          SELECT r.*, m.full_name, m.phone
          FROM reminders r JOIN members m ON m.id = r.member_id
          WHERE r.cycle_id = ?
          ORDER BY r.scheduled_for DESC
        `).all(cycle_id)
      : db.prepare(`
          SELECT r.*, m.full_name, m.phone
          FROM reminders r JOIN members m ON m.id = r.member_id
          ORDER BY r.scheduled_for DESC LIMIT 100
        `).all();
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/send', (req, res, next) => {
  try {
    const { member_id, cycle_id, message } = req.body;
    const reminder = sendReminderNow(member_id, cycle_id, message ? sanitize(message) : undefined);
    res.json(reminder);
  } catch (err) {
    res.status(400).json({ error: err.message, code: 'BAD_REQUEST' });
  }
});

router.post('/process', (_req, res, next) => {
  try {
    const count = processDueReminders();
    res.json({ processed: count });
  } catch (err) { next(err); }
});

export default router;
