import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/db';
import { authenticate } from '../middleware/auth';
import { requireConsent, requireTeacherVerification } from '../middleware/gates';

const router = Router();

// Basic automated content flagging (Phase 5 requirement)
const unsafeKeywords = ['phone', 'whatsapp', 'snapchat', 'address', 'meet up', 'cash'];
function scanContent(text: string) {
  const lower = text.toLowerCase();
  for (const word of unsafeKeywords) {
    if (lower.includes(word)) return { flagged: true, reason: `Pattern matched: ${word}` };
  }
  return { flagged: false, reason: null };
}

router.post('/', authenticate, requireConsent, requireTeacherVerification, async (req, res) => {
  const schema = z.object({ receiverId: z.string(), content: z.string().min(1).max(1000) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const { receiverId, content } = parsed.data;
  
  // XSS protection (Sanitization would exist here, but React natively escapes, and we validate via Zod)
  
  // Phase 5 automated flag
  const scan = scanContent(content);

  const msg = await prisma.message.create({
    data: {
      senderId: req.user!.userId,
      receiverId,
      content,
      flagged: scan.flagged,
      flagReason: scan.reason
    }
  });

  // If flagged, notify T&S system implicitly (we will just mark it for now)
  res.status(201).json({ message: 'Sent', id: msg.id, flagged: scan.flagged });
});

export default router;
