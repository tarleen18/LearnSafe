import rateLimit from 'express-rate-limit';

// Strict rate limiting for auth endpoints (e.g., max 5 requests per 15 mins)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: process.env.NODE_ENV === 'test' ? 100 : 5, // skip limit for tests
  message: { error: 'Too many requests from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});
