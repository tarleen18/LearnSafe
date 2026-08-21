import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// ── Types ──────────────────────────────────────────────────────────────────────

export type Role = 'student' | 'teacher' | 'parent' | 'admin';

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  password: string;
};

/** User object safe to send to the client (no password). */
export type SafeUser = Omit<User, 'password'>;

export type Booking = {
  id: string;
  studentName: string;
  teacherName: string;
  subject: string;
  date: string;
  time: string;
  status: 'confirmed' | 'waiting';
};

export type Report = {
  id: string;
  studentName: string;
  description: string;
  status: 'new' | 'reviewing' | 'resolved';
};

export type TeacherUpdate = {
  id: string;
  teacherName: string;
  message: string;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  sender: string;
  text: string;
  mine: boolean;
  room: string;
  createdAt: string;
};

export type Teacher = {
  id: string;
  name: string;
  subject: string;
  rating: number;
  status: 'verified' | 'pending';
};

/** Internal data shape (includes passwords). */
export type AppData = {
  users: User[];
  bookings: Booking[];
  reports: Report[];
  teacherUpdates: TeacherUpdate[];
  chatMessages: ChatMessage[];
};

/** Public data shape sent to the client (passwords stripped). */
export type PublicAppData = {
  users: SafeUser[];
  bookings: Booking[];
  reports: Report[];
  teacherUpdates: TeacherUpdate[];
  chatMessages: ChatMessage[];
};

// ── Static data ────────────────────────────────────────────────────────────────

export const teacherCatalog: Teacher[] = [
  { id: 't1', name: 'Aisha Verma', subject: 'Mathematics', rating: 4.9, status: 'verified' },
  { id: 't2', name: 'Rohan Iyer', subject: 'Physics', rating: 4.8, status: 'verified' },
  { id: 't3', name: 'Meera Nair', subject: 'Chemistry', rating: 4.7, status: 'pending' },
  { id: 't4', name: 'Daniel Kim', subject: 'Coding', rating: 4.9, status: 'verified' },
];

export const defaultDb: AppData = {
  users: [
    { id: 'u-student-1', name: 'Sana Khan', email: 'sana@learnsafe.app', role: 'student', password: 'student123' },
    { id: 'u-teacher-1', name: 'Aisha Verma', email: 'aisha@learnsafe.app', role: 'teacher', password: 'teacher123' },
    { id: 'u-parent-1', name: 'Maya Khan', email: 'maya@learnsafe.app', role: 'parent', password: 'parent123' },
    { id: 'u-admin-1', name: 'Priya Shah', email: 'admin@learnsafe.app', role: 'admin', password: 'admin123' },
  ],
  bookings: [
    {
      id: 'b1',
      studentName: 'Sana Khan',
      teacherName: 'Aisha Verma',
      subject: 'Mathematics',
      date: '2026-08-24',
      time: '5:00 PM',
      status: 'confirmed',
    },
    {
      id: 'b2',
      studentName: 'Arham Ali',
      teacherName: 'Rohan Iyer',
      subject: 'Physics',
      date: '2026-08-27',
      time: '11:30 AM',
      status: 'waiting',
    },
  ],
  reports: [
    { id: 'r1', studentName: 'Sana Khan', description: 'Need support with homework schedule', status: 'new' },
  ],
  teacherUpdates: [
    {
      id: 'u1',
      teacherName: 'Aisha Verma',
      message: 'Extra revision slot open on Thursday evening.',
      createdAt: '2026-08-20T09:00:00.000Z',
    },
  ],
  chatMessages: [
    {
      id: 'm1',
      sender: 'Aisha',
      text: 'Hi Sana, let\u2019s focus on algebra and revision exercises today.',
      mine: false,
      room: 'learnsafe-session',
      createdAt: '2026-08-20T08:50:00.000Z',
    },
    {
      id: 'm2',
      sender: 'You',
      text: 'Perfect. I want to practice word problems and the trickier equations.',
      mine: true,
      room: 'learnsafe-session',
      createdAt: '2026-08-20T08:51:00.000Z',
    },
    {
      id: 'm3',
      sender: 'Aisha',
      text: 'Great. I\u2019ll share the whiteboard and explain each step clearly.',
      mine: false,
      room: 'learnsafe-session',
      createdAt: '2026-08-20T08:52:00.000Z',
    },
  ],
};

// ── Database helpers ───────────────────────────────────────────────────────────

const databasePath = path.join(process.cwd(), 'data', 'learnsafe.db');

function getDb(): DatabaseSync {
  const directory = path.dirname(databasePath);
  fs.mkdirSync(directory, { recursive: true });

  const db = new DatabaseSync(databasePath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL,
      password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      studentName TEXT NOT NULL,
      teacherName TEXT NOT NULL,
      subject TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      studentName TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS teacher_updates (
      id TEXT PRIMARY KEY,
      teacherName TEXT NOT NULL,
      message TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      sender TEXT NOT NULL,
      text TEXT NOT NULL,
      mine INTEGER NOT NULL,
      room TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);

  // Seed default data if the users table is empty.
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (row.count === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (id, name, email, role, password) VALUES (@id, @name, @email, @role, @password)',
    );
    for (const user of defaultDb.users) insertUser.run(user);

    const insertBooking = db.prepare(
      'INSERT INTO bookings (id, studentName, teacherName, subject, date, time, status) VALUES (@id, @studentName, @teacherName, @subject, @date, @time, @status)',
    );
    for (const booking of defaultDb.bookings) insertBooking.run(booking);

    const insertReport = db.prepare(
      'INSERT INTO reports (id, studentName, description, status) VALUES (@id, @studentName, @description, @status)',
    );
    for (const report of defaultDb.reports) insertReport.run(report);

    const insertUpdate = db.prepare(
      'INSERT INTO teacher_updates (id, teacherName, message, createdAt) VALUES (@id, @teacherName, @message, @createdAt)',
    );
    for (const update of defaultDb.teacherUpdates) insertUpdate.run(update);

    const insertMessage = db.prepare(
      'INSERT INTO chat_messages (id, sender, text, mine, room, createdAt) VALUES (@id, @sender, @text, @mine, @room, @createdAt)',
    );
    for (const message of defaultDb.chatMessages) {
      insertMessage.run({ ...message, mine: Number(message.mine) });
    }
  }

  return db;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Strip passwords from user objects before sending to the client. */
function stripPasswords(users: User[]): SafeUser[] {
  return users.map(({ password: _pw, ...rest }) => rest);
}

// ── Public API ─────────────────────────────────────────────────────────────────

/** Read the full database (internal, includes passwords). */
export async function readDb(): Promise<AppData> {
  const db = getDb();

  const users = db.prepare('SELECT * FROM users ORDER BY name ASC').all() as User[];
  const bookings = db.prepare('SELECT * FROM bookings ORDER BY date DESC').all() as Booking[];
  const reports = db.prepare('SELECT * FROM reports ORDER BY id DESC').all() as Report[];
  const teacherUpdates = db.prepare('SELECT * FROM teacher_updates ORDER BY createdAt DESC').all() as TeacherUpdate[];
  const chatMessages = db.prepare('SELECT * FROM chat_messages ORDER BY createdAt ASC').all() as Array<
    Omit<ChatMessage, 'mine'> & { mine: number }
  >;

  db.close();

  return {
    users,
    bookings,
    reports,
    teacherUpdates,
    chatMessages: chatMessages.map((message) => ({
      ...message,
      mine: Boolean(message.mine),
    })),
  };
}

/** Read the database and return a client-safe copy (no passwords). */
export async function readPublicDb(): Promise<PublicAppData> {
  const data = await readDb();
  return {
    ...data,
    users: stripPasswords(data.users),
  };
}

/**
 * Full database overwrite (used by writeDb for legacy compatibility).
 * Wrapped in a transaction so a crash mid-write doesn't corrupt data.
 */
export async function writeDb(data: AppData) {
  const db = getDb();

  db.exec('BEGIN TRANSACTION');
  try {
    db.exec(
      'DELETE FROM chat_messages; DELETE FROM teacher_updates; DELETE FROM reports; DELETE FROM bookings; DELETE FROM users;',
    );

    const insertUser = db.prepare(
      'INSERT INTO users (id, name, email, role, password) VALUES (@id, @name, @email, @role, @password)',
    );
    for (const user of data.users) insertUser.run(user);

    const insertBooking = db.prepare(
      'INSERT INTO bookings (id, studentName, teacherName, subject, date, time, status) VALUES (@id, @studentName, @teacherName, @subject, @date, @time, @status)',
    );
    for (const booking of data.bookings) insertBooking.run(booking);

    const insertReport = db.prepare(
      'INSERT INTO reports (id, studentName, description, status) VALUES (@id, @studentName, @description, @status)',
    );
    for (const report of data.reports) insertReport.run(report);

    const insertUpdate = db.prepare(
      'INSERT INTO teacher_updates (id, teacherName, message, createdAt) VALUES (@id, @teacherName, @message, @createdAt)',
    );
    for (const update of data.teacherUpdates) insertUpdate.run(update);

    const insertMessage = db.prepare(
      'INSERT INTO chat_messages (id, sender, text, mine, room, createdAt) VALUES (@id, @sender, @text, @mine, @room, @createdAt)',
    );
    for (const message of data.chatMessages) {
      insertMessage.run({ ...message, mine: Number(message.mine) });
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  } finally {
    db.close();
  }
}

/** Insert a single booking row without rewriting the whole database. */
export async function createBooking(booking: Booking) {
  const db = getDb();
  db.prepare(
    'INSERT INTO bookings (id, studentName, teacherName, subject, date, time, status) VALUES (@id, @studentName, @teacherName, @subject, @date, @time, @status)',
  ).run(booking);
  db.close();
}

/** Insert a single report row without rewriting the whole database. */
export async function createReport(report: Report) {
  const db = getDb();
  db.prepare(
    'INSERT INTO reports (id, studentName, description, status) VALUES (@id, @studentName, @description, @status)',
  ).run(report);
  db.close();
}

/** Insert a single teacher update row without rewriting the whole database. */
export async function createTeacherUpdate(update: TeacherUpdate) {
  const db = getDb();
  db.prepare(
    'INSERT INTO teacher_updates (id, teacherName, message, createdAt) VALUES (@id, @teacherName, @message, @createdAt)',
  ).run(update);
  db.close();
}

/** Insert a single chat message row without rewriting the whole database. */
export async function createChatMessage(message: ChatMessage) {
  const db = getDb();
  db.prepare(
    'INSERT INTO chat_messages (id, sender, text, mine, room, createdAt) VALUES (@id, @sender, @text, @mine, @room, @createdAt)',
  ).run({ ...message, mine: Number(message.mine) });
  db.close();
}

/** Authenticate a user. Returns null on failure, or a safe user + public data on success. */
export async function authenticateUser(email: string, password: string, role: Role) {
  const data = await readDb();
  const user = data.users.find(
    (entry) =>
      entry.email.toLowerCase() === email.toLowerCase() &&
      entry.password === password &&
      entry.role === role,
  );

  if (!user) {
    return null;
  }

  const safeUser: SafeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  const publicData: PublicAppData = { ...data, users: stripPasswords(data.users) };
  return { user: safeUser, data: publicData };
}

export async function listStudents(): Promise<SafeUser[]> {
  const db = await readDb();
  return stripPasswords(db.users.filter((user) => user.role === 'student'));
}

export async function listTeachers(): Promise<SafeUser[]> {
  const db = await readDb();
  return stripPasswords(db.users.filter((user) => user.role === 'teacher'));
}

export function getDefaultUserForRole(role: Role) {
  const fallback = defaultDb.users.find((user) => user.role === role);
  return fallback ? { email: fallback.email, password: fallback.password } : { email: '', password: '' };
}
