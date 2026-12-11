import { searchLocations } from '../adapters/openMeteoAdapter.js';
import { isoToStateDeptTag } from '../config/countryCodeMap.js';
import { DEFAULT_DESTINATIONS } from './syncService.js';

export function buildDestinationSlug(name, countryName) {
  return `${name}-${countryName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function createDestinationService({ db, config, syncService, fetchImpl = fetch }) {
  const hasDb = () => Boolean(config?.DATABASE_URL);

  async function ensureFeaturedList() {
    if (hasDb()) {
      try {
        const rows = await db.destination.findMany({
          where: { isFeatured: true },
          orderBy: { name: 'asc' },
        });
        if (rows.length > 0) return rows;
      } catch {
        // Fallback to default destinations
      }
    }
    return DEFAULT_DESTINATIONS;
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

  async function searchDestinations(query) {
    const trimmed = String(query || '').trim();
    if (trimmed.length < 2) return [];

    let dbMatches = [];
    if (hasDb()) {
      try {
        dbMatches = await db.destination.findMany({
          where: {
            OR: [
              { name: { contains: trimmed, mode: 'insensitive' } },
              { countryName: { contains: trimmed, mode: 'insensitive' } },
            ],
          },
          take: 5,
        });
      } catch {
        dbMatches = [];
      }
    } else {
      const lower = trimmed.toLowerCase();
      dbMatches = Array.from(syncService.memoryCache.destinations.values()).filter(
        (d) =>
          d.name.toLowerCase().includes(lower) || d.countryName.toLowerCase().includes(lower)
      );
    }

    let geoMatches = [];
    try {
      geoMatches = await searchLocations(trimmed, { count: 8, fetchImpl });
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
        source: 'cached',
      });
    }

    for (const g of geoMatches) {
      const slug = buildDestinationSlug(g.name, g.countryName);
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

    return Array.from(bySlug.values()).slice(0, 8);
  }

  async function resolveDestinationBySlug(slug, hint = {}) {
    if (hasDb()) {
      try {
        const existing = await db.destination.findUnique({ where: { slug } });
        if (existing) return existing;
      } catch {
        // continue
      }
    }

    if (syncService.memoryCache.destinations.has(slug)) {
      return syncService.memoryCache.destinations.get(slug);
    }

    // Try resolving from query hints or geocoding the slug words
    if (hint.name && hint.lat && hint.lon) {
      const dest = {
        id: `geo-${slug}`,
        slug,
        name: hint.name,
        countryName: hint.country || hint.name,
        isoCode: (hint.iso || '').toUpperCase(),
        stateDeptTag: isoToStateDeptTag(hint.iso),
        latitude: Number(hint.lat),
        longitude: Number(hint.lon),
        timezone: 'UTC',
        isFeatured: false,
      };
      if (hasDb()) {
        try {
          return await db.destination.upsert({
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
          });
        } catch {
          // fallback to memory
        }
      }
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
        countryName: top.countryName,
        isoCode: top.isoCode || 'XX',
        stateDeptTag: isoToStateDeptTag(top.isoCode),
        latitude: top.latitude,
        longitude: top.longitude,
        timezone: top.timezone,
        isFeatured: false,
      };
      if (hasDb()) {
        try {
          return await db.destination.upsert({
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
          });
        } catch {
          // fallback
        }
      }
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

    if (hasDb() && destination.id && !destination.id.startsWith('dest-')) {
      try {
        const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        const rows = await db.riskSnapshot.findMany({
          where: {
            destinationId: destination.id,
            recordedAt: { gte: since },
          },
          orderBy: { recordedAt: 'asc' },
          take: 60,
        });
        if (rows.length > 0) {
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
      } catch {
        // fallback below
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
    searchDestinations,
    getDestinationDetail,
    getDestinationHistory,
  };
}
