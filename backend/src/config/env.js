import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().optional().default(''),
  JWT_SECRET: z.string().min(16).default('dev-insecure-jwt-secret-change-in-prod'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  CRON_SECRET: z.string().default('dev-cron-secret-change-in-prod'),
  BREVO_API_KEY: z.string().optional().default(''),
  EMAIL_FROM_ADDRESS: z.string().default('noreply@safeway-travel.local'),
  EMAIL_FROM_NAME: z.string().default('SafeWay Travel Advisory'),
  RELIEFWEB_APPNAME: z.string().optional().default(''),
});

export function loadEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  const config = parsed.data;
  if (
    config.NODE_ENV === 'production' &&
    (config.JWT_SECRET.startsWith('dev-') || !config.DATABASE_URL)
  ) {
    throw new Error('Production environment requires DATABASE_URL and a strong JWT_SECRET.');
  }
  return config;
}

export const env = loadEnv();
