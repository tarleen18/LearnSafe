import { createReport, readPublicDb } from '@/lib/storage';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { studentName, description } = body;

    if (!studentName || !description) {
      return Response.json({ error: 'Student name and description are required.' }, { status: 400 });
    }

    const report: { id: string; studentName: string; description: string; status: 'new' | 'reviewing' | 'resolved' } = {
      id: `r-${Date.now()}`,
      studentName,
      description,
      status: 'new',
    };

    await createReport(report);
    const data = await readPublicDb();
    return Response.json({ report, data }, { status: 200 });
  } catch {
    return Response.json({ error: 'Could not create report.' }, { status: 500 });
  }
}
