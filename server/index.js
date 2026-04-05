import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { openDatabase } from './database.js';

const PORT = Number(process.env.PORT) || 3001;
const app = express();
const dao = await openDatabase();

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: 'sqlite', file: dao.dbPath });
});

app.get('/api/slots', (_req, res) => {
  const rows = dao.all(
    `SELECT id, doctor, specialty, day_label AS day, time, slot_type AS type
     FROM availability_slots ORDER BY id`
  );
  res.json(rows);
});

app.post('/api/auth/signup', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const password_hash = bcrypt.hashSync(String(password), 10);
  try {
    dao.run('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [
      name.trim(),
      email.trim().toLowerCase(),
      password_hash
    ]);
    const id = dao.lastInsertRowid();
    const user = dao.get('SELECT id, name, email FROM users WHERE id = ?', [id]);
    return res.status(201).json({ user });
  } catch (e) {
    if (String(e.message || e).includes('UNIQUE')) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    throw e;
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const user = dao.get('SELECT id, name, email, password_hash FROM users WHERE email = ?', [
    email.trim().toLowerCase()
  ]);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/api/appointments', (req, res) => {
  const { name, email, doctor, date, mode, notes } = req.body || {};
  if (!name?.trim() || !email?.trim() || !date || !mode) {
    return res.status(400).json({ error: 'Name, email, date, and mode are required.' });
  }
  dao.run(
    `INSERT INTO appointments (patient_name, email, doctor, scheduled_at, mode, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      name.trim(),
      email.trim().toLowerCase(),
      doctor?.trim() || null,
      String(date),
      String(mode),
      notes?.trim() || null
    ]
  );
  const id = dao.lastInsertRowid();
  const row = dao.get('SELECT * FROM appointments WHERE id = ?', [id]);
  res.status(201).json({
    appointment: {
      id: row.id,
      patient_name: row.patient_name,
      email: row.email,
      doctor: row.doctor,
      scheduled_at: row.scheduled_at,
      mode: row.mode,
      notes: row.notes,
      created_at: row.created_at
    }
  });
});

app.get('/api/appointments', (req, res) => {
  const email = req.query.email ? String(req.query.email).trim().toLowerCase() : null;
  let rows;
  if (email) {
    rows = dao.all(
      `SELECT id, patient_name, email, doctor, scheduled_at AS date, mode, notes, created_at
       FROM appointments WHERE email = ? ORDER BY scheduled_at DESC`,
      [email]
    );
  } else {
    rows = dao.all(
      `SELECT id, patient_name, email, doctor, scheduled_at AS date, mode, notes, created_at
       FROM appointments ORDER BY created_at DESC LIMIT 100`
    );
  }
  res.json(rows);
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error.' });
});

app.listen(PORT, () => {
  console.log(`DocStep API listening on http://localhost:${PORT}`);
});
