import { z } from 'zod';
import dotenv from 'dotenv';
import pino from 'pino';

dotenv.config();

// Structured logging instance with robust PII redaction
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers.set-cookie',
      'body.password',
      'body.email',
      'body.documentMockUrl',
      'email'
    ],
    remove: true,
  }
});

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('4000'),
  JWT_SECRET: z.string().min(16),
  REFRESH_SECRET: z.string().min(16),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  logger.fatal({ errors: parsed.error.format() }, 'Environment validation failed. Terminating boot.');
  process.exit(1); 
}

export const env = parsed.data;
