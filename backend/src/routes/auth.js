import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import express from 'express';
import { z } from 'zod';
import { AUTH_COOKIE_NAME, getCookieOptions, signAuthToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email required').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Invalid reset token'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long'),
});

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isDemo: Boolean(user.isDemo),
    createdAt: user.createdAt,
  };
}

export function createAuthRouter({ db, emailService, config, requireAuth, requireRole }) {
  const router = express.Router();
  const bcryptRounds = config.NODE_ENV === 'test' ? 4 : 12;

  router.post('/register', validateBody(registerSchema), async (req, res, next) => {
    try {
      const { name, email, password } = req.validatedBody;
      const existing = await db.user.findUnique({ where: { email } });
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, bcryptRounds);
      const user = await db.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: 'TRAVELER',
          isDemo: false,
        },
      });

      const token = signAuthToken(user, config.JWT_SECRET, config.JWT_EXPIRES_IN);
      res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(config.NODE_ENV));
      return res.status(201).json({ user: sanitizeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', validateBody(loginSchema), async (req, res, next) => {
    try {
      const { email, password } = req.validatedBody;
      const user = await db.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = signAuthToken(user, config.JWT_SECRET, config.JWT_EXPIRES_IN);
      res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(config.NODE_ENV));
      return res.json({ user: sanitizeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, {
      ...getCookieOptions(config.NODE_ENV),
      maxAge: undefined,
    });
    return res.json({ ok: true });
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const user = await db.user.findUnique({ where: { id: req.user.id } });
      if (!user) {
        return res.status(401).json({ error: 'Session user no longer exists' });
      }
      return res.json({ user: sanitizeUser(user) });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/forgot-password', validateBody(forgotPasswordSchema), async (req, res, next) => {
    try {
      const { email } = req.validatedBody;
      const user = await db.user.findUnique({ where: { email } });

      if (user) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashResetToken(rawToken);
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

        await db.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
          },
        });

        const baseFrontendUrl = config.FRONTEND_URL.split(',')[0].trim().replace(/\/$/, '');
        const resetUrl = `${baseFrontendUrl}/reset-password?token=${rawToken}`;
        await emailService.sendPasswordResetEmail({
          toEmail: user.email,
          toName: user.name,
          resetUrl,
        });
      }

      return res.json({
        message: 'If an account matches that email, a password reset link has been sent.',
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/reset-password', validateBody(resetPasswordSchema), async (req, res, next) => {
    try {
      const { token, password } = req.validatedBody;
      const tokenHash = hashResetToken(token);
      const record = await db.passwordResetToken.findUnique({ where: { tokenHash } });

      if (!record || record.usedAt || new Date(record.expiresAt) <= new Date()) {
        return res.status(400).json({ error: 'Reset token is invalid or expired' });
      }

      const passwordHash = await bcrypt.hash(password, bcryptRounds);
      await db.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      });
      await db.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });

      return res.json({ message: 'Password updated successfully. You can now sign in.' });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/admin-check', requireAuth, requireRole('ADMIN'), (req, res) => {
    return res.json({ ok: true, adminId: req.user.id });
  });

  return router;
}
