import { listTeachers } from '@/lib/storage';

export async function GET() {
  const teachers = await listTeachers();
  return Response.json({ teachers }, { status: 200 });
}
