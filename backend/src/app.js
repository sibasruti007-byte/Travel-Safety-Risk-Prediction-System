import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env as defaultEnv } from './config/env.js';
import { prisma as defaultPrisma } from './lib/prisma.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createEmailService } from './services/emailService.js';

export function createApp({
  db = defaultPrisma,
  config = defaultEnv,
  emailService = createEmailService(config),
} = {}) {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = config.FRONTEND_URL.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  if (config.NODE_ENV !== 'test') {
    app.use(
      '/api',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 300,
        standardHeaders: true,
        legacyHeaders: false,
      })
    );
    app.use(
      '/api/auth',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 40,
        standardHeaders: true,
        legacyHeaders: false,
      })
    );
  }

  const { requireAuth, requireRole } = createAuthMiddleware(config.JWT_SECRET);

  app.get('/api/health', async (_req, res) => {
    let database = 'unconfigured';
    if (config.DATABASE_URL) {
      try {
        await db.$queryRaw`SELECT 1`;
        database = 'connected';
      } catch {
        database = 'error';
      }
    }

    return res.json({
      status: 'ok',
      service: 'travel-safety-api',
      database,
      timestamp: new Date().toISOString(),
    });
  });

  app.use(
    '/api/auth',
    createAuthRouter({
      db,
      emailService,
      config,
      requireAuth,
      requireRole,
    })
  );

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use((err, _req, res, _next) => {
    if (err.message === 'Origin not allowed by CORS') {
      return res.status(403).json({ error: err.message });
    }
    const status = err.status || 500;
    const message = config.NODE_ENV === 'production' && status === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';
    return res.status(status).json({ error: message });
  });

  return app;
}
