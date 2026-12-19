import { createRequire } from 'node:module';
import { evaluateGdacsForDestination } from '../adapters/gdacsAdapter.js';
import { searchLocations } from '../adapters/openMeteoAdapter.js';
import { evaluateStateDeptForDestination } from '../adapters/stateDeptAdapter.js';
import { evaluateWhoDonForDestination } from '../adapters/whoDonAdapter.js';
import { isoToStateDeptTag } from '../config/countryCodeMap.js';
import { LEVEL_RANK } from '../config/riskRules.js';
import { DEFAULT_DESTINATIONS } from './syncService.js';

const require = createRequire(import.meta.url);
const { Country, State, City } = require('country-state-city');

export function buildDestinationSlug(name, countryName, admin1 = '') {
  const parts = admin1 && admin1.toLowerCase() !== name.toLowerCase()
    ? `${name}-${admin1}-${countryName}`
    : `${name}-${countryName}`;
  return parts
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function classifyGeoFeature(featureCode) {
  const code = String(featureCode || '').toUpperCase();
  if (code.startsWith('PCL')) return 'COUNTRY';
  if (code === 'ADM1' || code === 'ADM2') return 'STATE';
  return 'CITY';
}

function computeGlobalSummaryLevel(politicalLevel, healthLevel, disasterLevel) {
  const levels = [politicalLevel, healthLevel, disasterLevel];
  if (levels.includes('HIGH')) return 'HIGH';
  if (levels.includes('MODERATE')) return 'MODERATE';
  if (levels.some((l) => l === 'LOW')) return 'LOW';
  return 'UNKNOWN';
}

export function createDestinationService({ db, config, syncService, fetchImpl = fetch }) {
  const hasDb = () =>
    Boolean(config?.DATABASE_URL) && !/<[^>]+>/.test(String(config.DATABASE_URL));
  const runDb = syncService?.runDbSafely
    ? syncService.runDbSafely
    : async (fn, fallback = null) => {
        if (!hasDb()) return fallback;
        try {
          return await fn();
        } catch {
          return fallback;
        }
      };

  async function ensureFeaturedList() {
    const rows = await runDb(
      () =>
        db.destination.findMany({
          where: { isFeatured: true },
          orderBy: { name: 'asc' },
        }),
      []
    );
    return Array.isArray(rows) && rows.length > 0 ? rows : DEFAULT_DESTINATIONS;
  }

  async function getFeaturedWithRisks() {
    const featured = await ensureFeaturedList();
    const results = await Promise.all(
      featured.map(async (dest) => {
        const snapshot = await syncService.evaluateAndCacheDestination(dest);
        return {
          slug: dest.slug,
          name: dest.name,
          countryName: dest.countryName,
          isoCode: dest.isoCode,
          latitude: dest.latitude,
          longitude: dest.longitude,
          snapshot: {
            overallScore: snapshot.overallScore,
            overallLevel: snapshot.overallLevel,
            weatherLevel: snapshot.weatherLevel,
            disasterLevel: snapshot.disasterLevel,
            healthLevel: snapshot.healthLevel,
            politicalLevel: snapshot.politicalLevel,
            weatherScore: snapshot.weatherScore,
            disasterScore: snapshot.disasterScore,
            healthScore: snapshot.healthScore,
            politicalScore: snapshot.politicalScore,
            dataCompleteness: snapshot.dataCompleteness,
            factors: snapshot.factors,
            recordedAt: snapshot.recordedAt,
          },
        };
      })
    );
    return results;
  }

  async function getWorldCountries({ q = '', level = '' } = {}) {
    const { gdacsGlobal, stateDeptGlobal, whoGlobal } = await syncService.getGlobalFeedsSnapshot();
    const allCountries = Country.getAllCountries();
    const queryLower = String(q || '').trim().toLowerCase();
    const levelFilter = String(level || '').trim().toUpperCase();

    let highCount = 0;
    let moderateCount = 0;
    let lowCount = 0;
    let unknownCount = 0;
    let activeHealthOutbreakCountries = 0;
    let activeDisasterCountries = 0;

    const evaluatedCountries = allCountries.map((c) => {
      const lat = Number(c.latitude) || 0;
      const lon = Number(c.longitude) || 0;
      const stateDeptTag = isoToStateDeptTag(c.isoCode);

      const political = evaluateStateDeptForDestination(stateDeptGlobal, {
        isoCode: c.isoCode,
        countryName: c.name,
        stateDeptTag,
      });
      const health = evaluateWhoDonForDestination(whoGlobal, {
        countryName: c.name,
      });
      const disaster = evaluateGdacsForDestination(gdacsGlobal, {
        latitude: lat,
        longitude: lon,
        countryName: c.name,
      });

      const globalLevel = computeGlobalSummaryLevel(
        political.rawLevelSignal,
        health.rawLevelSignal,
        disaster.rawLevelSignal
      );

      if (globalLevel === 'HIGH') highCount++;
      else if (globalLevel === 'MODERATE') moderateCount++;
      else if (globalLevel === 'LOW') lowCount++;
      else unknownCount++;

      if (health.metrics?.outbreakCount > 0) activeHealthOutbreakCountries++;
      if (disaster.metrics?.eventCount > 0) activeDisasterCountries++;

      const stateCount = State.getStatesOfCountry(c.isoCode).length;

      return {
        isoCode: c.isoCode,
        name: c.name,
        slug: buildDestinationSlug(c.name, c.name),
        latitude: lat,
        longitude: lon,
        currency: c.currency || '',
        phonecode: c.phonecode || '',
        timezone: c.timezones?.[0]?.zoneName || 'UTC',
        stateCount,
        globalLevel,
        politicalLevel: political.rawLevelSignal,
        politicalLabel: political.metrics?.advisoryLabel || political.metrics?.reason || null,
        politicalSummary: political.metrics?.advisorySummary || null,
        politicalIndicators: political.metrics?.riskIndicators || [],
        politicalUrl: political.sourceUrl,
        politicalUpdatedAt: political.lastUpdated,
        healthLevel: health.rawLevelSignal,
        outbreakCount: health.metrics?.outbreakCount || 0,
        disasterLevel: disaster.rawLevelSignal,
        disasterEventCount: disaster.metrics?.eventCount || 0,
      };
    });

    const filtered = evaluatedCountries.filter((c) => {
      if (
        queryLower &&
        !c.name.toLowerCase().includes(queryLower) &&
        !c.isoCode.toLowerCase().includes(queryLower)
      ) {
        return false;
      }
      if (levelFilter && levelFilter !== 'ALL' && c.globalLevel !== levelFilter) {
        return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const rankDiff = (LEVEL_RANK[b.globalLevel] || 0) - (LEVEL_RANK[a.globalLevel] || 0);
      if (rankDiff !== 0) return rankDiff;
      return a.name.localeCompare(b.name);
    });

    return {
      summary: {
        totalCountries: allCountries.length,
        filteredCount: filtered.length,
        highCount,
        moderateCount,
        lowCount,
        unknownCount,
        activeHealthOutbreakCountries,
        activeDisasterCountries,
        updatedAt:
          stateDeptGlobal?.fetchedAt ||
          whoGlobal?.fetchedAt ||
          gdacsGlobal?.fetchedAt ||
          new Date().toISOString(),
      },
      countries: filtered,
    };
  }

  async function getCountryStates(isoCode) {
    const upperIso = String(isoCode || '').trim().toUpperCase();
    const country = Country.getCountryByCode(upperIso);
    if (!country) return null;

    const lat = Number(country.latitude) || 0;
    const lon = Number(country.longitude) || 0;
    const countryDest = {
      id: `country-${upperIso.toLowerCase()}`,
      slug: buildDestinationSlug(country.name, country.name),
      name: country.name,
      countryName: country.name,
      isoCode: upperIso,
      stateDeptTag: isoToStateDeptTag(upperIso),
      latitude: lat,
      longitude: lon,
      timezone: country.timezones?.[0]?.zoneName || 'UTC',
    };

    const [snapshot, safety] = await Promise.all([
      syncService.evaluateAndCacheDestination(countryDest),
      syncService.getSafetyDetails(countryDest),
    ]);

    const states = State.getStatesOfCountry(upperIso)
      .map((s) => {
        const sLat = Number(s.latitude) || lat;
        const sLon = Number(s.longitude) || lon;
        const cities = City.getCitiesOfState(upperIso, s.isoCode);
        return {
          stateCode: s.isoCode,
          name: s.name,
          countryCode: upperIso,
          countryName: country.name,
          latitude: sLat,
          longitude: sLon,
          cityCount: cities.length,
          slug: buildDestinationSlug(s.name, country.name),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const directCities = states.length === 0 ? City.getCitiesOfCountry(upperIso) : [];

    return {
      country: {
        ...countryDest,
        currency: country.currency || '',
        phonecode: country.phonecode || '',
      },
      snapshot,
      safety,
      states,
      directCityCount: directCities.length,
    };
  }

  function getStateCities(isoCode, stateCode, { q = '', page = 1, limit = 24 } = {}) {
    const upperIso = String(isoCode || '').trim().toUpperCase();
    const country = Country.getCountryByCode(upperIso);
    if (!country) return null;

    const upperState = String(stateCode || '').trim().toUpperCase();
    const isAll = upperState === 'ALL' || !upperState;
    const state = isAll ? null : State.getStateByCodeAndCountry(upperState, upperIso);
    if (!isAll && !state) return null;

    const rawCities = isAll
      ? City.getCitiesOfCountry(upperIso)
      : City.getCitiesOfState(upperIso, upperState);

    const queryLower = String(q || '').trim().toLowerCase();
    const filtered = rawCities.filter((c) => !queryLower || c.name.toLowerCase().includes(queryLower));
    filtered.sort((a, b) => a.name.localeCompare(b.name));

    const safeLimit = Math.min(Math.max(Number(limit) || 24, 1), 60);
    const totalCities = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCities / safeLimit));
    const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
    const offset = (safePage - 1) * safeLimit;

    const cities = filtered.slice(offset, offset + safeLimit).map((c) => ({
      name: c.name,
      countryCode: upperIso,
      countryName: country.name,
      stateCode: c.stateCode || upperState,
      admin1: state?.name || null,
      latitude: Number(c.latitude) || Number(state?.latitude) || Number(country.latitude) || 0,
      longitude: Number(c.longitude) || Number(state?.longitude) || Number(country.longitude) || 0,
      timezone: country.timezones?.[0]?.zoneName || 'UTC',
      slug: buildDestinationSlug(c.name, country.name, state?.name || ''),
    }));

    return {
      country: {
        isoCode: upperIso,
        name: country.name,
      },
      state: state
        ? {
            stateCode: state.isoCode,
            name: state.name,
            latitude: Number(state.latitude) || 0,
            longitude: Number(state.longitude) || 0,
          }
        : null,
      totalCities,
      page: safePage,
      limit: safeLimit,
      totalPages,
      cities,
    };
  }

  async function evaluateBatch(items) {
    const slice = items.slice(0, 12);
    const evaluated = await Promise.all(
      slice.map(async (item) => {
        const dest = {
          id: `batch-${item.slug}`,
          slug: item.slug,
          name: item.name,
          admin1: item.admin1 || null,
          countryName: item.countryName,
          isoCode: (item.isoCode || '').toUpperCase(),
          stateDeptTag: isoToStateDeptTag(item.isoCode),
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
          timezone: item.timezone || 'UTC',
        };
        const snap = await syncService.evaluateAndCacheDestination(dest);
        return {
          slug: item.slug,
          name: item.name,
          admin1: item.admin1 || null,
          countryName: item.countryName,
          isoCode: dest.isoCode,
          latitude: dest.latitude,
          longitude: dest.longitude,
          timezone: dest.timezone,
          overallScore: snap.overallScore,
          overallLevel: snap.overallLevel,
          weatherLevel: snap.weatherLevel,
          disasterLevel: snap.disasterLevel,
          healthLevel: snap.healthLevel,
          politicalLevel: snap.politicalLevel,
          weatherScore: snap.weatherScore,
          disasterScore: snap.disasterScore,
          healthScore: snap.healthScore,
          politicalScore: snap.politicalScore,
          dataCompleteness: snap.dataCompleteness,
          factors: snap.factors || [],
          alertCount: snap.alerts?.length || 0,
          currentTempC: snap.weatherMetrics?.currentTempC ?? null,
          currentWeatherLabel: snap.weatherMetrics?.currentWeatherLabel ?? null,
          maxWindKmh: snap.weatherMetrics?.maxWindKmh ?? null,
          maxPrecipMm: snap.weatherMetrics?.maxPrecipMm ?? null,
          recordedAt: snap.recordedAt,
        };
      })
    );
    return evaluated;
  }

  async function searchDestinations(query) {
    const trimmed = String(query || '').trim();
    if (trimmed.length < 2) return [];
    const lower = trimmed.toLowerCase();

    let dbMatches = await runDb(
      () =>
        db.destination.findMany({
          where: {
            OR: [
              { name: { contains: trimmed, mode: 'insensitive' } },
              { countryName: { contains: trimmed, mode: 'insensitive' } },
            ],
          },
          take: 5,
        }),
      null
    );
    if (!Array.isArray(dbMatches)) {
      dbMatches = Array.from(syncService.memoryCache.destinations.values()).filter(
        (d) => d.name.toLowerCase().includes(lower) || d.countryName.toLowerCase().includes(lower)
      );
    }

    const countryMatches = Country.getAllCountries()
      .filter((c) => c.name.toLowerCase().includes(lower) || c.isoCode.toLowerCase() === lower)
      .slice(0, 3)
      .map((c) => ({
        slug: buildDestinationSlug(c.name, c.name),
        name: c.name,
        countryName: c.name,
        isoCode: c.isoCode,
        stateDeptTag: isoToStateDeptTag(c.isoCode),
        latitude: Number(c.latitude) || 0,
        longitude: Number(c.longitude) || 0,
        timezone: c.timezones?.[0]?.zoneName || 'UTC',
        admin1: null,
        kind: 'COUNTRY',
        source: 'directory',
      }));

    const stateMatches = State.getAllStates()
      .filter((s) => s.name.toLowerCase().includes(lower))
      .slice(0, 4)
      .map((s) => {
        const parent = Country.getCountryByCode(s.countryCode);
        const countryName = parent?.name || s.countryCode;
        return {
          slug: buildDestinationSlug(s.name, countryName),
          name: s.name,
          countryName,
          isoCode: s.countryCode,
          stateDeptTag: isoToStateDeptTag(s.countryCode),
          latitude: Number(s.latitude) || Number(parent?.latitude) || 0,
          longitude: Number(s.longitude) || Number(parent?.longitude) || 0,
          timezone: parent?.timezones?.[0]?.zoneName || 'UTC',
          admin1: s.name,
          kind: 'STATE',
          source: 'directory',
        };
      });

    let geoMatches = [];
    try {
      geoMatches = await searchLocations(trimmed, { count: 15, fetchImpl });
    } catch {
      geoMatches = [];
    }

    const bySlug = new Map();
    for (const d of dbMatches) {
      bySlug.set(d.slug, {
        slug: d.slug,
        name: d.name,
        countryName: d.countryName,
        isoCode: d.isoCode,
        latitude: d.latitude,
        longitude: d.longitude,
        timezone: d.timezone,
        admin1: d.admin1 || null,
        kind: 'CITY',
        source: 'cached',
      });
    }

    for (const c of [...countryMatches, ...stateMatches]) {
      if (!bySlug.has(c.slug)) {
        syncService.memoryCache.destinations.set(c.slug, {
          id: `dir-${c.slug}`,
          ...c,
          isFeatured: false,
        });
        bySlug.set(c.slug, c);
      }
    }

    for (const g of geoMatches) {
      const slug = buildDestinationSlug(g.name, g.countryName, g.admin1 || '');
      if (!bySlug.has(slug)) {
        const entry = {
          slug,
          name: g.name,
          countryName: g.countryName,
          isoCode: g.isoCode,
          stateDeptTag: isoToStateDeptTag(g.isoCode),
          latitude: g.latitude,
          longitude: g.longitude,
          timezone: g.timezone,
          admin1: g.admin1,
          kind: classifyGeoFeature(g.featureCode),
          source: 'geocoding',
        };
        syncService.memoryCache.destinations.set(slug, {
          id: `geo-${slug}`,
          ...entry,
          isFeatured: false,
        });
        bySlug.set(slug, entry);
      }
    }

    return Array.from(bySlug.values()).slice(0, 15);
  }

  async function resolveDestinationBySlug(slug, hint = {}) {
    const existing = await runDb(() => db.destination.findUnique({ where: { slug } }), null);
    if (existing) {
      return { ...existing, admin1: hint.admin1 || existing.admin1 || null };
    }

    if (syncService.memoryCache.destinations.has(slug)) {
      const cached = syncService.memoryCache.destinations.get(slug);
      return { ...cached, admin1: hint.admin1 || cached.admin1 || null };
    }

    // Try resolving from query hints or geocoding the slug words
    if (hint.name && hint.lat !== undefined && hint.lon !== undefined) {
      const dest = {
        id: `geo-${slug}`,
        slug,
        name: hint.name,
        admin1: hint.admin1 || null,
        countryName: hint.country || hint.name,
        isoCode: (hint.iso || '').toUpperCase(),
        stateDeptTag: isoToStateDeptTag(hint.iso),
        latitude: Number(hint.lat),
        longitude: Number(hint.lon),
        timezone: hint.tz || 'UTC',
        isFeatured: false,
      };
      const saved = await runDb(
        () =>
          db.destination.upsert({
            where: { slug },
            update: {},
            create: {
              slug: dest.slug,
              name: dest.name,
              countryName: dest.countryName,
              isoCode: dest.isoCode || 'XX',
              stateDeptTag: dest.stateDeptTag,
              latitude: dest.latitude,
              longitude: dest.longitude,
              timezone: dest.timezone,
            },
          }),
        null
      );
      if (saved) return { ...saved, admin1: dest.admin1 };
      syncService.memoryCache.destinations.set(slug, dest);
      return dest;
    }

    // Fallback: geocode the readable slug text
    const searchTerm = slug.replace(/-/g, ' ');
    const candidates = await searchLocations(searchTerm, { count: 1, fetchImpl }).catch(() => []);
    if (candidates.length > 0) {
      const top = candidates[0];
      const resolved = {
        id: `geo-${slug}`,
        slug,
        name: top.name,
        admin1: top.admin1 || null,
        countryName: top.countryName,
        isoCode: top.isoCode || 'XX',
        stateDeptTag: isoToStateDeptTag(top.isoCode),
        latitude: top.latitude,
        longitude: top.longitude,
        timezone: top.timezone,
        isFeatured: false,
      };
      const saved = await runDb(
        () =>
          db.destination.upsert({
            where: { slug },
            update: {},
            create: {
              slug: resolved.slug,
              name: resolved.name,
              countryName: resolved.countryName,
              isoCode: resolved.isoCode,
              stateDeptTag: resolved.stateDeptTag,
              latitude: resolved.latitude,
              longitude: resolved.longitude,
              timezone: resolved.timezone,
            },
          }),
        null
      );
      if (saved) return { ...saved, admin1: resolved.admin1 };
      syncService.memoryCache.destinations.set(slug, resolved);
      return resolved;
    }

    return null;
  }

  async function getDestinationDetail(slug, { startDate, endDate, hint } = {}) {
    const destination = await resolveDestinationBySlug(slug, hint);
    if (!destination) return null;

    const [snapshot, safety] = await Promise.all([
      syncService.evaluateAndCacheDestination(destination, { startDate, endDate }),
      syncService.getSafetyDetails(destination),
    ]);

    return {
      destination: {
        id: destination.id,
        slug: destination.slug,
        name: destination.name,
        admin1: destination.admin1 || null,
        countryName: destination.countryName,
        isoCode: destination.isoCode,
        stateDeptTag: destination.stateDeptTag,
        latitude: destination.latitude,
        longitude: destination.longitude,
        timezone: destination.timezone,
      },
      snapshot,
      safety,
    };
  }

  async function getDestinationHistory(slug, days = 30) {
    const destination = await resolveDestinationBySlug(slug);
    if (!destination) return null;

    if (/^[a-f\d]{24}$/i.test(destination.id || '')) {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const rows = await runDb(
        () =>
          db.riskSnapshot.findMany({
            where: {
              destinationId: destination.id,
              recordedAt: { gte: since },
            },
            orderBy: { recordedAt: 'asc' },
            take: 60,
          }),
        []
      );
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((r) => ({
          recordedAt: r.recordedAt,
          overallScore: r.overallScore,
          overallLevel: r.overallLevel,
          weatherLevel: r.weatherLevel,
          disasterLevel: r.disasterLevel,
          healthLevel: r.healthLevel,
          politicalLevel: r.politicalLevel,
        }));
      }
    }

    const latest = await syncService.evaluateAndCacheDestination(destination);
    return [
      {
        recordedAt: latest.recordedAt,
        overallScore: latest.overallScore,
        overallLevel: latest.overallLevel,
        weatherLevel: latest.weatherLevel,
        disasterLevel: latest.disasterLevel,
        healthLevel: latest.healthLevel,
        politicalLevel: latest.politicalLevel,
      },
    ];
  }

  return {
    getFeaturedWithRisks,
    getWorldCountries,
    getCountryStates,
    getStateCities,
    evaluateBatch,
    searchDestinations,
    getDestinationDetail,
    getDestinationHistory,
  };
}
