import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

function createInMemoryDb() {
  let idCounter = 1;
  const users = [];
  const resetTokens = [];

  return {
    $runCommandRaw: async () => ({ ok: 1 }),
    user: {
      findUnique: async ({ where }) => {
        if (where.email) return users.find((u) => u.email === where.email) || null;
        if (where.id) return users.find((u) => u.id === where.id) || null;
        return null;
      },
      create: async ({ data }) => {
        const user = {
          id: `usr_${idCounter++}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        users.push(user);
        return user;
      },
      update: async ({ where, data }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error('User not found');
        users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
        return users[idx];
      },
    },
    passwordResetToken: {
      create: async ({ data }) => {
        const token = {
          id: `rst_${idCounter++}`,
          usedAt: null,
          createdAt: new Date(),
          ...data,
        };
        resetTokens.push(token);
        return token;
      },
      findUnique: async ({ where }) =>
        resetTokens.find((t) => t.tokenHash === where.tokenHash) || null,
      update: async ({ where, data }) => {
        const idx = resetTokens.findIndex((t) => t.id === where.id);
        if (idx === -1) throw new Error('Token not found');
        resetTokens[idx] = { ...resetTokens[idx], ...data };
        return resetTokens[idx];
      },
    },
  };
}

describe('Phase 1 Auth & RBAC API', () => {
  let db;
  let sentEmails;
  let app;

  const testConfig = {
    PORT: 4000,
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://test',
    JWT_SECRET: 'test-jwt-secret-must-be-long-enough',
    JWT_EXPIRES_IN: '1h',
    FRONTEND_URL: 'http://localhost:5173',
    CRON_SECRET: 'test-cron-secret',
    BREVO_API_KEY: '',
    EMAIL_FROM_ADDRESS: 'noreply@test.local',
    EMAIL_FROM_NAME: 'SafeWay Test',
    RELIEFWEB_APPNAME: '',
  };

  beforeEach(() => {
    db = createInMemoryDb();
    sentEmails = [];
    const mockEmailService = {
      sendPasswordResetEmail: vi.fn(async (payload) => {
        sentEmails.push(payload);
        return { sent: true };
      }),
    };
    app = createApp({ db, config: testConfig, emailService: mockEmailService });
  });

  it('registers a new traveler with httpOnly cookie and ignores client-supplied role', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'StrongPassword123!',
      role: 'ADMIN',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ada@example.com');
    expect(res.body.user.role).toBe('TRAVELER');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('ada@example.com');

    const adminRes = await agent.get('/api/auth/admin-check');
    expect(adminRes.status).toBe(403);
  });

  it('rejects duplicate registration and invalid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'dup@example.com',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'dup@example.com',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);
  });

  it('allows admin access to admin-protected route and clears cookie on logout', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'AdminPassword123!',
    });
    await db.user.update({ where: { id: reg.body.user.id }, data: { role: 'ADMIN' } });

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'AdminPassword123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.role).toBe('ADMIN');

    const adminCheck = await agent.get('/api/auth/admin-check');
    expect(adminCheck.status).toBe(200);
    expect(adminCheck.body.ok).toBe(true);

    await agent.post('/api/auth/logout');
    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('completes forgot-password and reset-password flow without leaking token reuse', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Reset User',
      email: 'reset@example.com',
      password: 'OldPassword123!',
    });

    const forgotRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'reset@example.com',
    });
    expect(forgotRes.status).toBe(200);
    expect(sentEmails).toHaveLength(1);

    const resetToken = new URL(sentEmails[0].resetUrl).searchParams.get('token');
    expect(resetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: resetToken,
      password: 'NewPassword456!',
    });
    expect(resetRes.status).toBe(200);

    const reuseRes = await request(app).post('/api/auth/reset-password').send({
      token: resetToken,
      password: 'AnotherPassword789!',
    });
    expect(reuseRes.status).toBe(400);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'reset@example.com',
      password: 'NewPassword456!',
    });
    expect(loginRes.status).toBe(200);
  });

  it('returns health status cleanly', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('returns 503 with clear message without leaking Prisma internals when DATABASE_URL is missing', async () => {
    const unconfiguredApp = createApp({
      db,
      config: { ...testConfig, DATABASE_URL: '' },
      emailService: { sendPasswordResetEmail: vi.fn() },
    });

    const res = await request(unconfiguredApp).post('/api/auth/login').send({
      email: 'admin@demo.safeway.dev',
      password: 'DemoAdmin123!',
    });

    expect(res.status).toBe(503);
    expect(res.body.code).toBe('DB_UNCONFIGURED');
    expect(res.body.error).not.toContain('prisma.user.findUnique');
    expect(res.body.error).toContain('DATABASE_URL');
  });

  it('allows same-origin forwarded host and blocks untrusted external CORS origins', async () => {
    const sameOriginRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://travel-safety-risk-prediction-syste.vercel.app')
      .set('X-Forwarded-Host', 'travel-safety-risk-prediction-syste.vercel.app')
      .set('X-Forwarded-Proto', 'https');
    expect(sameOriginRes.status).toBe(200);
    expect(sameOriginRes.headers['access-control-allow-origin']).toBe(
      'https://travel-safety-risk-prediction-syste.vercel.app'
    );

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-untrusted.example')
      .set('Host', 'travel-safety-risk-prediction-syste.vercel.app');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.error).toBe('Origin not allowed by CORS');
  });

  it('returns clean 503 DB_AUTH_FAILED without leaking Prisma internals on MongoDB SCRAM auth failure', async () => {
    const failingDb = {
      ...db,
      user: {
        ...db.user,
        findUnique: async () => {
          const err = new Error(
            'Invalid `prisma.user.findUnique()` invocation: ConnectorError(AuthenticationFailed { user: "SCRAM failure: bad auth" })'
          );
          err.name = 'PrismaClientUnknownRequestError';
          throw err;
        },
      },
    };

    const failingApp = createApp({
      db: failingDb,
      config: testConfig,
      emailService: { sendPasswordResetEmail: vi.fn() },
    });

    const res = await request(failingApp).post('/api/auth/login').send({
      email: 'traveler@demo.safeway.dev',
      password: 'DemoTraveler123!',
    });

    expect(res.status).toBe(503);
    expect(res.body.code).toBe('DB_AUTH_FAILED');
    expect(res.body.error).not.toContain('prisma.user.findUnique');
    expect(res.body.error).toContain('MongoDB authentication failed');
  });
});
