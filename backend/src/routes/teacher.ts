// Teacher Routes
import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// TEACHER: Submit verification docs
router.post('/apply', authenticate, requireRole(['TEACHER']), async (req, res) => {
  const schema = z.object({ subject: z.string(), documentMockUrl: z.string().url() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const profile = await prisma.teacherProfile.findUnique({ where: { userId: req.user!.userId } });
  if (!profile) return res.status(404).json({ error: 'Profile not found' });

  await prisma.teacherProfile.update({
    where: { id: profile.id },
    data: { verificationState: 'UNDER_REVIEW', subject: parsed.data.subject, documentsUrl: parsed.data.documentMockUrl }
  });

  await prisma.auditLog.create({
    data: { actionName: 'SUBMIT_VERIFICATION', actorId: req.user!.userId, teacherProfileId: profile.id, details: 'Doc uploaded' }
  });

  res.json({ message: 'Application submitted for review' });
});

// ADMIN: Verify / Reject teacher
router.post('/verify', authenticate, requireRole(['ADMIN']), async (req, res) => {
  const schema = z.object({ teacherId: z.string(), status: z.enum(['APPROVED', 'REJECTED', 'SUSPENDED']), reason: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const { teacherId, status, reason } = parsed.data;

  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: teacherId } });
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });

  await prisma.teacherProfile.update({
    where: { id: teacher.id },
    data: { verificationState: status }
  });

  await prisma.auditLog.create({
    data: { actionName: `VERIFICATION_${status}`, actorId: req.user!.userId, teacherProfileId: teacher.id, details: reason || 'Status managed' }
  });

  res.json({ message: `Teacher profile is now ${status}` });
});

export default router;
