import express from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';

const createTripSchema = z.object({
  destinationSlug: z.string().trim().min(2),
  title: z.string().trim().min(2).max(120),
  startDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Valid start date required'),
  endDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Valid end date required'),
  notes: z.string().trim().max(500).optional(),
});

const updateTripSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  startDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Valid start date required')
    .optional(),
  endDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Valid end date required')
    .optional(),
  notes: z.string().trim().max(500).optional(),
});

export function createTripsRouter({ db, destinationService, syncService, requireAuth }) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const plans = await db.travelPlan.findMany({
        where: { userId: req.user.id },
        include: { destination: true },
        orderBy: { startDate: 'asc' },
      });

      const enriched = await Promise.all(
        plans.map(async (plan) => {
          const risk = await syncService.evaluateAndCacheDestination(plan.destination, {
            startDate: plan.startDate,
            endDate: plan.endDate,
          });
          return {
            id: plan.id,
            title: plan.title,
            startDate: plan.startDate,
            endDate: plan.endDate,
            notes: plan.notes,
            destination: {
              id: plan.destination.id,
              slug: plan.destination.slug,
              name: plan.destination.name,
              countryName: plan.destination.countryName,
              isoCode: plan.destination.isoCode,
            },
            risk: {
              overallScore: risk.overallScore,
              overallLevel: risk.overallLevel,
              weatherLevel: risk.weatherLevel,
              disasterLevel: risk.disasterLevel,
              healthLevel: risk.healthLevel,
              politicalLevel: risk.politicalLevel,
              usedTripWindow: Boolean(risk.weatherMetrics?.usedTripWindow),
            },
          };
        })
      );

      return res.json({ trips: enriched });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', validateBody(createTripSchema), async (req, res, next) => {
    try {
      const { destinationSlug, title, startDate, endDate, notes } = req.validatedBody;
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end < start) {
        return res.status(400).json({ error: 'End date must be on or after start date' });
      }

      const detail = await destinationService.getDestinationDetail(destinationSlug);
      if (!detail || !detail.destination?.id || !/^[a-f\d]{24}$/i.test(detail.destination.id)) {
        return res.status(404).json({ error: 'Destination could not be resolved in database' });
      }

      const trip = await db.travelPlan.create({
        data: {
          userId: req.user.id,
          destinationId: detail.destination.id,
          title,
          startDate: start,
          endDate: end,
          notes: notes || null,
        },
        include: { destination: true },
      });

      return res.status(201).json({ trip });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id', validateBody(updateTripSchema), async (req, res, next) => {
    try {
      const existing = await db.travelPlan.findUnique({ where: { id: req.params.id } });
      if (!existing || existing.userId !== req.user.id) {
        return res.status(404).json({ error: 'Travel plan not found' });
      }

      const nextStart = req.validatedBody.startDate
        ? new Date(req.validatedBody.startDate)
        : existing.startDate;
      const nextEnd = req.validatedBody.endDate
        ? new Date(req.validatedBody.endDate)
        : existing.endDate;
      if (nextEnd < nextStart) {
        return res.status(400).json({ error: 'End date must be on or after start date' });
      }

      const trip = await db.travelPlan.update({
        where: { id: existing.id },
        data: {
          title: req.validatedBody.title ?? existing.title,
          startDate: nextStart,
          endDate: nextEnd,
          notes:
            req.validatedBody.notes !== undefined ? req.validatedBody.notes || null : existing.notes,
        },
        include: { destination: true },
      });

      return res.json({ trip });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const existing = await db.travelPlan.findUnique({ where: { id: req.params.id } });
      if (!existing || existing.userId !== req.user.id) {
        return res.status(404).json({ error: 'Travel plan not found' });
      }
      await db.travelPlan.delete({ where: { id: existing.id } });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
