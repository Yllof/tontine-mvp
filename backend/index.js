import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import cron from 'node-cron';

import { initSchema } from './db.js';
import errorHandler from './middleware/error.js';
import groups from './routes/groups.js';
import members from './routes/members.js';
import cycles from './routes/cycles.js';
import contributions from './routes/contributions.js';
import payments from './routes/payments.js';
import reminders from './routes/reminders.js';
import { processDueReminders } from './services/reminderService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initSchema();

const app = express();

// ── Security headers ──────────────────────────────
app.use(helmet());

// ── Request logging ────────────────────────────────
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── CORS ───────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
];
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(null, false);
  },
  credentials: true,
}));

// ── Body parsing ──────────────────────────────────
app.use(express.json({ limit: '2mb' }));

// ── Static files ──────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Rate limiters ─────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de requêtes, réessayez dans 15 minutes', code: 'RATE_LIMIT' },
});
app.use(globalLimiter);

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives de paiement, réessayez dans 15 minutes', code: 'RATE_LIMIT' },
});

// ── Routes ────────────────────────────────────────
app.use('/api/groups', groups);
app.use('/api/members', members);
app.use('/api/cycles', cycles);
app.use('/api/contributions', contributions);
app.use('/api/payments', paymentLimiter, payments);
app.use('/api/reminders', reminders);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// ── Error handler ─────────────────────────────────
app.use(errorHandler);

// ── Cron ──────────────────────────────────────────
cron.schedule('0 9 * * *', () => {
  const n = processDueReminders();
  console.log(`[cron] ${n} rappel(s) traités`);
});

// ── Start ─────────────────────────────────────────
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Tontine API → http://localhost:${PORT}`);
  console.log(`Mode paiement : ${process.env.PAYMENT_MODE || 'mock'}`);
  processDueReminders();
});
