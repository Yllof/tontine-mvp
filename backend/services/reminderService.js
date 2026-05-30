import db from '../db.js';

export function scheduleRemindersForCycle(cycleId) {
  const cycle = db.prepare('SELECT * FROM cycles WHERE id = ?').get(cycleId);
  if (!cycle) return;

  const members = db.prepare(`
    SELECT m.* FROM members m
    WHERE m.group_id = ? AND m.status = 'active'
  `).all(cycle.group_id);

  const offsets = [3, 1, 0]; // D-3, D-1, D-day
  const insert = db.prepare(`
    INSERT INTO reminders (cycle_id, member_id, offset_days, scheduled_for, message, status)
    VALUES (?, ?, ?, ?, ?, 'pending')
  `);

  const dueDate = new Date(cycle.due_date);
  for (const m of members) {
    for (const off of offsets) {
      const d = new Date(dueDate);
      d.setDate(d.getDate() - off);
      const scheduledFor = d.toISOString().slice(0, 10);
      const msg = off === 0
        ? `Rappel: votre cotisation est due aujourd'hui (cycle ${cycle.cycle_number}).`
        : `Rappel: cotisation due dans ${off} jour${off > 1 ? 's' : ''} (cycle ${cycle.cycle_number}).`;
      insert.run(cycle.id, m.id, off, scheduledFor, msg);
    }
  }
}

export function processDueReminders(now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const due = db.prepare(`
    SELECT r.*, m.full_name, m.phone
    FROM reminders r
    JOIN members m ON m.id = r.member_id
    WHERE r.status = 'pending' AND r.scheduled_for <= ?
  `).all(today);

  const markSent = db.prepare(`UPDATE reminders SET status = 'sent', sent_at = datetime('now') WHERE id = ?`);

  for (const r of due) {
    console.log(`[Reminder] → ${r.full_name} (${r.phone}): ${r.message}`);
    markSent.run(r.id);
  }
  return due.length;
}

export function sendReminderNow(memberId, cycleId, customMessage) {
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(memberId);
  const cycle = db.prepare('SELECT * FROM cycles WHERE id = ?').get(cycleId);
  if (!member || !cycle) throw new Error('Member or cycle not found');

  const msg = customMessage || `Rappel manuel: cotisation cycle ${cycle.cycle_number} (échéance ${cycle.due_date}).`;
  const today = new Date().toISOString().slice(0, 10);

  const result = db.prepare(`
    INSERT INTO reminders (cycle_id, member_id, offset_days, scheduled_for, message, status, sent_at)
    VALUES (?, ?, 0, ?, ?, 'sent', datetime('now'))
  `).run(cycleId, memberId, today, msg);

  console.log(`[Reminder MANUAL] → ${member.full_name} (${member.phone}): ${msg}`);
  return db.prepare('SELECT * FROM reminders WHERE id = ?').get(result.lastInsertRowid);
}
