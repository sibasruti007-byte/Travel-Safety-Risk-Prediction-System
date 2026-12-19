import express from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';

const searchQuerySchema = z.object({
  q: z.string().trim().min(2, 'Search query must be at least 2 characters').max(100),
});

const batchEvaluateSchema = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1).max(160),
        name: z.string().trim().min(1).max(160),
        admin1: z.string().trim().max(160).nullable().optional(),
        countryName: z.string().trim().min(1).max(160),
        isoCode: z.string().trim().max(5).optional().default(''),
        latitude: z.number().finite(),
        longitude: z.number().finite(),
        timezone: z.string().trim().max(80).optional().default('UTC'),
      })
    )
    .min(1)
    .max(12),
});

export function createDestinationsRouter({ destinationService }) {
  const router = express.Router();

  router.get('/featured', async (_req, res, next) => {
    try {
      const destinations = await destinationService.getFeaturedWithRisks();
      return res.json({ destinations });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/countries', async (req, res, next) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const level = typeof req.query.level === 'string' ? req.query.level : '';
      const data = await destinationService.getWorldCountries({ q, level });
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/countries/:iso/states', async (req, res, next) => {
    try {
      const data = await destinationService.getCountryStates(req.params.iso);
      if (!data) {
        return res.status(404).json({ error: 'Country not found' });
      }
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/countries/:iso/cities', async (req, res, next) => {
    try {
      const data = destinationService.getStateCities(req.params.iso, 'ALL', {
        q: typeof req.query.q === 'string' ? req.query.q : '',
        page: req.query.page,
        limit: req.query.limit,
      });
      if (!data) {
        return res.status(404).json({ error: 'Country not found' });
      }
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/countries/:iso/states/:stateCode/cities', async (req, res, next) => {
    try {
      const data = destinationService.getStateCities(req.params.iso, req.params.stateCode, {
        q: typeof req.query.q === 'string' ? req.query.q : '',
        page: req.query.page,
        limit: req.query.limit,
      });
      if (!data) {
        return res.status(404).json({ error: 'Country or state not found' });
      }
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  });

  router.post('/batch-evaluate', validateBody(batchEvaluateSchema), async (req, res, next) => {
    try {
      const results = await destinationService.evaluateBatch(req.validatedBody.items);
      return res.json({ results });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/search', async (req, res, next) => {
    try {
      const parsed = searchQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Provide a search query of at least 2 characters' });
      }
      const results = await destinationService.searchDestinations(parsed.data.q);
      return res.json({ results });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:slug', async (req, res, next) => {
    try {
      const { slug } = req.params;
      const { startDate, endDate, name, country, iso, lat, lon, admin1, tz } = req.query;
      const data = await destinationService.getDestinationDetail(slug, {
        startDate,
        endDate,
        hint: { name, country, iso, lat, lon, admin1, tz },
      });
      if (!data) {
        return res.status(404).json({ error: 'Destination not found' });
      }
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:slug/history', async (req, res, next) => {
    try {
      const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 90);
      const history = await destinationService.getDestinationHistory(req.params.slug, days);
      if (!history) {
        return res.status(404).json({ error: 'Destination not found' });
      }
      return res.json({ history });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:slug/safety', async (req, res, next) => {
    try {
      const data = await destinationService.getDestinationDetail(req.params.slug);
      if (!data) {
        return res.status(404).json({ error: 'Destination not found' });
      }
      return res.json({ destination: data.destination, safety: data.safety });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
