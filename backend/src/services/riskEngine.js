import { LEVEL_RANK, RISK_WEIGHTS, scoreToLevel } from '../config/riskRules.js';

const LEVEL_TO_OVERRIDE_SCORE = {
  LOW: 15,
  MODERATE: 50,
  HIGH: 80,
  UNKNOWN: null,
};

function combineDisasterFeeds({ gdacsResult, usgsResult, reliefWebResult }) {
  const activeFeeds = [gdacsResult, usgsResult, reliefWebResult].filter(
    (r) => r && (r.status === 'OK' || r.status === 'STALE') && r.score !== null
  );

  const primarySource = gdacsResult?.status === 'OK' ? gdacsResult : usgsResult || gdacsResult;

  if (activeFeeds.length === 0) {
    return {
      category: 'DISASTER',
      level: 'UNKNOWN',
      score: null,
      status: 'ERROR',
      sourceName: 'GDACS & USGS Earthquakes',
      sourceUrl: 'https://www.gdacs.org/',
      lastUpdated: null,
      reason: 'Disaster feeds (GDACS and USGS) are currently unavailable.',
      alerts: [],
    };
  }

  const maxScore = Math.max(...activeFeeds.map((f) => f.score));
  const level = scoreToLevel(maxScore);
  const alerts = activeFeeds.flatMap((f) => f.alerts || []);
  const latestTimestamp = activeFeeds
    .map((f) => f.lastUpdated)
    .filter(Boolean)
    .sort()
    .at(-1);

  const gdacsCount = gdacsResult?.metrics?.matchedCount ?? 0;
  const quakeCount = usgsResult?.metrics?.quakeCount ?? 0;
  const maxMag = usgsResult?.metrics?.maxMagnitude;

  const reasonParts = [];
  if (gdacsResult?.status === 'OK') {
    reasonParts.push(
      gdacsCount > 0
        ? `${gdacsCount} GDACS disaster event(s) near destination`
        : 'No active GDACS disaster events'
    );
  } else {
    reasonParts.push('GDACS feed unavailable');
  }

  if (usgsResult?.status === 'OK') {
    reasonParts.push(
      quakeCount > 0
        ? `${quakeCount} recent earthquake(s) (max M${maxMag?.toFixed(1) || '?'})`
        : 'No significant recent earthquakes (M3.5+) nearby'
    );
  } else {
    reasonParts.push('USGS earthquake feed unavailable');
  }

  return {
    category: 'DISASTER',
    level,
    score: maxScore,
    status: activeFeeds.some((f) => f.status === 'STALE') ? 'STALE' : 'OK',
    sourceName: 'GDACS & USGS Earthquakes',
    sourceUrl: primarySource?.sourceUrl || 'https://www.gdacs.org/',
    lastUpdated: latestTimestamp || null,
    reason: reasonParts.join('; '),
    alerts,
  };
}

function summarizeCategory(result, category, fallbackName, fallbackUrl, reasonBuilder) {
  if (!result || result.status === 'ERROR' || result.rawLevelSignal === 'UNKNOWN' || result.score === null) {
    return {
      category,
      level: 'UNKNOWN',
      score: null,
      status: result?.status === 'STALE' ? 'STALE' : 'ERROR',
      sourceName: result?.sourceName || fallbackName,
      sourceUrl: result?.sourceUrl || fallbackUrl,
      lastUpdated: result?.lastUpdated || null,
      reason: result?.error
        ? `${fallbackName} unavailable (${result.error})`
        : result?.metrics?.reason || `${fallbackName} data unavailable`,
      alerts: [],
    };
  }

  return {
    category,
    level: result.rawLevelSignal,
    score: result.score,
    status: result.status,
    sourceName: result.sourceName || fallbackName,
    sourceUrl: result.sourceUrl || fallbackUrl,
    lastUpdated: result.lastUpdated,
    reason: reasonBuilder(result),
    alerts: result.alerts || [],
  };
}

/**
 * Deterministic, explainable rule-based risk calculation.
 */
export function computeDestinationRisk({
  weatherResult,
  gdacsResult,
  usgsResult,
  stateDeptResult,
  whoDonResult,
  reliefWebResult = null,
  overrides = [],
}) {
  const weather = summarizeCategory(
    weatherResult,
    'WEATHER',
    'Open-Meteo Weather & Forecast',
    'https://open-meteo.com/',
    (r) => (r.metrics?.reasons || []).join('; ') || 'Forecast conditions evaluated.'
  );

  const disaster = combineDisasterFeeds({ gdacsResult, usgsResult, reliefWebResult });

  const health = summarizeCategory(
    whoDonResult,
    'HEALTH',
    'WHO Disease Outbreak News',
    'https://www.who.int/emergencies/disease-outbreak-news',
    (r) =>
      r.metrics?.outbreakCount > 0
        ? `${r.metrics.outbreakCount} WHO Disease Outbreak notice(s) in the last ${r.metrics.lookbackDays} days`
        : `No WHO Disease Outbreak notices for this country in the last ${r.metrics?.lookbackDays || 90} days`
  );

  const political = summarizeCategory(
    stateDeptResult,
    'POLITICAL',
    'US Department of State Travel Advisories',
    'https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html',
    (r) => {
      const base = r.metrics?.advisoryLabel || r.metrics?.reason || 'Official travel advisory evaluated';
      const tags =
        Array.isArray(r.metrics?.riskIndicators) && r.metrics.riskIndicators.length > 0
          ? ` [${r.metrics.riskIndicators.join(', ')}]`
          : '';
      const excerpt = r.metrics?.advisorySummary ? ` — ${r.metrics.advisorySummary}` : '';
      return `${base}${tags}${excerpt}`;
    }
  );

  const categories = {
    WEATHER: weather,
    DISASTER: disaster,
    HEALTH: health,
    POLITICAL: political,
  };

  // Apply active admin category overrides
  for (const ov of overrides) {
    if (ov.active && ov.category && categories[ov.category]) {
      const cat = categories[ov.category];
      cat.level = ov.overrideLevel;
      cat.score = LEVEL_TO_OVERRIDE_SCORE[ov.overrideLevel];
      cat.reason = `Admin override (${ov.overrideLevel}): ${ov.reason}`;
      cat.isOverridden = true;
    }
  }

  // Re-normalize weights across known categories only (missing data NEVER lowers score)
  let weightedSum = 0;
  let activeWeightSum = 0;
  const knownEntries = [];

  for (const [catKey, cat] of Object.entries(categories)) {
    const weight = RISK_WEIGHTS[catKey];
    if (cat.level !== 'UNKNOWN' && cat.score !== null) {
      weightedSum += weight * cat.score;
      activeWeightSum += weight;
      knownEntries.push(cat);
    }
  }

  const dataCompleteness = Math.round((knownEntries.length / 4) * 100);
  let overallScore = activeWeightSum > 0 ? Math.round(weightedSum / activeWeightSum) : null;
  let overallLevel = overallScore !== null ? scoreToLevel(overallScore) : 'UNKNOWN';

  // Rule: Any HIGH category makes overall level at least HIGH
  const highCategories = knownEntries.filter((c) => c.level === 'HIGH');
  const escalatedByHighCategory = highCategories.length > 0 && overallLevel !== 'HIGH';
  if (highCategories.length > 0) {
    overallLevel = 'HIGH';
    if (overallScore !== null && overallScore < 67) {
      overallScore = 67;
    }
  }

  // Apply active overall override if present
  const overallOverride = overrides.find((ov) => ov.active && !ov.category);
  if (overallOverride) {
    overallLevel = overallOverride.overrideLevel;
    if (overallScore === null || LEVEL_RANK[overallOverride.overrideLevel] !== LEVEL_RANK[scoreToLevel(overallScore)]) {
      overallScore = LEVEL_TO_OVERRIDE_SCORE[overallOverride.overrideLevel];
    }
  }

  const factors = Object.entries(categories).map(([catKey, cat]) => ({
    category: catKey,
    weight: RISK_WEIGHTS[catKey],
    level: cat.level,
    score: cat.score,
    status: cat.status,
    reason: cat.reason,
    sourceName: cat.sourceName,
    sourceUrl: cat.sourceUrl,
    lastUpdated: cat.lastUpdated,
  }));

  if (escalatedByHighCategory) {
    factors.push({
      category: 'OVERALL_RULE',
      weight: 0,
      level: 'HIGH',
      score: overallScore,
      status: 'OK',
      reason: `Overall risk escalated to High because ${highCategories.map((c) => c.category).join(', ')} is High.`,
      sourceName: 'SafeWay Risk Rules',
      sourceUrl: null,
      lastUpdated: new Date().toISOString(),
    });
  }

  if (overallOverride) {
    factors.push({
      category: 'ADMIN_OVERRIDE',
      weight: 0,
      level: overallOverride.overrideLevel,
      score: overallScore,
      status: 'OK',
      reason: `Admin overall override (${overallOverride.overrideLevel}): ${overallOverride.reason}`,
      sourceName: 'Admin Severity Override',
      sourceUrl: null,
      lastUpdated: overallOverride.createdAt || new Date().toISOString(),
    });
  }

  const alerts = Object.values(categories)
    .flatMap((c) => c.alerts || [])
    .sort((a, b) => new Date(b.lastUpdatedAt) - new Date(a.lastUpdatedAt));

  return {
    overallScore,
    overallLevel,
    weatherLevel: weather.level,
    disasterLevel: disaster.level,
    healthLevel: health.level,
    politicalLevel: political.level,
    weatherScore: weather.score,
    disasterScore: disaster.score,
    healthScore: health.score,
    politicalScore: political.score,
    dataCompleteness,
    factors,
    alerts,
    weatherMetrics: weatherResult?.metrics || null,
  };
}
