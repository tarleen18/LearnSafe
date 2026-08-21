import { readDb } from '@/lib/storage';

export async function GET() {
  const data = await readDb();
  return Response.json(data, { status: 200 });
}
