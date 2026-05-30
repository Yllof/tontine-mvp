import db, { initSchema } from './db.js';
import { scheduleRemindersForCycle } from './services/reminderService.js';

initSchema();

// Wipe existing data
db.exec(`
  DELETE FROM reminders;
  DELETE FROM payments;
  DELETE FROM contributions;
  DELETE FROM cycles;
  DELETE FROM members;
  DELETE FROM groups;
  DELETE FROM sqlite_sequence;
`);

console.log('Seeding demo tontine...');

// 1 demo group, monthly, 25 000 XOF
const groupResult = db.prepare(`
  INSERT INTO groups (name, contribution_amount, currency, frequency, start_date, order_mode)
  VALUES (?, ?, 'XOF', 'monthly', ?, 'manual')
`).run('Tontine Famille Lomé', 25000, '2026-03-01');
const groupId = groupResult.lastInsertRowid;

const demoMembers = [
  { full_name: 'Aïcha Kodjo',     phone: '+228 90112233', id_type: 'CNI',       id_number: 'TG-001-A', status: 'active' },
  { full_name: 'Kossi Adjovi',    phone: '+228 90223344', id_type: 'CNI',       id_number: 'TG-002-B', status: 'active' },
  { full_name: 'Mawunyo Edoh',    phone: '+228 90334455', id_type: 'Passeport', id_number: 'PT-100-C', status: 'active' },
  { full_name: 'Ama Sodji',       phone: '+228 90445566', id_type: 'CNI',       id_number: 'TG-003-D', status: 'active' },
  { full_name: 'Yawo Mensah',     phone: '+228 90556677', id_type: 'CNI',       id_number: 'TG-004-E', status: 'active' },
  { full_name: 'Esi Adeyemi',     phone: '+228 90667788', id_type: 'CNI',       id_number: 'TG-005-F', status: 'pending_kyc' }
];

const insertM = db.prepare(`
  INSERT INTO members (group_id, full_name, phone, id_type, id_number, status, turn_order)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const memberIds = [];
demoMembers.forEach((m, i) => {
  const r = insertM.run(groupId, m.full_name, m.phone, m.id_type, m.id_number, m.status, i);
  memberIds.push(r.lastInsertRowid);
});

// 3 completed cycles + 1 current (collecting)
function addMonths(dateStr, n) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
}

const insertC = db.prepare(`
  INSERT INTO cycles (group_id, cycle_number, recipient_id, due_date, payout_date, status)
  VALUES (?, ?, ?, ?, ?, ?)
`);
const insertContrib = db.prepare(`
  INSERT INTO contributions (cycle_id, member_id, amount, status, paid_at)
  VALUES (?, ?, ?, ?, ?)
`);
const insertPayment = db.prepare(`
  INSERT INTO payments (contribution_id, provider, msisdn, amount, reference, transaction_ref, status)
  VALUES (?, ?, ?, ?, ?, ?, 'confirmed')
`);

for (let i = 0; i < 3; i++) {
  const cycleNum = i + 1;
  const dueDate = addMonths('2026-03-01', i);
  const payoutDate = dueDate;
  const recipientId = memberIds[i];

  const cr = insertC.run(groupId, cycleNum, recipientId, dueDate, payoutDate, 'paid_out');
  const cycleId = cr.lastInsertRowid;

  // All paid for completed cycles
  for (const mid of memberIds) {
    const cnt = insertContrib.run(cycleId, mid, 25000, 'paid', `${dueDate} 10:00:00`);
    const contribId = cnt.lastInsertRowid;
    const member = db.prepare('SELECT phone FROM members WHERE id = ?').get(mid);
    const ref = `SEED-${cycleId}-${mid}`;
    const pay = insertPayment.run(contribId, 'mock', member.phone, 25000, ref, `MOCK-SEED-${cycleId}-${mid}`);
    db.prepare('UPDATE contributions SET payment_id = ? WHERE id = ?').run(pay.lastInsertRowid, contribId);
  }
}

// 4th cycle currently collecting
const dueDate4 = addMonths('2026-03-01', 3);
const cr4 = insertC.run(groupId, 4, memberIds[3], dueDate4, null, 'collecting');
const cycleId4 = cr4.lastInsertRowid;
memberIds.forEach((mid, idx) => {
  // First two have already paid
  const status = idx < 2 ? 'paid' : 'unpaid';
  const paidAt = idx < 2 ? `${dueDate4} 09:00:00` : null;
  insertContrib.run(cycleId4, mid, 25000, status, paidAt);
});

scheduleRemindersForCycle(cycleId4);

console.log(`✓ Created group "${db.prepare('SELECT name FROM groups WHERE id = ?').get(groupId).name}"`);
console.log(`✓ ${demoMembers.length} members, 3 completed cycles, 1 in progress`);
console.log('Done.');
