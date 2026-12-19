import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { createAlertService } from '../services/alertService.js';

function makeObjectId(num) {
  return String(num).padStart(24, '0');
}

function createFullInMemoryDb() {
  let seq = 100;
  const users = [];
  const destinations = [
    {
      id: makeObjectId(1),
      slug: 'tokyo-japan',
      name: 'Tokyo',
      countryName: 'Japan',
      isoCode: 'JP',
      stateDeptTag: 'JA',
      latitude: 35.6762,
      longitude: 139.6503,
      timezone: 'Asia/Tokyo',
      isFeatured: true,
      emergencyContactsJson: { sourceName: 'JNTO', sourceUrl: 'https://travel.state.gov/', contacts: [] },
      safetyChecklistJson: ['Keep emergency contacts ready.'],
    },
  ];
  const travelPlans = [];
  const alertSubscriptions = [];
  const notifications = [];
  const notificationDeliveryLogs = [];
  const riskSnapshots = [];
  const alerts = [];
  const severityOverrides = [];
  const feedSyncLogs = [];
  const userReports = [];

  return {
    $runCommandRaw: async () => ({ ok: 1 }),
    user: {
      findUnique: async ({ where }) => {
        if (where.email) return users.find((u) => u.email === where.email) || null;
        if (where.id) return users.find((u) => u.id === where.id) || null;
        return null;
      },
      create: async ({ data }) => {
        const row = { id: makeObjectId(seq++), createdAt: new Date(), updatedAt: new Date(), ...data };
        users.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const row = users.find((u) => u.id === where.id);
        if (!row) throw new Error('User not found');
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
    },
    destination: {
      findUnique: async ({ where }) => {
        if (where.slug) return destinations.find((d) => d.slug === where.slug) || null;
        if (where.id) return destinations.find((d) => d.id === where.id) || null;
        return null;
      },
      findMany: async ({ where, include } = {}) => {
        let rows = destinations;
        if (where?.isFeatured !== undefined) {
          rows = rows.filter((d) => d.isFeatured === where.isFeatured);
        }
        return rows.map((d) => {
          const item = { ...d };
          if (include?.riskSnapshots) {
            item.riskSnapshots = riskSnapshots.filter((s) => s.destinationId === d.id).slice(0, 1);
          }
          if (include?.alerts) {
            item.alerts = alerts.filter((a) => a.destinationId === d.id).slice(0, 5);
          }
          if (include?._count) {
            item._count = {
              alerts: alerts.filter((a) => a.destinationId === d.id).length,
              travelPlans: travelPlans.filter((p) => p.destinationId === d.id).length,
            };
          }
          return item;
        });
      },
      upsert: async ({ where, create }) => {
        const existing = destinations.find((d) => d.slug === where.slug);
        if (existing) return existing;
        const row = { id: makeObjectId(seq++), ...create };
        destinations.push(row);
        return row;
      },
      count: async () => destinations.length,
    },
    travelPlan: {
      findMany: async ({ where, include } = {}) => {
        let rows = travelPlans;
        if (where?.userId) rows = rows.filter((p) => p.userId === where.userId);
        if (where?.startDate?.gte) rows = rows.filter((p) => new Date(p.startDate) >= where.startDate.gte);
        return rows.map((p) => ({
          ...p,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === p.destinationId) || null }
            : {}),
          ...(include?.user ? { user: users.find((u) => u.id === p.userId) || null } : {}),
        }));
      },
      findUnique: async ({ where }) => travelPlans.find((p) => p.id === where.id) || null,
      create: async ({ data, include }) => {
        const row = {
          id: makeObjectId(seq++),
          reminder7dSentAt: null,
          reminder1dSentAt: null,
          createdAt: new Date(),
          ...data,
        };
        travelPlans.push(row);
        return {
          ...row,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === row.destinationId) || null }
            : {}),
        };
      },
      update: async ({ where, data, include }) => {
        const row = travelPlans.find((p) => p.id === where.id);
        if (!row) throw new Error('Trip not found');
        Object.assign(row, data);
        return {
          ...row,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === row.destinationId) || null }
            : {}),
        };
      },
      delete: async ({ where }) => {
        const idx = travelPlans.findIndex((p) => p.id === where.id);
        if (idx >= 0) travelPlans.splice(idx, 1);
        return { ok: true };
      },
    },
    alertSubscription: {
      findMany: async ({ where, include } = {}) => {
        let rows = alertSubscriptions;
        if (where?.userId) rows = rows.filter((s) => s.userId === where.userId);
        if (where?.destinationId) rows = rows.filter((s) => s.destinationId === where.destinationId);
        if (where?.active !== undefined) rows = rows.filter((s) => s.active === where.active);
        return rows.map((s) => ({
          ...s,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === s.destinationId) || null }
            : {}),
          ...(include?.user ? { user: users.find((u) => u.id === s.userId) || null } : {}),
        }));
      },
      findUnique: async ({ where }) => alertSubscriptions.find((s) => s.id === where.id) || null,
      upsert: async ({ where, update, create, include }) => {
        const key = where.userId_destinationId;
        const existing = alertSubscriptions.find(
          (s) => s.userId === key.userId && s.destinationId === key.destinationId
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return {
            ...existing,
            ...(include?.destination
              ? { destination: destinations.find((d) => d.id === existing.destinationId) || null }
              : {}),
          };
        }
        const row = { id: makeObjectId(seq++), updatedAt: new Date(), ...create };
        alertSubscriptions.push(row);
        return {
          ...row,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === row.destinationId) || null }
            : {}),
        };
      },
      delete: async ({ where }) => {
        const idx = alertSubscriptions.findIndex((s) => s.id === where.id);
        if (idx >= 0) alertSubscriptions.splice(idx, 1);
        return { ok: true };
      },
      count: async ({ where } = {}) =>
        where?.active !== undefined
          ? alertSubscriptions.filter((s) => s.active === where.active).length
          : alertSubscriptions.length,
    },
    notification: {
      findUnique: async ({ where }) =>
        where.dedupKey
          ? notifications.find((n) => n.dedupKey === where.dedupKey) || null
          : notifications.find((n) => n.id === where.id) || null,
      findMany: async ({ where, include } = {}) => {
        let rows = notifications;
        if (where?.userId) rows = rows.filter((n) => n.userId === where.userId);
        if (where?.isRead !== undefined) rows = rows.filter((n) => n.isRead === where.isRead);
        return rows.map((n) => ({
          ...n,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === n.destinationId) || null }
            : {}),
        }));
      },
      create: async ({ data }) => {
        const row = { id: makeObjectId(seq++), readAt: null, createdAt: new Date(), ...data };
        notifications.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const row = notifications.find((n) => n.id === where.id);
        Object.assign(row, data);
        return row;
      },
      updateMany: async ({ where, data }) => {
        notifications.forEach((n) => {
          if (n.userId === where.userId && n.isRead === where.isRead) {
            Object.assign(n, data);
          }
        });
        return { ok: true };
      },
      count: async ({ where } = {}) => {
        let rows = notifications;
        if (where?.userId) rows = rows.filter((n) => n.userId === where.userId);
        if (where?.isRead !== undefined) rows = rows.filter((n) => n.isRead === where.isRead);
        return rows.length;
      },
    },
    notificationDeliveryLog: {
      create: async ({ data }) => {
        const row = { id: makeObjectId(seq++), createdAt: new Date(), ...data };
        notificationDeliveryLogs.push(row);
        return row;
      },
      count: async ({ where } = {}) =>
        where?.status
          ? notificationDeliveryLogs.filter((l) => l.status === where.status).length
          : notificationDeliveryLogs.length,
    },
    riskSnapshot: {
      findMany: async ({ where } = {}) =>
        where?.destinationId
          ? riskSnapshots.filter((s) => s.destinationId === where.destinationId)
          : riskSnapshots,
      findFirst: async ({ where } = {}) =>
        riskSnapshots.find((s) => s.destinationId === where?.destinationId) || null,
      create: async ({ data }) => {
        const row = {
          id: makeObjectId(seq++),
          recordedAt: new Date(),
          isAdminReviewed: false,
          reviewedAccurate: null,
          ...data,
        };
        riskSnapshots.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const row = riskSnapshots.find((s) => s.id === where.id);
        Object.assign(row, data);
        return row;
      },
      count: async ({ where } = {}) => {
        let rows = riskSnapshots;
        if (where?.isAdminReviewed !== undefined) {
          rows = rows.filter((s) => s.isAdminReviewed === where.isAdminReviewed);
        }
        if (where?.reviewedAccurate !== undefined) {
          rows = rows.filter((s) => s.reviewedAccurate === where.reviewedAccurate);
        }
        return rows.length;
      },
    },
    alert: {
      findMany: async ({ where } = {}) =>
        where?.destinationId ? alerts.filter((a) => a.destinationId === where.destinationId) : alerts,
      create: async ({ data }) => {
        const row = { id: makeObjectId(seq++), ...data };
        alerts.push(row);
        return row;
      },
      upsert: async ({ where, create }) => {
        const existing = alerts.find(
          (a) =>
            a.destinationId === where.destinationId_source_externalId.destinationId &&
            a.source === where.destinationId_source_externalId.source &&
            a.externalId === where.destinationId_source_externalId.externalId
        );
        if (existing) return existing;
        const row = { id: makeObjectId(seq++), ...create };
        alerts.push(row);
        return row;
      },
      delete: async ({ where }) => {
        const idx = alerts.findIndex((a) => a.id === where.id);
        if (idx >= 0) alerts.splice(idx, 1);
        return { ok: true };
      },
    },
    severityOverride: {
      findMany: async ({ where, include } = {}) => {
        let rows = severityOverrides;
        if (where?.destinationId) rows = rows.filter((o) => o.destinationId === where.destinationId);
        if (where?.active !== undefined) rows = rows.filter((o) => o.active === where.active);
        return rows.map((o) => ({
          ...o,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === o.destinationId) || null }
            : {}),
          ...(include?.admin
            ? {
                admin: users.find((u) => u.id === o.adminId)
                  ? {
                      name: users.find((u) => u.id === o.adminId).name,
                      email: users.find((u) => u.id === o.adminId).email,
                    }
                  : null,
              }
            : {}),
        }));
      },
      create: async ({ data, include }) => {
        const row = { id: makeObjectId(seq++), createdAt: new Date(), ...data };
        severityOverrides.push(row);
        return {
          ...row,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === row.destinationId) || null }
            : {}),
        };
      },
      update: async ({ where, data }) => {
        const row = severityOverrides.find((o) => o.id === where.id);
        Object.assign(row, data);
        return row;
      },
    },
    feedSyncLog: {
      findMany: async () => feedSyncLogs,
      create: async ({ data }) => {
        const row = { id: makeObjectId(seq++), syncedAt: new Date(), ...data };
        feedSyncLogs.push(row);
        return row;
      },
    },
    userReport: {
      findMany: async ({ include } = {}) =>
        userReports.map((r) => ({
          ...r,
          ...(include?.destination
            ? { destination: destinations.find((d) => d.id === r.destinationId) || null }
            : {}),
          ...(include?.user
            ? {
                user: users.find((u) => u.id === r.userId)
                  ? {
                      name: users.find((u) => u.id === r.userId).name,
                      email: users.find((u) => u.id === r.userId).email,
                    }
                  : null,
              }
            : {}),
        })),
      create: async ({ data }) => {
        const row = { id: makeObjectId(seq++), status: 'OPEN', createdAt: new Date(), ...data };
        userReports.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const row = userReports.find((r) => r.id === where.id);
        Object.assign(row, data);
        return row;
      },
      count: async ({ where } = {}) =>
        where?.status ? userReports.filter((r) => r.status === where.status).length : userReports.length,
    },
    _stores: {
      users,
      destinations,
      travelPlans,
      alertSubscriptions,
      notifications,
      notificationDeliveryLogs,
      riskSnapshots,
      alerts,
      severityOverrides,
      userReports,
    },
  };
}

function createMockFetch() {
  return vi.fn(async (url) => {
    const target = String(url);
    if (target.includes('api.open-meteo.com')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          daily: {
            time: ['2026-06-01', '2026-06-02'],
            temperature_2m_max: [25, 26],
            temperature_2m_min: [18, 19],
            precipitation_sum: [0, 2],
            windspeed_10m_max: [18, 22],
            weathercode: [1, 2],
          },
        }),
      };
    }
    if (target.includes('gdacs.org')) {
      return { ok: true, status: 200, json: async () => ({ features: [] }) };
    }
    if (target.includes('earthquake.usgs.gov')) {
      return { ok: true, status: 200, json: async () => ({ features: [] }) };
    }
    if (target.includes('cadataapi.state.gov')) {
      return { ok: true, status: 200, json: async () => [] };
    }
    if (target.includes('who.int')) {
      return { ok: true, status: 200, json: async () => ({ value: [] }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  });
}

describe('Trips, Subscriptions, Notifications, Jobs, Reports & Admin APIs', () => {
  let db;
  let app;
  let mockEmailService;

  const testConfig = {
    PORT: 4000,
    NODE_ENV: 'test',
    DATABASE_URL: 'mongodb://localhost:27017/safeway-test',
    JWT_SECRET: 'test-jwt-secret-must-be-long-enough',
    JWT_EXPIRES_IN: '1h',
    FRONTEND_URL: 'http://localhost:5173',
    CRON_SECRET: 'super-secret-cron-value',
    BREVO_API_KEY: 'test-brevo-key',
    EMAIL_FROM_ADDRESS: 'noreply@test.local',
    EMAIL_FROM_NAME: 'SafeWay Test',
    RELIEFWEB_APPNAME: '',
  };

  beforeEach(() => {
    db = createFullInMemoryDb();
    mockEmailService = {
      sendPasswordResetEmail: vi.fn(async () => ({ sent: true })),
      sendEmail: vi.fn(async () => ({ messageId: 'msg_1' })),
    };
    app = createApp({
      db,
      config: testConfig,
      emailService: mockEmailService,
      fetchImpl: createMockFetch(),
    });
  });

  it('protects POST /api/jobs/run with CRON_SECRET', async () => {
    const unauthorized = await request(app).post('/api/jobs/run');
    expect(unauthorized.status).toBe(401);

    const wrongSecret = await request(app).post('/api/jobs/run').set('x-cron-secret', 'wrong');
    expect(wrongSecret.status).toBe(401);

    const ok = await request(app)
      .post('/api/jobs/run')
      .set('x-cron-secret', testConfig.CRON_SECRET);
    expect(ok.status).toBe(200);
    expect(ok.body.skipped).toBe(false);
    expect(ok.body.destinationsSynced).toBe(1);
  });

  it('deduplicates notifications, retries failed emails, and sends 7-day & 1-day trip reminders once', async () => {
    const user = await db.user.create({
      data: {
        name: 'Maya Lin',
        email: 'maya@example.com',
        passwordHash: 'hash',
        role: 'TRAVELER',
      },
    });

    const failingThenPassingEmail = {
      sendEmail: vi
        .fn()
        .mockRejectedValueOnce(new Error('Transient timeout'))
        .mockResolvedValue({ messageId: 'retried_ok' }),
    };

    const mockSync = {
      evaluateAndCacheDestination: vi.fn(async () => ({
        overallScore: 78,
        overallLevel: 'HIGH',
      })),
    };

    const alertService = createAlertService({
      db,
      emailService: failingThenPassingEmail,
      syncService: mockSync,
      config: testConfig,
    });

    const now = new Date('2026-06-01T08:00:00Z');
    await db._stores.riskSnapshots.push({
      id: makeObjectId(500),
      destinationId: makeObjectId(1),
      overallLevel: 'LOW',
      recordedAt: new Date('2026-05-31T08:00:00Z'),
    });

    await db.alertSubscription.upsert({
      where: { userId_destinationId: { userId: user.id, destinationId: makeObjectId(1) } },
      create: {
        userId: user.id,
        destinationId: makeObjectId(1),
        categories: ['WEATHER', 'POLITICAL'],
        minSeverity: 'MODERATE',
        emailEnabled: true,
        inAppEnabled: true,
        active: true,
      },
      update: {},
    });

    await db.travelPlan.create({
      data: {
        userId: user.id,
        destinationId: makeObjectId(1),
        title: 'Week Ahead Trip',
        startDate: new Date('2026-06-06T08:00:00Z'),
        endDate: new Date('2026-06-10T08:00:00Z'),
      },
    });
    await db.travelPlan.create({
      data: {
        userId: user.id,
        destinationId: makeObjectId(1),
        title: 'Tomorrow Flight',
        startDate: new Date('2026-06-02T07:00:00Z'),
        endDate: new Date('2026-06-04T08:00:00Z'),
      },
    });

    const firstRun = await alertService.runScheduledEvaluation({ now });
    expect(firstRun.notificationsCreated).toBe(3);
    expect(firstRun.remindersSent).toBe(2);

    const emailLogs = db._stores.notificationDeliveryLogs.filter((l) => l.channel === 'EMAIL');
    expect(emailLogs.length).toBeGreaterThanOrEqual(1);
    const retryLog = emailLogs.find((l) => l.status === 'SENT' && l.attempts === 2);
    expect(retryLog).toBeDefined();

    const secondRun = await alertService.runScheduledEvaluation({ now });
    expect(secondRun.notificationsCreated).toBe(0);
    expect(secondRun.remindersSent).toBe(0);
  });

  it('supports traveler travel plans CRUD, subscriptions, notifications, and issue reporting', async () => {
    const traveler = request.agent(app);
    await traveler.post('/api/auth/register').send({
      name: 'Traveler One',
      email: 'traveler@example.com',
      password: 'StrongPassword123!',
    });

    const invalidDates = await traveler.post('/api/trips').send({
      destinationSlug: 'tokyo-japan',
      title: 'Invalid dates trip',
      startDate: '2026-08-10',
      endDate: '2026-08-05',
    });
    expect(invalidDates.status).toBe(400);

    const createdTrip = await traveler.post('/api/trips').send({
      destinationSlug: 'tokyo-japan',
      title: 'Summer Tokyo Conference',
      startDate: '2026-08-01',
      endDate: '2026-08-06',
      notes: 'Hotel near Shibuya',
    });
    expect(createdTrip.status).toBe(201);
    const tripId = createdTrip.body.trip.id;

    const listedTrips = await traveler.get('/api/trips');
    expect(listedTrips.status).toBe(200);
    expect(listedTrips.body.trips).toHaveLength(1);
    expect(listedTrips.body.trips[0].risk.overallLevel).toBeDefined();

    const patchedTrip = await traveler.patch(`/api/trips/${tripId}`).send({
      title: 'Updated Tokyo Conference',
    });
    expect(patchedTrip.status).toBe(200);
    expect(patchedTrip.body.trip.title).toBe('Updated Tokyo Conference');

    const otherTraveler = request.agent(app);
    await otherTraveler.post('/api/auth/register').send({
      name: 'Other User',
      email: 'other@example.com',
      password: 'StrongPassword123!',
    });
    const forbiddenDelete = await otherTraveler.delete(`/api/trips/${tripId}`);
    expect(forbiddenDelete.status).toBe(404);

    const subRes = await traveler.put('/api/subscriptions/tokyo-japan').send({
      categories: ['WEATHER', 'DISASTER'],
      minSeverity: 'MODERATE',
      emailEnabled: true,
      inAppEnabled: true,
      active: true,
    });
    expect(subRes.status).toBe(200);
    expect(subRes.body.subscription.categories).toEqual(['WEATHER', 'DISASTER']);

    const reportRes = await traveler.post('/api/reports').send({
      destinationSlug: 'tokyo-japan',
      category: 'WEATHER',
      subject: 'Heavy rail delay notice',
      description: 'Typhoon wind advisory causing local transit suspensions.',
    });
    expect(reportRes.status).toBe(201);
    expect(reportRes.body.report.status).toBe('OPEN');

    const delTrip = await traveler.delete(`/api/trips/${tripId}`);
    expect(delTrip.status).toBe(200);
  });

  it('enforces ADMIN role on /api/admin/* and serves analytics, overrides, manual alerts, and CSV export', async () => {
    const traveler = request.agent(app);
    await traveler.post('/api/auth/register').send({
      name: 'Regular Traveler',
      email: 'reg@example.com',
      password: 'StrongPassword123!',
    });

    const denied = await traveler.get('/api/admin/analytics');
    expect(denied.status).toBe(403);

    const adminReg = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'StrongPassword123!',
    });
    await db.user.update({ where: { id: adminReg.body.user.id }, data: { role: 'ADMIN' } });
    const admin = request.agent(app);
    await admin.post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'StrongPassword123!',
    });

    const missingReason = await admin.post('/api/admin/overrides').send({
      destinationId: makeObjectId(1),
      category: 'POLITICAL',
      overrideLevel: 'MODERATE',
      reason: 'ok',
    });
    expect(missingReason.status).toBe(400);

    const overrideRes = await admin.post('/api/admin/overrides').send({
      destinationId: makeObjectId(1),
      category: 'POLITICAL',
      overrideLevel: 'MODERATE',
      reason: 'Verified local election protests in central transit corridor.',
    });
    expect(overrideRes.status).toBe(201);
    expect(overrideRes.body.override.overrideLevel).toBe('MODERATE');

    const manualAlert = await admin.post('/api/admin/alerts').send({
      destinationId: makeObjectId(1),
      category: 'WEATHER',
      severity: 'HIGH',
      title: 'Coastal Storm Surge Bulletin',
      summary: 'High waves and coastal flooding expected along Tokyo Bay tonight.',
    });
    expect(manualAlert.status).toBe(201);

    const analytics = await admin.get('/api/admin/analytics');
    expect(analytics.status).toBe(200);
    expect(analytics.body.kpis.destinationsMonitored).toBe(1);
    expect(analytics.body.kpis).toHaveProperty('activeSubscriptions');
    expect(analytics.body.kpis).toHaveProperty('alertDeliverySuccessRate');
    expect(analytics.body.kpis).toHaveProperty('engagementRate');
    expect(analytics.body.kpis).toHaveProperty('riskAccuracyRate');

    const csv = await admin.get('/api/admin/export/csv');
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain('Destination,Country,ISO,OverallLevel');
    expect(csv.text).toContain('Tokyo,Japan,JP');
  });
});
