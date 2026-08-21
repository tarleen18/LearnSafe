import { readDb, writeDb } from '@/lib/storage';
import type { NextRequest } from 'next/server';

export async function GET() {
  const data = await readDb();
  return Response.json({ messages: data.chatMessages }, { status: 200 });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sender, text, room = 'learnsafe-session' } = body;

    if (!sender || !text) {
      return Response.json({ error: 'Sender and text are required.' }, { status: 400 });
    }

    const data = await readDb();
    const message = {
      id: `m-${Date.now()}`,
      sender,
      text,
      mine: false,
      room,
      createdAt: new Date().toISOString(),
    };

    const next = {
      ...data,
      chatMessages: [...data.chatMessages, message],
    };

    await writeDb(next);
    return Response.json({ message, data: next }, { status: 200 });
  } catch {
    return Response.json({ error: 'Could not send message.' }, { status: 500 });
  }
}
