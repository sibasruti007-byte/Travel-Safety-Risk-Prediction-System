import express from 'express';
import { z } from 'zod';

const searchQuerySchema = z.object({
  q: z.string().trim().min(2, 'Search query must be at least 2 characters').max(100),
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
      const { startDate, endDate, name, country, iso, lat, lon } = req.query;
      const data = await destinationService.getDestinationDetail(slug, {
        startDate,
        endDate,
        hint: { name, country, iso, lat, lon },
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
