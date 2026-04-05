import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, 'data', 'docstep.db');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_name TEXT NOT NULL,
  email TEXT NOT NULL,
  doctor TEXT,
  scheduled_at TEXT NOT NULL,
  mode TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS availability_slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doctor TEXT NOT NULL,
  specialty TEXT NOT NULL,
  day_label TEXT NOT NULL,
  time TEXT NOT NULL,
  slot_type TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_appointments_email ON appointments(email);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
`;

const DEFAULT_SLOTS = [
  ['Dr. Ayesha Rahman', 'Cardiologist', 'Today', '6:30 PM', 'In-person'],
  ['Dr. Sara Ahmed', 'Pediatrician', 'Today', '8:15 PM', 'Telehealth'],
  ['Dr. Omar Siddiqui', 'Dermatologist', 'Tomorrow', '9:15 AM', 'In-person'],
  ['Dr. Imran Khan', 'Psychiatrist', 'Tomorrow', '4:00 PM', 'Telehealth'],
  ['Dr. Ayesha Rahman', 'Cardiologist', 'Thu', '11:00 AM', 'Telehealth'],
  ['Dr. Sara Ahmed', 'Pediatrician', 'Fri', '3:30 PM', 'In-person']
];

function makeDao(db, save) {
  const get = (sql, params = []) => {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    if (!stmt.step()) {
      stmt.free();
      return undefined;
    }
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  };

  const all = (sql, params = []) => {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  };

  const run = (sql, params = []) => {
    db.run(sql, params);
    save();
  };

  const lastInsertRowid = () => {
    const stmt = db.prepare('SELECT last_insert_rowid() AS id');
    stmt.step();
    const id = stmt.getAsObject().id;
    stmt.free();
    return Number(id);
  };

  return { get, all, run, lastInsertRowid };
}

export async function openDatabase() {
  mkdirSync(dirname(dbPath), { recursive: true });
  const SQL = await initSqlJs();
  let db;
  if (existsSync(dbPath)) {
    db = new SQL.Database(new Uint8Array(readFileSync(dbPath)));
  } else {
    db = new SQL.Database();
  }

  db.exec(SCHEMA);

  const countStmt = db.prepare('SELECT COUNT(*) AS c FROM availability_slots');
  countStmt.step();
  const slotCount = countStmt.getAsObject().c;
  countStmt.free();

  if (slotCount === 0) {
    const ins = db.prepare(
      `INSERT INTO availability_slots (doctor, specialty, day_label, time, slot_type) VALUES (?, ?, ?, ?, ?)`
    );
    for (const [doctor, specialty, day_label, time, slot_type] of DEFAULT_SLOTS) {
      ins.run([doctor, specialty, day_label, time, slot_type]);
    }
    ins.free();
  }

  const save = () => {
    writeFileSync(dbPath, Buffer.from(db.export()));
  };

  save();

  return { dbPath, ...makeDao(db, save) };
}
