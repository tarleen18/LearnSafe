import { Router } from 'express';
import prisma from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.get('/dashboard', authenticate, requireRole(['STUDENT']), async (req, res) => {
  // Data minimization: Strictly enforce retrieving ONLY the requester's data
  // Even if a malicious client passes another student's ID in body/query, it is ignored.
  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: req.user!.userId },
    include: {
      user: {
        select: { id: true, name: true, email: true } // Omit lockedUntil, failedLoginAttempts, hash
      }
    }
  });

  if (!studentProfile) return res.status(404).json({ error: 'Profile not found' });

  res.json({
    id: studentProfile.id,
    name: studentProfile.user.name,
    consentStatus: studentProfile.consentStatus
  });
});

export default router;
