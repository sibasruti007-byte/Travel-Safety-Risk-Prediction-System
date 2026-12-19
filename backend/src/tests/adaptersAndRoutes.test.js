import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

function createMockFetch({ failWho = false } = {}) {
  return async (url) => {
    if (url.includes('geocoding-api.open-meteo.com')) {
      return {
        ok: true,
        json: async () => ({
          results: [
            {
              id: 1850147,
              name: 'Tokyo',
              country: 'Japan',
              country_code: 'JP',
              latitude: 35.6895,
              longitude: 139.6917,
              timezone: 'Asia/Tokyo',
            },
          ],
        }),
      };
    }
    if (url.includes('api.open-meteo.com/v1/forecast')) {
      return {
        ok: true,
        json: async () => ({
          current: { temperature_2m: 14, weather_code: 1, wind_gusts_10m: 18, precipitation: 0 },
          daily: {
            time: ['2026-12-12', '2026-12-13'],
            weather_code: [1, 2],
            temperature_2m_max: [16, 15],
            temperature_2m_min: [8, 7],
            precipitation_sum: [0, 2],
            wind_gusts_10m_max: [20, 24],
          },
        }),
      };
    }
    if (url.includes('gdacs.org')) {
      return {
        ok: true,
        json: async () => ({ features: [] }),
      };
    }
    if (url.includes('earthquake.usgs.gov')) {
      return {
        ok: true,
        json: async () => ({ features: [] }),
      };
    }
    if (url.includes('cadataapi.state.gov/api/TravelAdvisories')) {
      return {
        ok: true,
        json: async () => [
          {
            id: 'adv-ja',
            Title: 'Japan - Level 1: Exercise Normal Precautions',
            Category: ['JA'],
            Summary: '<p>Exercise normal precautions in Japan.</p>',
            Link: 'https://travel.state.gov/japan',
            Updated: '2026-12-01T00:00:00Z',
          },
          {
            id: 'adv-po',
            Title: 'Portugal - Level 1: Exercise Normal Precautions',
            Category: ['PO'],
            Summary: '<p>Exercise normal precautions in Portugal.</p>',
            Link: 'https://travel.state.gov/portugal',
            Updated: '2026-12-01T00:00:00Z',
          },
          {
            id: 'adv-ic',
            Title: 'Iceland - Level 2: Exercise Increased Caution',
            Category: ['IC'],
            Summary: '<p>Volcanic activity near Reykjanes peninsula.</p>',
            Link: 'https://travel.state.gov/iceland',
            Updated: '2026-12-01T00:00:00Z',
          },
        ],
      };
    }
    if (url.includes('who.int/api/news/diseaseoutbreaknews')) {
      if (failWho) {
        return { ok: false, status: 503 };
      }
      return {
        ok: true,
        json: async () => ({ value: [] }),
      };
    }
    return { ok: false, status: 404 };
  };
}

describe('Phase 2 Destinations & Live Adapters API', () => {
  const testConfig = {
    PORT: 4000,
    NODE_ENV: 'test',
    DATABASE_URL: '',
    JWT_SECRET: 'test-jwt-secret-must-be-long-enough',
    JWT_EXPIRES_IN: '1h',
    FRONTEND_URL: 'http://localhost:5173',
    CRON_SECRET: 'test-cron-secret',
    BREVO_API_KEY: '',
    EMAIL_FROM_ADDRESS: 'noreply@test.local',
    EMAIL_FROM_NAME: 'SafeWay Test',
    RELIEFWEB_APPNAME: '',
  };

  it('returns featured destinations with evaluated risk snapshots', async () => {
    const app = createApp({ config: testConfig, fetchImpl: createMockFetch() });
    const res = await request(app).get('/api/destinations/featured');

    expect(res.status).toBe(200);
    expect(res.body.destinations).toHaveLength(6);
    const tokyo = res.body.destinations.find((d) => d.slug === 'tokyo-japan');
    const reykjavik = res.body.destinations.find((d) => d.slug === 'reykjavik-iceland');
    expect(tokyo.snapshot.overallLevel).toBe('LOW');
    expect(tokyo.snapshot.politicalLevel).toBe('LOW');
    expect(tokyo.snapshot.factors.length).toBeGreaterThanOrEqual(4);
    expect(reykjavik.snapshot.politicalLevel).toBe('MODERATE');
  });

  it('keeps failing category as UNKNOWN instead of Low', async () => {
    const app = createApp({ config: testConfig, fetchImpl: createMockFetch({ failWho: true }) });
    const res = await request(app).get('/api/destinations/tokyo-japan');

    expect(res.status).toBe(200);
    expect(res.body.snapshot.healthLevel).toBe('UNKNOWN');
    expect(res.body.snapshot.dataCompleteness).toBe(75);
    expect(res.body.snapshot.overallScore).not.toBeNull();
  });

  it('searches destinations via Open-Meteo geocoding', async () => {
    const app = createApp({ config: testConfig, fetchImpl: createMockFetch() });
    const res = await request(app).get('/api/destinations/search?q=tokyo');

    expect(res.status).toBe(200);
    expect(res.body.results.length).toBeGreaterThan(0);
    expect(res.body.results[0].name).toBe('Tokyo');
    expect(res.body.results[0].isoCode).toBe('JP');
  });

  it('serves live world directory for all countries, states, cities, and batch evaluation', async () => {
    const app = createApp({ config: testConfig, fetchImpl: createMockFetch() });

    const countriesRes = await request(app).get('/api/destinations/countries');
    expect(countriesRes.status).toBe(200);
    expect(countriesRes.body.summary.totalCountries).toBeGreaterThanOrEqual(240);
    const jp = countriesRes.body.countries.find((c) => c.isoCode === 'JP');
    expect(jp).toBeDefined();
    expect(jp.politicalLevel).toBe('LOW');
    expect(jp.politicalSummary).toContain('Exercise normal precautions in Japan');
    expect(Array.isArray(jp.politicalIndicators)).toBe(true);

    const statesRes = await request(app).get('/api/destinations/countries/IN/states');
    expect(statesRes.status).toBe(200);
    expect(statesRes.body.country.name).toBe('India');
    expect(statesRes.body.states.length).toBeGreaterThan(25);

    const citiesRes = await request(app).get('/api/destinations/countries/IN/states/MH/cities?limit=12');
    expect(citiesRes.status).toBe(200);
    expect(citiesRes.body.cities).toHaveLength(12);
    expect(citiesRes.body.totalCities).toBeGreaterThan(100);

    const batchRes = await request(app)
      .post('/api/destinations/batch-evaluate')
      .send({
        items: citiesRes.body.cities.slice(0, 2).map((c) => ({
          slug: c.slug,
          name: c.name,
          admin1: c.admin1,
          countryName: c.countryName,
          isoCode: c.countryCode,
          latitude: c.latitude,
          longitude: c.longitude,
          timezone: c.timezone,
        })),
      });
    expect(batchRes.status).toBe(200);
    expect(batchRes.body.results).toHaveLength(2);
    expect(batchRes.body.results[0].weatherLevel).toBe('LOW');
    expect(batchRes.body.results[0].currentTempC).toBe(14);
  });

  it('fast-falls back cleanly when DATABASE_URL is a placeholder or DB query hangs', async () => {
    const hangingDb = {
      destination: {
        findMany: () => new Promise(() => {}),
        findUnique: () => new Promise(() => {}),
      },
      feedSyncLog: {
        create: () => new Promise(() => {}),
      },
    };
    const appWithPlaceholder = createApp({
      db: hangingDb,
      config: {
        ...testConfig,
        DATABASE_URL: 'mongodb+srv://user:<db_password>@cluster0.example.mongodb.net/safeway',
      },
      fetchImpl: createMockFetch(),
    });

    const start = Date.now();
    const res = await request(appWithPlaceholder).get('/api/destinations/featured');
    const elapsedMs = Date.now() - start;

    expect(res.status).toBe(200);
    expect(res.body.destinations).toHaveLength(6);
    expect(elapsedMs).toBeLessThan(1200);
  });
});
