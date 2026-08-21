import test from 'node:test';
import assert from 'node:assert/strict';

import { createBooking, defaultDb, readDb, writeDb } from './storage.ts';

test.beforeEach(async () => {
  await writeDb(defaultDb);
});

test('readDb returns default app data', async () => {
  const data = await readDb();
  assert.equal(data.users.length, defaultDb.users.length);
  assert.equal(data.bookings.length, defaultDb.bookings.length);
});

test('createBooking persists entries', async () => {
  const booking = {
    id: 'b-99',
    studentName: 'Nina Patel',
    teacherName: 'Aisha Verma',
    subject: 'Mathematics',
    date: '2026-08-30',
    time: '4:00 PM',
    status: 'confirmed' as const,
  };

  await createBooking(booking);
  const next = await readDb();
  assert.ok(next.bookings.some((entry) => entry.id === 'b-99'));
});

test('writeDb stores data as JSON', async () => {
  const payload = {
    ...defaultDb,
    bookings: [
      {
        id: 'b-test',
        studentName: 'Test Student',
        teacherName: 'Aisha Verma',
        subject: 'Mathematics',
        date: '2026-08-29',
        time: '7:00 PM',
        status: 'waiting' as const,
      },
    ],
  };

  await writeDb(payload);
  const data = await readDb();
  assert.equal(data.bookings[0].id, 'b-test');
});
