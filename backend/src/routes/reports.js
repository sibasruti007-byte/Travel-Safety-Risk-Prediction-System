import express from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { AUTH_COOKIE_NAME } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const reportSchema = z.object({
  destinationSlug: z.string().trim().optional(),
  category: z.enum(['WEATHER', 'DISASTER', 'HEALTH', 'POLITICAL']).optional(),
  subject: z.string().trim().min(4, 'Subject must be at least 4 characters').max(140),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
});

export function createReportsRouter({ db, config }) {
  const router = express.Router();

  router.post('/', validateBody(reportSchema), async (req, res, next) => {
    try {
      let userId = null;
      const token = req.cookies?.[AUTH_COOKIE_NAME];
      if (token) {
        try {
          const payload = jwt.verify(token, config.JWT_SECRET);
          userId = payload.sub;
        } catch {
          userId = null;
        }
      }

      let destinationId = null;
      if (req.validatedBody.destinationSlug) {
        const dest = await db.destination.findUnique({
          where: { slug: req.validatedBody.destinationSlug },
        });
        if (dest) destinationId = dest.id;
      }

      const report = await db.userReport.create({
        data: {
          userId,
          destinationId,
          category: req.validatedBody.category || null,
          subject: req.validatedBody.subject,
          description: req.validatedBody.description,
        },
      });

      return res.status(201).json({ report });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
