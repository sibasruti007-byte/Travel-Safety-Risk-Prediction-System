import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env as defaultEnv } from './config/env.js';
import { prisma as defaultPrisma } from './lib/prisma.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createAdminRouter } from './routes/admin.js';
import { createAlertsAndNotificationsRouter } from './routes/alerts.js';
import { createAuthRouter } from './routes/auth.js';
import { createDestinationsRouter } from './routes/destinations.js';
import { createJobsRouter } from './routes/jobs.js';
import { createReportsRouter } from './routes/reports.js';
import { createTripsRouter } from './routes/trips.js';
import { createAlertService } from './services/alertService.js';
import { createDestinationService } from './services/destinationService.js';
import { createEmailService } from './services/emailService.js';
import { createSyncService } from './services/syncService.js';

export function createApp({
  db = defaultPrisma,
  config = defaultEnv,
  emailService = createEmailService(config),
  fetchImpl = fetch,
} = {}) {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set(
    [
      ...config.FRONTEND_URL.split(',').map((origin) => origin.trim().replace(/\/$/, '')),
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
      process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : '',
    ].filter(Boolean)
  );

  const isAllowedOrigin = (origin, req) => {
    if (!origin) return true;
    const normalized = origin.replace(/\/$/, '');
    if (allowedOrigins.has(normalized)) return true;

    const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    const forwardedProto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    if (forwardedHost && (normalized === `${forwardedProto}://${forwardedHost}` || normalized === `https://${forwardedHost}`)) {
      return true;
    }

    if (config.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
      return true;
    }

    if (process.env.VERCEL && /^https:\/\/travel-safety-risk-prediction-[a-z0-9-]+\.vercel\.app$/.test(normalized)) {
      return true;
    }

    return false;
  };

  app.use(helmet());
  app.use(
    cors((req, callback) => {
      const origin = req.get('origin');
      if (isAllowedOrigin(origin, req)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error('Origin not allowed by CORS'));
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
  const syncService = createSyncService({ db, config, fetchImpl });
  const destinationService = createDestinationService({ db, config, syncService, fetchImpl });
  const alertService = createAlertService({ db, emailService, syncService, config });

  app.get('/api/health', async (_req, res) => {
    let database = 'unconfigured';
    if (config.DATABASE_URL) {
      try {
        await db.$runCommandRaw({ ping: 1 });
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

  const requireDbConfigured = (_req, res, next) => {
    if (!config.DATABASE_URL) {
      return res.status(503).json({
        error:
          'Database is not configured yet. Add DATABASE_URL in backend/.env, run prisma db push, and seed demo accounts.',
        code: 'DB_UNCONFIGURED',
      });
    }
    return next();
  };

  app.use('/api/auth', (req, res, next) => {
    const dbRequiredPaths = ['/register', '/login', '/me', '/forgot-password', '/reset-password'];
    if (dbRequiredPaths.includes(req.path) && !config.DATABASE_URL) {
      return requireDbConfigured(req, res, next);
    }
    return next();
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

  app.use('/api/destinations', createDestinationsRouter({ destinationService }));
  app.use(
    '/api/trips',
    requireDbConfigured,
    createTripsRouter({ db, destinationService, syncService, requireAuth })
  );
  app.use('/api/reports', requireDbConfigured, createReportsRouter({ db, config }));
  app.use('/api/jobs', createJobsRouter({ alertService, config }));
  app.use(
    '/api/admin',
    requireDbConfigured,
    createAdminRouter({ db, alertService, requireAuth, requireRole })
  );
  app.use(
    '/api',
    requireDbConfigured,
    createAlertsAndNotificationsRouter({ db, destinationService, requireAuth })
  );

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use((err, _req, res, _next) => {
    if (err.message === 'Origin not allowed by CORS') {
      return res.status(403).json({ error: err.message });
    }
    const errMsg = err?.message || '';
    const isDbError =
      err?.name === 'PrismaClientInitializationError' ||
      err?.name === 'PrismaClientUnknownRequestError' ||
      (err?.name === 'PrismaClientKnownRequestError' && /^P1\d{3}$|^P2010$/.test(err?.code || '')) ||
      ['P1000', 'P1001', 'P1002', 'P1003', 'P1012', 'P1013', 'P1017'].includes(err?.errorCode || err?.code) ||
      /Environment variable not found:\s*DATABASE_URL|ConnectorError|AuthenticationFailed|SCRAM failure|Server selection timeout/i.test(
        errMsg
      );
    if (isDbError) {
      const isAuthFail = /AuthenticationFailed|SCRAM failure|bad auth/i.test(errMsg);
      return res.status(503).json({
        error: isAuthFail
          ? 'MongoDB authentication failed. Replace <db_password> in DATABASE_URL (backend/.env) with your actual Atlas database password.'
          : 'Database connection is unavailable or unconfigured. Verify DATABASE_URL in backend/.env and run prisma db push.',
        code: isAuthFail ? 'DB_AUTH_FAILED' : 'DB_UNAVAILABLE',
      });
    }
    const status = err.status || 500;
    const message = config.NODE_ENV === 'production' && status === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';
    return res.status(status).json({ error: message });
  });

  return app;
}
