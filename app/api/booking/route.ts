import { createBooking, readPublicDb } from '@/lib/storage';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { studentName, teacherName, subject, date, time, status, note } = body;

    if (!studentName || !teacherName || !subject || !date || !time) {
      return Response.json({ error: 'Booking details are incomplete.' }, { status: 400 });
    }

    const booking = {
      id: `b-${Date.now()}`,
      studentName,
      teacherName,
      subject,
      date,
      time,
      status: status ?? 'confirmed',
    };

    await createBooking(booking);
    const data = await readPublicDb();
    return Response.json({ booking, data }, { status: 200 });
  } catch {
    return Response.json({ error: 'Could not create booking.' }, { status: 500 });
  }
}
