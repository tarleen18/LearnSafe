import { createChatMessage, readPublicDb } from '@/lib/storage';
import type { NextRequest } from 'next/server';

export async function GET() {
  const data = await readPublicDb();
  return Response.json({ messages: data.chatMessages }, { status: 200 });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sender, text, room = 'learnsafe-session' } = body;

    if (!sender || !text) {
      return Response.json({ error: 'Sender and text are required.' }, { status: 400 });
    }

    const message = {
      id: `m-${Date.now()}`,
      sender,
      text,
      mine: false,
      room,
      createdAt: new Date().toISOString(),
    };

    await createChatMessage(message);
    const data = await readPublicDb();
    return Response.json({ message, data }, { status: 200 });
  } catch {
    return Response.json({ error: 'Could not send message.' }, { status: 500 });
  }
}
