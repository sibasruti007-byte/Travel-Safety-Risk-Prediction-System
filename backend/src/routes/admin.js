import express from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';

const manualAlertSchema = z.object({
  destinationId: z.string().regex(/^[a-f\d]{24}$/i, 'Valid destination ID required'),
  category: z.enum(['WEATHER', 'DISASTER', 'HEALTH', 'POLITICAL']),
  severity: z.enum(['LOW', 'MODERATE', 'HIGH']),
  title: z.string().trim().min(4).max(160),
  summary: z.string().trim().min(10).max(1000),
  sourceUrl: z.string().url().optional(),
});

const overrideSchema = z.object({
  destinationId: z.string().regex(/^[a-f\d]{24}$/i, 'Valid destination ID required'),
  category: z.enum(['WEATHER', 'DISASTER', 'HEALTH', 'POLITICAL']).nullable().optional(),
  overrideLevel: z.enum(['LOW', 'MODERATE', 'HIGH']),
  reason: z.string().trim().min(5, 'Reason is required for severity overrides').max(500),
});

const updateReportSchema = z.object({
  status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED']),
  adminNotes: z.string().trim().max(1000).optional(),
});

const reviewSnapshotSchema = z.object({
  accurate: z.boolean(),
});

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function createAdminRouter({ db, alertService, requireAuth, requireRole }) {
  const router = express.Router();
  router.use(requireAuth, requireRole('ADMIN'));

  router.get('/feeds', async (_req, res, next) => {
    try {
      const logs = await db.feedSyncLog.findMany({
        orderBy: { syncedAt: 'desc' },
        take: 40,
      });
      return res.json({ logs });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/feeds/sync', async (_req, res, next) => {
    try {
      const summary = await alertService.runScheduledEvaluation();
      return res.json(summary);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/destinations', async (_req, res, next) => {
    try {
      const destinations = await db.destination.findMany({
        orderBy: { name: 'asc' },
        include: {
          riskSnapshots: {
            orderBy: { recordedAt: 'desc' },
            take: 1,
          },
          alerts: {
            orderBy: { lastUpdatedAt: 'desc' },
            take: 5,
          },
        },
      });
      return res.json({ destinations });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/alerts', validateBody(manualAlertSchema), async (req, res, next) => {
    try {
      const now = new Date();
      const alert = await db.alert.create({
        data: {
          destinationId: req.validatedBody.destinationId,
          externalId: `manual-${Date.now()}`,
          source: 'MANUAL',
          category: req.validatedBody.category,
          severity: req.validatedBody.severity,
          title: req.validatedBody.title,
          summary: req.validatedBody.summary,
          sourceUrl: req.validatedBody.sourceUrl || 'https://travel.state.gov/',
          publishedAt: now,
          lastUpdatedAt: now,
          isManual: true,
          createdByAdminId: req.user.id,
        },
      });
      return res.status(201).json({ alert });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/alerts/:id', async (req, res, next) => {
    try {
      await db.alert.delete({ where: { id: req.params.id } });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/overrides', async (_req, res, next) => {
    try {
      const overrides = await db.severityOverride.findMany({
        include: { destination: true, admin: { select: { name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 40,
      });
      return res.json({ overrides });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/overrides', validateBody(overrideSchema), async (req, res, next) => {
    try {
      const latestSnap = await db.riskSnapshot.findFirst({
        where: { destinationId: req.validatedBody.destinationId },
        orderBy: { recordedAt: 'desc' },
      });

      const cat = req.validatedBody.category || null;
      const previousLevel = cat
        ? latestSnap?.[`${cat.toLowerCase()}Level`] || 'UNKNOWN'
        : latestSnap?.overallLevel || 'UNKNOWN';

      const override = await db.severityOverride.create({
        data: {
          destinationId: req.validatedBody.destinationId,
          category: cat,
          previousLevel,
          overrideLevel: req.validatedBody.overrideLevel,
          reason: req.validatedBody.reason,
          adminId: req.user.id,
          active: true,
        },
        include: { destination: true },
      });
      return res.status(201).json({ override });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/overrides/:id/deactivate', async (req, res, next) => {
    try {
      const override = await db.severityOverride.update({
        where: { id: req.params.id },
        data: { active: false },
      });
      return res.json({ override });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/reports', async (_req, res, next) => {
    try {
      const reports = await db.userReport.findMany({
        include: {
          destination: true,
          user: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      return res.json({ reports });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/reports/:id', validateBody(updateReportSchema), async (req, res, next) => {
    try {
      const report = await db.userReport.update({
        where: { id: req.params.id },
        data: {
          status: req.validatedBody.status,
          adminNotes: req.validatedBody.adminNotes ?? null,
          resolvedById: req.user.id,
        },
      });
      return res.json({ report });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/snapshots/:id/review', validateBody(reviewSnapshotSchema), async (req, res, next) => {
    try {
      const snapshot = await db.riskSnapshot.update({
        where: { id: req.params.id },
        data: {
          isAdminReviewed: true,
          reviewedAccurate: req.validatedBody.accurate,
        },
      });
      return res.json({ snapshot });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/analytics', async (_req, res, next) => {
    try {
      const [
        destinationsMonitored,
        activeSubscriptions,
        totalDeliveries,
        sentDeliveries,
        totalNotifications,
        readNotifications,
        reviewedSnapshots,
        accurateSnapshots,
        openReports,
      ] = await Promise.all([
        db.destination.count(),
        db.alertSubscription.count({ where: { active: true } }),
        db.notificationDeliveryLog.count(),
        db.notificationDeliveryLog.count({ where: { status: 'SENT' } }),
        db.notification.count(),
        db.notification.count({ where: { isRead: true } }),
        db.riskSnapshot.count({ where: { isAdminReviewed: true } }),
        db.riskSnapshot.count({ where: { isAdminReviewed: true, reviewedAccurate: true } }),
        db.userReport.count({ where: { status: 'OPEN' } }),
      ]);

      const alertDeliverySuccessRate =
        totalDeliveries > 0 ? Math.round((sentDeliveries / totalDeliveries) * 100) : null;
      const engagementRate =
        totalNotifications > 0 ? Math.round((readNotifications / totalNotifications) * 100) : null;
      const riskAccuracyRate =
        reviewedSnapshots > 0 ? Math.round((accurateSnapshots / reviewedSnapshots) * 100) : null;

      return res.json({
        kpis: {
          destinationsMonitored,
          activeSubscriptions,
          alertDeliverySuccessRate,
          engagementRate,
          riskAccuracyRate,
          reviewedSamples: reviewedSnapshots,
          openReports,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/export/csv', async (_req, res, next) => {
    try {
      const destinations = await db.destination.findMany({
        orderBy: { name: 'asc' },
        include: {
          riskSnapshots: { orderBy: { recordedAt: 'desc' }, take: 1 },
          _count: { select: { alerts: true, travelPlans: true } },
        },
      });

      const header = [
        'Destination',
        'Country',
        'ISO',
        'OverallLevel',
        'OverallScore',
        'Political',
        'Weather',
        'Disaster',
        'Health',
        'DataCompletenessPct',
        'ActiveAlerts',
        'PlannedTrips',
        'LastUpdated',
      ].join(',');

      const lines = destinations.map((d) => {
        const snap = d.riskSnapshots[0];
        return [
          escapeCsvCell(d.name),
          escapeCsvCell(d.countryName),
          escapeCsvCell(d.isoCode),
          escapeCsvCell(snap?.overallLevel || 'UNKNOWN'),
          escapeCsvCell(snap?.overallScore ?? ''),
          escapeCsvCell(snap?.politicalLevel || 'UNKNOWN'),
          escapeCsvCell(snap?.weatherLevel || 'UNKNOWN'),
          escapeCsvCell(snap?.disasterLevel || 'UNKNOWN'),
          escapeCsvCell(snap?.healthLevel || 'UNKNOWN'),
          escapeCsvCell(snap?.dataCompleteness ?? 0),
          escapeCsvCell(d._count.alerts),
          escapeCsvCell(d._count.travelPlans),
          escapeCsvCell(snap?.recordedAt ? new Date(snap.recordedAt).toISOString() : ''),
        ].join(',');
      });

      const csv = [header, ...lines].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="safeway-risk-export.csv"');
      return res.status(200).send(csv);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
