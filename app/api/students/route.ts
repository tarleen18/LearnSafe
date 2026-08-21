import { listStudents } from '@/lib/storage';

export async function GET() {
  const students = await listStudents();
  return Response.json({ students }, { status: 200 });
}
