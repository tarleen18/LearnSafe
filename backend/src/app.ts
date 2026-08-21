import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { logger } from './utils/env';

import authRoutes from './routes/auth';
import consentRoutes from './routes/consent';
import teacherRoutes from './routes/teacher';
import messageRoutes from './routes/messages';

import studentRoutes from './routes/student';

const app = express();

// Phase 8: Structured HTTP Logging (excluding tests to keep console clean)
if (process.env.NODE_ENV !== 'test') {
  app.use(pinoHttp({ logger }));
}

// Phase 6: API Hardening via Helmet & strict CORS
app.use(helmet());
app.use(helmet.contentSecurityPolicy({
  directives: { defaultSrc: ["'none'"] } 
}));
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10kb' })); 
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/consent', consentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/messages', messageRoutes);

// Health check (Phase 8)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Phase 8: Graceful Error Handler to prevent leaking stack traces
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

export default app;
