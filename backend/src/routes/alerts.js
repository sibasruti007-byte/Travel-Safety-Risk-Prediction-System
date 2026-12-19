import express from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';

const subscriptionSchema = z.object({
  categories: z
    .array(z.enum(['WEATHER', 'DISASTER', 'HEALTH', 'POLITICAL']))
    .min(1, 'Select at least one category'),
  minSeverity: z.enum(['LOW', 'MODERATE', 'HIGH']).default('MODERATE'),
  emailEnabled: z.boolean().default(true),
  inAppEnabled: z.boolean().default(true),
  active: z.boolean().default(true),
});

export function createAlertsAndNotificationsRouter({ db, destinationService, requireAuth }) {
  const router = express.Router();

  router.get('/subscriptions', requireAuth, async (req, res, next) => {
    try {
      const subscriptions = await db.alertSubscription.findMany({
        where: { userId: req.user.id },
        include: { destination: true },
        orderBy: { updatedAt: 'desc' },
      });
      return res.json({ subscriptions });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/subscriptions/:slug', requireAuth, validateBody(subscriptionSchema), async (req, res, next) => {
    try {
      const detail = await destinationService.getDestinationDetail(req.params.slug);
      if (!detail?.destination?.id || !/^[a-f\d]{24}$/i.test(detail.destination.id)) {
        return res.status(404).json({ error: 'Destination not found' });
      }

      const subscription = await db.alertSubscription.upsert({
        where: {
          userId_destinationId: {
            userId: req.user.id,
            destinationId: detail.destination.id,
          },
        },
        update: req.validatedBody,
        create: {
          userId: req.user.id,
          destinationId: detail.destination.id,
          ...req.validatedBody,
        },
        include: { destination: true },
      });

      return res.json({ subscription });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/subscriptions/:id', requireAuth, async (req, res, next) => {
    try {
      const existing = await db.alertSubscription.findUnique({ where: { id: req.params.id } });
      if (!existing || existing.userId !== req.user.id) {
        return res.status(404).json({ error: 'Subscription not found' });
      }
      await db.alertSubscription.delete({ where: { id: existing.id } });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/notifications', requireAuth, async (req, res, next) => {
    try {
      const filter = req.query.filter;
      const where = { userId: req.user.id };
      if (filter === 'unread') where.isRead = false;
      if (filter === 'read') where.isRead = true;

      const [notifications, unreadCount] = await Promise.all([
        db.notification.findMany({
          where,
          include: { destination: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        db.notification.count({ where: { userId: req.user.id, isRead: false } }),
      ]);

      return res.json({ notifications, unreadCount });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/notifications/:id/read', requireAuth, async (req, res, next) => {
    try {
      const existing = await db.notification.findUnique({ where: { id: req.params.id } });
      if (!existing || existing.userId !== req.user.id) {
        return res.status(404).json({ error: 'Notification not found' });
      }

      const notification = await db.notification.update({
        where: { id: existing.id },
        data: { isRead: true, readAt: new Date() },
      });
      return res.json({ notification });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/notifications/read-all', requireAuth, async (req, res, next) => {
    try {
      await db.notification.updateMany({
        where: { userId: req.user.id, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
