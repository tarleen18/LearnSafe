import { readPublicDb } from '@/lib/storage';

export async function GET() {
  const data = await readPublicDb();
  return Response.json(data, { status: 200 });
}
