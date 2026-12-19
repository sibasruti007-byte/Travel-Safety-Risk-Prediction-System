import crypto from 'node:crypto';
import express from 'express';

function safeSecretEqual(provided, expected) {
  const a = Buffer.from(String(provided || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createJobsRouter({ alertService, config }) {
  const router = express.Router();

  router.post('/run', async (req, res, next) => {
    try {
      const providedSecret = req.get('x-cron-secret') || '';
      if (!safeSecretEqual(providedSecret, config.CRON_SECRET)) {
        return res.status(401).json({ error: 'Invalid or missing cron secret' });
      }
      const summary = await alertService.runScheduledEvaluation();
      return res.json(summary);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
