import { createTeacherUpdate, readPublicDb } from '@/lib/storage';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { teacherName, message } = body;

    if (!teacherName || !message) {
      return Response.json({ error: 'Teacher name and message are required.' }, { status: 400 });
    }

    const update = {
      id: `tu-${Date.now()}`,
      teacherName,
      message,
      createdAt: new Date().toISOString(),
    };

    await createTeacherUpdate(update);
    const data = await readPublicDb();
    return Response.json({ update, data }, { status: 200 });
  } catch {
    return Response.json({ error: 'Could not publish teacher update.' }, { status: 500 });
  }
}
