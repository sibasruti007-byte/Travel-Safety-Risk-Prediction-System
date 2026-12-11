import { describe, expect, it } from 'vitest';
import { computeDestinationRisk } from '../services/riskEngine.js';

const okWeatherLow = {
  source: 'OPEN_METEO',
  sourceName: 'Open-Meteo Weather & Forecast',
  status: 'OK',
  lastUpdated: '2026-12-11T00:00:00Z',
  sourceUrl: 'https://open-meteo.com/',
  category: 'WEATHER',
  rawLevelSignal: 'LOW',
  score: 12,
  alerts: [],
  metrics: { reasons: ['Clear skies'] },
};

const okGdacsLow = {
  source: 'GDACS',
  sourceName: 'GDACS Global Disasters',
  status: 'OK',
  lastUpdated: '2026-12-11T00:00:00Z',
  sourceUrl: 'https://www.gdacs.org/',
  category: 'DISASTER',
  rawLevelSignal: 'LOW',
  score: 10,
  alerts: [],
  metrics: { matchedCount: 0 },
};

const okUsgsLow = {
  source: 'USGS',
  sourceName: 'USGS Earthquake Catalog',
  status: 'OK',
  lastUpdated: '2026-12-11T00:00:00Z',
  sourceUrl: 'https://earthquake.usgs.gov/',
  category: 'DISASTER',
  rawLevelSignal: 'LOW',
  score: 10,
  alerts: [],
  metrics: { quakeCount: 0, maxMagnitude: null },
};

const okPoliticalLow = {
  source: 'STATE_DEPT',
  sourceName: 'US Department of State Travel Advisories',
  status: 'OK',
  lastUpdated: '2026-12-11T00:00:00Z',
  sourceUrl: 'https://travel.state.gov/',
  category: 'POLITICAL',
  rawLevelSignal: 'LOW',
  score: 15,
  alerts: [],
  metrics: { advisoryLabel: 'Level 1: Exercise Normal Precautions' },
};

const okHealthLow = {
  source: 'WHO_DON',
  sourceName: 'WHO Disease Outbreak News',
  status: 'OK',
  lastUpdated: '2026-12-11T00:00:00Z',
  sourceUrl: 'https://www.who.int/',
  category: 'HEALTH',
  rawLevelSignal: 'LOW',
  score: 10,
  alerts: [],
  metrics: { outbreakCount: 0, lookbackDays: 90 },
};

describe('Explainable Risk Engine', () => {
  it('computes weighted score and returns Why this score factors', () => {
    const result = computeDestinationRisk({
      weatherResult: okWeatherLow,
      gdacsResult: okGdacsLow,
      usgsResult: okUsgsLow,
      stateDeptResult: okPoliticalLow,
      whoDonResult: okHealthLow,
    });

    // (30*15 + 25*12 + 25*10 + 20*10) / 100 = (450+300+250+200)/100 = 12
    expect(result.overallScore).toBe(12);
    expect(result.overallLevel).toBe('LOW');
    expect(result.dataCompleteness).toBe(100);
    expect(result.factors).toHaveLength(4);
  });

  it('re-normalizes weights when feeds are unavailable so missing data never lowers score', () => {
    const errorHealth = { ...okHealthLow, status: 'ERROR', rawLevelSignal: 'UNKNOWN', score: null };
    const highPolitical = { ...okPoliticalLow, rawLevelSignal: 'MODERATE', score: 50 };

    const withAllLowHealth = computeDestinationRisk({
      weatherResult: { ...okWeatherLow, rawLevelSignal: 'MODERATE', score: 50 },
      gdacsResult: { ...okGdacsLow, rawLevelSignal: 'MODERATE', score: 50 },
      usgsResult: okUsgsLow,
      stateDeptResult: highPolitical,
      whoDonResult: { ...okHealthLow, rawLevelSignal: 'MODERATE', score: 50 },
    });

    const withMissingHealth = computeDestinationRisk({
      weatherResult: { ...okWeatherLow, rawLevelSignal: 'MODERATE', score: 50 },
      gdacsResult: { ...okGdacsLow, rawLevelSignal: 'MODERATE', score: 50 },
      usgsResult: okUsgsLow,
      stateDeptResult: highPolitical,
      whoDonResult: errorHealth,
    });

    expect(withAllLowHealth.overallScore).toBe(50);
    expect(withMissingHealth.overallScore).toBe(50);
    expect(withMissingHealth.healthLevel).toBe('UNKNOWN');
    expect(withMissingHealth.dataCompleteness).toBe(75);
  });

  it('returns null score and UNKNOWN when all categories are unavailable', () => {
    const err = { status: 'ERROR', rawLevelSignal: 'UNKNOWN', score: null, alerts: [] };
    const result = computeDestinationRisk({
      weatherResult: err,
      gdacsResult: err,
      usgsResult: err,
      stateDeptResult: err,
      whoDonResult: err,
    });

    expect(result.overallScore).toBeNull();
    expect(result.overallLevel).toBe('UNKNOWN');
    expect(result.dataCompleteness).toBe(0);
  });

  it('forces overall level to at least HIGH when any single category is HIGH', () => {
    const result = computeDestinationRisk({
      weatherResult: { ...okWeatherLow, rawLevelSignal: 'HIGH', score: 78 },
      gdacsResult: okGdacsLow,
      usgsResult: okUsgsLow,
      stateDeptResult: okPoliticalLow,
      whoDonResult: okHealthLow,
    });

    expect(result.overallLevel).toBe('HIGH');
    expect(result.overallScore).toBeGreaterThanOrEqual(67);
    expect(result.factors.some((f) => f.category === 'OVERALL_RULE')).toBe(true);
  });

  it('applies admin severity overrides and logs reason', () => {
    const result = computeDestinationRisk({
      weatherResult: okWeatherLow,
      gdacsResult: okGdacsLow,
      usgsResult: okUsgsLow,
      stateDeptResult: okPoliticalLow,
      whoDonResult: okHealthLow,
      overrides: [
        {
          active: true,
          category: 'POLITICAL',
          overrideLevel: 'HIGH',
          reason: 'Localized transit strike and curfews',
        },
      ],
    });

    expect(result.politicalLevel).toBe('HIGH');
    expect(result.overallLevel).toBe('HIGH');
    expect(result.factors.find((f) => f.category === 'POLITICAL')?.reason).toContain(
      'Localized transit strike'
    );
  });
});
