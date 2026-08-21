import { authenticateUser } from '@/lib/storage';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, role } = body;

    if (!email || !password || !role) {
      return Response.json({ error: 'Email, password, and role are required.' }, { status: 400 });
    }

    const result = await authenticateUser(email, password, role);
    if (!result) {
      return Response.json({ error: 'Invalid credentials for this role.' }, { status: 401 });
    }

    return Response.json(result, { status: 200 });
  } catch {
    return Response.json({ error: 'Login request failed.' }, { status: 500 });
  }
}
