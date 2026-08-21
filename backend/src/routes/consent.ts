// Consent Routes
import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// PARENT: Approve consent for their child
router.post('/approve', authenticate, requireRole(['PARENT']), async (req, res) => {
  const schema = z.object({ studentId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const { studentId } = parsed.data;

  // Verify this parent owns this student child mapping
  const student = await prisma.studentProfile.findFirst({
    where: { userId: studentId, parent: { userId: req.user!.userId } }
  });

  if (!student) return res.status(404).json({ error: 'Child not found' });

  // Audit record creation
  await prisma.$transaction([
    prisma.studentProfile.update({
      where: { id: student.id },
      data: { consentStatus: 'GRANTED' }
    }),
    prisma.consentRecord.create({
      data: {
        studentProfileId: student.id,
        consentedBy: req.user!.userId,
        status: 'GRANTED',
        scope: 'TUTORING, MESSAGING',
        ipAddress: req.ip || req.socket.remoteAddress || 'unknown'
      }
    })
  ]);

  res.json({ message: 'Consent successfully granted.' });
});

// PARENT: Revoke consent
router.post('/revoke', authenticate, requireRole(['PARENT']), async (req, res) => {
  const schema = z.object({ studentId: z.string() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const { studentId } = parsed.data;
  const student = await prisma.studentProfile.findFirst({
    where: { userId: studentId, parent: { userId: req.user!.userId } }
  });

  if (!student) return res.status(404).json({ error: 'Child not found' });

  await prisma.$transaction([
    prisma.studentProfile.update({
      where: { id: student.id },
      data: { consentStatus: 'REVOKED' }
    }),
    prisma.consentRecord.create({
      data: {
        studentProfileId: student.id,
        consentedBy: req.user!.userId,
        status: 'REVOKED',
        scope: 'ALL',
        ipAddress: req.ip || req.socket.remoteAddress || 'unknown'
      }
    })
  ]);

  res.json({ message: 'Consent successfully revoked.' });
});

export default router;
