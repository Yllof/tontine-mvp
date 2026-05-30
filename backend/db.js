import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(__dirname, 'tontine.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contribution_amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'XOF',
      frequency TEXT NOT NULL CHECK(frequency IN ('weekly','monthly')),
      start_date TEXT NOT NULL,
      order_mode TEXT NOT NULL DEFAULT 'manual' CHECK(order_mode IN ('manual','random')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      id_type TEXT,
      id_number TEXT,
      photo_path TEXT,
      status TEXT NOT NULL DEFAULT 'pending_kyc' CHECK(status IN ('active','suspended','pending_kyc')),
      turn_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cycles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      cycle_number INTEGER NOT NULL,
      recipient_id INTEGER,
      due_date TEXT NOT NULL,
      payout_date TEXT,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','collecting','paid_out','closed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
      FOREIGN KEY (recipient_id) REFERENCES members(id)
    );

    CREATE TABLE IF NOT EXISTS contributions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cycle_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      paid_at TEXT,
      status TEXT NOT NULL DEFAULT 'unpaid' CHECK(status IN ('unpaid','paid','failed')),
      payment_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (cycle_id) REFERENCES cycles(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id),
      FOREIGN KEY (payment_id) REFERENCES payments(id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contribution_id INTEGER,
      provider TEXT NOT NULL,
      msisdn TEXT NOT NULL,
      amount INTEGER NOT NULL,
      reference TEXT NOT NULL UNIQUE,
      transaction_ref TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','failed')),
      raw_payload TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cycle_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      offset_days INTEGER NOT NULL,
      scheduled_for TEXT NOT NULL,
      sent_at TEXT,
      channel TEXT NOT NULL DEFAULT 'console',
      message TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sent','failed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (cycle_id) REFERENCES cycles(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id)
    );

    CREATE INDEX IF NOT EXISTS idx_members_group ON members(group_id);
    CREATE INDEX IF NOT EXISTS idx_cycles_group ON cycles(group_id);
    CREATE INDEX IF NOT EXISTS idx_contributions_cycle ON contributions(cycle_id);
    CREATE INDEX IF NOT EXISTS idx_contributions_member ON contributions(member_id);
    CREATE INDEX IF NOT EXISTS idx_payments_contribution ON payments(contribution_id);
    CREATE INDEX IF NOT EXISTS idx_reminders_cycle ON reminders(cycle_id);
    CREATE INDEX IF NOT EXISTS idx_reminders_sent ON reminders(sent_at);
  `);
}

export default db;
