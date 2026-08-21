import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import prisma from '../utils/db';

export const requireConsent = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) return res.status(401).json({ error: 'Auth required' });

  // Only applies to students; other roles bypass this specific check
  if (req.user.role !== 'STUDENT') {
    return next();
  }

  const student = await prisma.studentProfile.findUnique({
    where: { userId: req.user.userId }
  });

  if (!student || student.consentStatus !== 'GRANTED') {
    // DPDP Compliance: Hard stop on processing
    return res.status(403).json({ 
      error: 'Parental consent required.',
      details: 'As per DPDP Act, verifiable parental consent is required before tutoring access is granted.' 
    });
  }

  next();
};

export const requireTeacherVerification = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) return res.status(401).json({ error: 'Auth required' });

  if (req.user.role !== 'TEACHER') {
    return next();
  }

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: req.user.userId }
  });

  if (!teacher || teacher.verificationState !== 'APPROVED') {
    return res.status(403).json({ 
      error: 'Teacher unverified.',
      details: 'Your account is under review or suspended. You cannot access marketplace features.' 
    });
  }

  next();
};
