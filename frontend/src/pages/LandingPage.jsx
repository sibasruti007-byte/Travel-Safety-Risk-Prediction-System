import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { BoardStatusCell, buildCellInfo } from '../components/BoardStatusCell.jsx';
import { RiskBadge } from '../components/RiskBadge.jsx';

const DEFAULT_BOARD_ROWS = [
  {
    slug: 'tokyo-japan',
    code: 'TYO',
    name: 'Tokyo',
    countryName: 'Japan',
    weather: 'UNKNOWN',
    disasters: 'UNKNOWN',
    health: 'UNKNOWN',
    political: 'UNKNOWN',
    overall: 'UNKNOWN',
    overallScore: null,
  },
  {
    slug: 'lisbon-portugal',
    code: 'LIS',
    name: 'Lisbon',
    countryName: 'Portugal',
    weather: 'UNKNOWN',
    disasters: 'UNKNOWN',
    health: 'UNKNOWN',
    political: 'UNKNOWN',
    overall: 'UNKNOWN',
    overallScore: null,
  },
  {
    slug: 'reykjavik-iceland',
    code: 'REK',
    name: 'Reykjavik',
    countryName: 'Iceland',
    weather: 'UNKNOWN',
    disasters: 'UNKNOWN',
    health: 'UNKNOWN',
    political: 'UNKNOWN',
    overall: 'UNKNOWN',
    overallScore: null,
  },
  {
    slug: 'london-united-kingdom',
    code: 'GB',
    name: 'London',
    countryName: 'United Kingdom',
    weather: 'UNKNOWN',
    disasters: 'UNKNOWN',
    health: 'UNKNOWN',
    political: 'UNKNOWN',
    overall: 'UNKNOWN',
    overallScore: null,
  },
  {
    slug: 'bangkok-thailand',
    code: 'TH',
    name: 'Bangkok',
    countryName: 'Thailand',
    weather: 'UNKNOWN',
    disasters: 'UNKNOWN',
    health: 'UNKNOWN',
    political: 'UNKNOWN',
    overall: 'UNKNOWN',
    overallScore: null,
  },
  {
    slug: 'new-york-united-states',
    code: 'US',
    name: 'New York',
    countryName: 'United States',
    weather: 'UNKNOWN',
    disasters: 'UNKNOWN',
    health: 'UNKNOWN',
    political: 'UNKNOWN',
    overall: 'UNKNOWN',
    overallScore: null,
  },
];

const EXAMPLE_TIMELINE_STOPS = [
  {
    stage: 'Before you book',
    timing: 'Planning',
    alertTitle: 'Country advisory & seasonal baseline',
    alertExample: 'Example: Government advisory Level 1 check plus recent earthquake and outbreak review.',
  },
  {
    stage: 'One week before',
    timing: 'T-7 days',
    alertTitle: 'Pre-departure reminder email',
    alertExample: 'Example: 7-day trip reminder with your upcoming destination weather outlook.',
  },
  {
    stage: 'One day before',
    timing: 'T-24 hours',
    alertTitle: 'Final departure briefing',
    alertExample: 'Example: 24-hour notice highlighting storm warnings, wind gusts, or new advisories.',
  },
  {
    stage: 'During the trip',
    timing: 'In-country',
    alertTitle: 'Live severity change alert',
    alertExample: 'Example: Immediate email and in-app alert if a category rises to Moderate or High.',
  },
];

const CATEGORY_SOURCES = [
  {
    category: 'Political & Safety',
    weight: '30%',
    source: 'US Department of State Travel Advisories',
    sourceDomain: 'cadataapi.state.gov',
    whatItChecks: 'Official advisory levels (1 to 4) and country safety conditions.',
  },
  {
    category: 'Weather & Forecast',
    weight: '25%',
    source: 'Open-Meteo Weather & Forecast',
    sourceDomain: 'api.open-meteo.com',
    whatItChecks: 'Severe storm codes, high wind gusts, heavy rainfall, and temperature extremes over travel dates.',
  },
  {
    category: 'Natural Disasters',
    weight: '25%',
    source: 'GDACS & USGS Earthquakes',
    sourceDomain: 'gdacs.org / earthquake.usgs.gov',
    whatItChecks: 'Active cyclones, floods, volcanic activity, wildfires, and nearby seismic events.',
  },
  {
    category: 'Health Outbreaks',
    weight: '20%',
    source: 'WHO Disease Outbreak News',
    sourceDomain: 'who.int',
    whatItChecks: 'Active disease outbreak notices and official public health risk assessments.',
  },
];

function buildDetailPath(row) {
  if (!row.latitude && !row.longitude) return `/destinations/${row.slug}`;
  const params = new URLSearchParams({
    name: row.name,
    country: row.countryName,
    iso: row.isoCode || row.code || '',
    lat: String(row.latitude),
    lon: String(row.longitude),
  });
  if (row.admin1) params.set('admin1', row.admin1);
  if (row.timezone) params.set('tz', row.timezone);
  return `/destinations/${row.slug}?${params.toString()}`;
}

function DestinationSearchForm({
  idPrefix,
  query,
  onChange,
  onSubmit,
  suggestions = [],
  onSelectSuggestion,
  buttonLabel = 'Check risks',
}) {
  return (
    <div className="relative w-full max-w-xl">
      <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2.5 w-full">
        <label htmlFor={`${idPrefix}-destination`} className="sr-only">
          Search destination city or country
        </label>
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#4A5568] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={`${idPrefix}-destination`}
            type="text"
            autoComplete="off"
            value={query}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Enter city, state, or country (e.g. Tokyo, Texas, India)"
            className="w-full h-12 pl-10 pr-4 rounded-[4px] border-2 border-[#14213D] dark:border-slate-500 bg-white dark:bg-[#1a2333] text-[#14213D] dark:text-white placeholder:text-slate-500 text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
          />
        </div>
        <button
          type="submit"
          className="h-12 px-6 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border-2 border-[#14213D] font-extrabold text-sm sm:text-base uppercase tracking-wide whitespace-nowrap transition-colors cursor-pointer"
        >
          {buttonLabel}
        </button>
      </form>

      {suggestions.length > 0 && onSelectSuggestion && (
        <ul
          role="listbox"
          aria-label="Destination suggestions"
          className="absolute z-30 left-0 right-0 mt-1 rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] divide-y divide-slate-200 dark:divide-slate-700"
        >
          {suggestions.map((item) => (
            <li key={`${item.slug}-${item.latitude}-${item.longitude}`}>
              <button
                type="button"
                onClick={() => onSelectSuggestion(item)}
                className="w-full px-4 py-2.5 text-left hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex items-center justify-between gap-2 text-sm"
              >
                <span className="font-bold text-[#14213D] dark:text-white">
                  {item.name}
                  {item.admin1 && item.admin1.toLowerCase() !== item.name.toLowerCase() ? `, ${item.admin1}` : ''}
                  {item.countryName && item.countryName.toLowerCase() !== item.name.toLowerCase()
                    ? `, ${item.countryName}`
                    : ''}
                </span>
                <span className="text-xs font-bold uppercase text-[#4A5568] dark:text-slate-400">
                  {item.kind || item.isoCode || 'INTL'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LandingPage() {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');
  const [heroSuggestions, setHeroSuggestions] = useState([]);

  const [featuredRows, setFeaturedRows] = useState(() =>
    DEFAULT_BOARD_ROWS.map((d) => ({ ...d, info: buildCellInfo({ snapshot: null }) }))
  );
  const [boardStatus, setBoardStatus] = useState('loading');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [boardScope, setBoardScope] = useState('featured');
  const [countriesList, setCountriesList] = useState([]);
  const [countriesLoaded, setCountriesLoaded] = useState(false);
  const [boardFilter, setBoardFilter] = useState('');
  const [boardPage, setBoardPage] = useState(1);

  const [selectedIso, setSelectedIso] = useState('US');
  const [countryStates, setCountryStates] = useState([]);
  const [selectedState, setSelectedState] = useState('');
  const [stateCities, setStateCities] = useState([]);
  const [citiesTotalPages, setCitiesTotalPages] = useState(1);
  const [citiesTotalCount, setCitiesTotalCount] = useState(0);

  const [liveBatchMap, setLiveBatchMap] = useState({});
  const [batchLoading, setBatchLoading] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('/api/destinations/featured')
      .then((data) => {
        if (active && Array.isArray(data.destinations) && data.destinations.length > 0) {
          setFeaturedRows(
            data.destinations.map((dest) => ({
              slug: dest.slug,
              code: (dest.isoCode || dest.name.slice(0, 3)).toUpperCase(),
              name: dest.name,
              countryName: dest.countryName,
              isoCode: dest.isoCode,
              latitude: dest.latitude,
              longitude: dest.longitude,
              weather: dest.snapshot?.weatherLevel || 'UNKNOWN',
              disasters: dest.snapshot?.disasterLevel || 'UNKNOWN',
              health: dest.snapshot?.healthLevel || 'UNKNOWN',
              political: dest.snapshot?.politicalLevel || 'UNKNOWN',
              overall: dest.snapshot?.overallLevel || 'UNKNOWN',
              overallScore: dest.snapshot?.overallScore ?? null,
              info: buildCellInfo(dest),
            }))
          );
          setLastSyncedAt(data.destinations[0]?.snapshot?.recordedAt || null);
          setBoardStatus('ready');
        } else if (active) {
          setBoardStatus('unavailable');
        }
      })
      .catch(() => {
        if (active) setBoardStatus('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (boardScope === 'featured' || countriesLoaded) return;
    let active = true;
    apiFetch('/api/destinations/countries')
      .then((res) => {
        if (active && Array.isArray(res.countries)) {
          setCountriesList([...res.countries].sort((a, b) => a.name.localeCompare(b.name)));
          setCountriesLoaded(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [boardScope, countriesLoaded]);

  useEffect(() => {
    if (boardScope !== 'region' || !selectedIso) return;
    let active = true;
    setSelectedState('');
    setStateCities([]);
    setBoardPage(1);
    apiFetch(`/api/destinations/countries/${encodeURIComponent(selectedIso)}/states`)
      .then((res) => {
        if (active) {
          setCountryStates(res.states || []);
        }
      })
      .catch(() => {
        if (active) setCountryStates([]);
      });
    return () => {
      active = false;
    };
  }, [boardScope, selectedIso]);

  useEffect(() => {
    if (boardScope !== 'region' || !selectedIso || !selectedState) {
      setStateCities([]);
      return;
    }
    let active = true;
    const endpoint =
      selectedState === 'ALL'
        ? `/api/destinations/countries/${encodeURIComponent(selectedIso)}/cities?q=${encodeURIComponent(boardFilter)}&page=${boardPage}&limit=8`
        : `/api/destinations/countries/${encodeURIComponent(selectedIso)}/states/${encodeURIComponent(selectedState)}/cities?q=${encodeURIComponent(boardFilter)}&page=${boardPage}&limit=8`;
    apiFetch(endpoint)
      .then((res) => {
        if (active) {
          setStateCities(res.cities || []);
          setCitiesTotalPages(res.totalPages || 1);
          setCitiesTotalCount(res.totalCities || 0);
        }
      })
      .catch(() => {
        if (active) setStateCities([]);
      });
    return () => {
      active = false;
    };
  }, [boardScope, selectedIso, selectedState, boardFilter, boardPage]);

  const evaluateVisibleBatch = useCallback(async (items) => {
    if (!Array.isArray(items) || items.length === 0) return;
    setBatchLoading(true);
    try {
      const payload = {
        items: items.slice(0, 8).map((item) => ({
          slug: item.slug,
          name: item.name,
          admin1: item.admin1 || null,
          countryName: item.countryName || item.name,
          isoCode: item.isoCode || item.countryCode || '',
          latitude: Number(item.latitude) || 0,
          longitude: Number(item.longitude) || 0,
          timezone: item.timezone || 'UTC',
        })),
      };
      const res = await apiFetch('/api/destinations/batch-evaluate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setLiveBatchMap((prev) => {
        const next = { ...prev };
        for (const r of res.results || []) {
          next[r.slug] = r;
        }
        return next;
      });
    } catch {
      // Leave baseline global values when batch fails
    } finally {
      setBatchLoading(false);
    }
  }, []);

  const visibleRawItems = useMemo(() => {
    if (boardScope === 'featured') return [];
    const q = boardFilter.trim().toLowerCase();
    if (boardScope === 'countries') {
      const filtered = countriesList.filter(
        (c) => !q || c.name.toLowerCase().includes(q) || c.isoCode.toLowerCase().includes(q)
      );
      return filtered.slice((boardPage - 1) * 8, boardPage * 8);
    }
    if (selectedState) {
      return stateCities;
    }
    const filteredStates = countryStates.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.stateCode.toLowerCase().includes(q)
    );
    return filteredStates.slice((boardPage - 1) * 8, boardPage * 8);
  }, [boardScope, countriesList, countryStates, selectedState, stateCities, boardFilter, boardPage]);

  useEffect(() => {
    if (boardScope === 'featured' || visibleRawItems.length === 0) return;
    const missing = visibleRawItems.filter((item) => !liveBatchMap[item.slug]);
    if (missing.length > 0) {
      evaluateVisibleBatch(missing);
    }
  }, [boardScope, visibleRawItems, liveBatchMap, evaluateVisibleBatch]);

  const boardRows = useMemo(() => {
    if (boardScope === 'featured') return featuredRows;

    return visibleRawItems.map((item) => {
      const live = liveBatchMap[item.slug];
      const baseCountryName = item.countryName || item.name;
      const code = (item.stateCode || item.isoCode || item.countryCode || item.name.slice(0, 3)).toUpperCase();
      const subtitleParts = [];
      if (item.admin1) subtitleParts.push(item.admin1);
      if (item.countryName && item.countryName !== item.name) subtitleParts.push(item.countryName);
      if (item.stateCount !== undefined) subtitleParts.push(`${item.stateCount} states`);
      if (item.cityCount !== undefined) subtitleParts.push(`${item.cityCount} cities`);
      if (item.currency) subtitleParts.push(item.currency);
      if (item.phonecode) subtitleParts.push(`+${item.phonecode}`);
      if (live?.currentTempC !== null && live?.currentTempC !== undefined) {
        subtitleParts.push(`${Math.round(live.currentTempC)}°C ${live.currentWeatherLabel || ''}`.trim());
      }

      const mergedForInfo = live
        ? { snapshot: live, politicalLabel: item.politicalLabel }
        : {
            snapshot: {
              politicalLevel: item.politicalLevel || 'UNKNOWN',
              healthLevel: item.healthLevel || 'UNKNOWN',
              disasterLevel: item.disasterLevel || 'UNKNOWN',
              overallLevel: item.globalLevel || 'UNKNOWN',
              overallScore: null,
              factors: [],
            },
            politicalLabel: item.politicalLabel,
          };

      return {
        slug: item.slug,
        code,
        name: item.name,
        admin1: item.admin1 || (boardScope === 'region' && !selectedState ? item.name : null),
        countryName: baseCountryName,
        isoCode: item.isoCode || item.countryCode || '',
        latitude: item.latitude,
        longitude: item.longitude,
        timezone: item.timezone || 'UTC',
        subtitle: subtitleParts.join(' · ') || `${Number(item.latitude).toFixed(2)}, ${Number(item.longitude).toFixed(2)}`,
        weather: live?.weatherLevel || 'UNKNOWN',
        disasters: live?.disasterLevel || item.disasterLevel || 'UNKNOWN',
        health: live?.healthLevel || item.healthLevel || 'UNKNOWN',
        political: live?.politicalLevel || item.politicalLevel || 'UNKNOWN',
        overall: live?.overallLevel || item.globalLevel || 'UNKNOWN',
        overallScore: live?.overallScore ?? null,
        info: buildCellInfo(mergedForInfo),
      };
    });
  }, [boardScope, featuredRows, visibleRawItems, liveBatchMap, selectedState]);

  const totalBoardPages = useMemo(() => {
    if (boardScope === 'featured') return 1;
    const q = boardFilter.trim().toLowerCase();
    if (boardScope === 'countries') {
      const count = countriesList.filter(
        (c) => !q || c.name.toLowerCase().includes(q) || c.isoCode.toLowerCase().includes(q)
      ).length;
      return Math.max(1, Math.ceil(count / 8));
    }
    if (selectedState) return citiesTotalPages;
    const count = countryStates.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.stateCode.toLowerCase().includes(q)
    ).length;
    return Math.max(1, Math.ceil(count / 8));
  }, [boardScope, boardFilter, countriesList, countryStates, selectedState, citiesTotalPages]);

  useEffect(() => {
    const trimmed = heroQuery.trim();
    if (trimmed.length < 2) {
      setHeroSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch(`/api/destinations/search?q=${encodeURIComponent(trimmed)}`)
        .then((data) => setHeroSuggestions((data.results || []).slice(0, 6)))
        .catch(() => setHeroSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [heroQuery]);

  const handleSearchSubmit = (value) => (e) => {
    e.preventDefault();
    setHeroSuggestions([]);
    const trimmed = value.trim();
    if (!trimmed) {
      navigate('/search');
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSelectSuggestion = (item) => {
    setHeroSuggestions([]);
    const params = new URLSearchParams({
      name: item.name,
      country: item.countryName,
      iso: item.isoCode || '',
      lat: String(item.latitude),
      lon: String(item.longitude),
    });
    if (item.admin1) params.set('admin1', item.admin1);
    if (item.timezone) params.set('tz', item.timezone);
    navigate(`/destinations/${item.slug}?${params.toString()}`);
  };

  return (
    <div className="bg-[#F7F9F8] dark:bg-[#111827] text-[#14213D] dark:text-slate-100">
      {/* HERO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 gap-8 items-start">
          {/* Top hero intro & search */}
          <div className="space-y-5 max-w-2xl">
            <div className="inline-flex items-center gap-2 border-l-4 border-[#FFC629] pl-3">
              <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#1D5FBF] dark:text-blue-400">
                Pre-Departure Risk Board
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.05] text-[#14213D] dark:text-white">
              Know the risks before you go
            </h1>

            <p className="text-base sm:text-lg text-[#4A5568] dark:text-slate-300 leading-relaxed max-w-lg">
              Check weather forecasts, natural disasters, health notices, and government travel advisories for any
              country, state, or city before booking or boarding.
            </p>

            <DestinationSearchForm
              idPrefix="hero"
              query={heroQuery}
              onChange={setHeroQuery}
              onSubmit={handleSearchSubmit(heroQuery)}
              suggestions={heroSuggestions}
              onSelectSuggestion={handleSelectSuggestion}
            />

            <p className="text-xs font-semibold text-[#4A5568] dark:text-slate-400">
              Switch between Featured Hubs, all 250 Countries, or drill down by Country, State, and City directly on
              the departures board below.
            </p>
          </div>

          {/* Right column: Departure Board */}
          <div className="min-w-0">
            <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] overflow-visible">
              <div className="px-4 py-3 border-b-2 border-[#14213D] dark:border-slate-600 bg-[#EDF2F5] dark:bg-[#232f44] rounded-t-[2px] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block w-3 h-3 rounded-[2px] bg-[#FFC629] border border-[#14213D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] text-[#14213D] dark:text-white">
                    Destination Risk Departures
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: 'featured', label: 'Featured Hubs (6)' },
                    { key: 'countries', label: 'All Countries (250)' },
                    { key: 'region', label: 'States & Cities' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setBoardScope(tab.key);
                        setBoardFilter('');
                        setBoardPage(1);
                      }}
                      className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                        boardScope === tab.key
                          ? 'bg-[#FFC629] text-[#14213D] border-[#14213D]'
                          : 'bg-white dark:bg-[#1a2333] text-[#14213D] dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold uppercase tracking-wider text-[#4A5568] dark:text-slate-300">
                    {batchLoading
                      ? 'Evaluating live feeds...'
                      : boardStatus === 'loading'
                        ? 'Checking feeds...'
                        : lastSyncedAt
                          ? `Updated ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'Feed status'}
                  </span>
                </div>
              </div>

              {boardScope !== 'featured' && (
                <div className="px-4 py-3 border-b border-slate-300 dark:border-slate-700 bg-[#F7F9F8] dark:bg-[#151e2e] flex flex-col md:flex-row gap-2.5 md:items-center">
                  {boardScope === 'region' && (
                    <>
                      <select
                        aria-label="Select country on board"
                        value={selectedIso}
                        onChange={(e) => {
                          setSelectedIso(e.target.value);
                          setBoardFilter('');
                          setBoardPage(1);
                        }}
                        className="h-9 px-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1a2333] text-xs font-bold"
                      >
                        {countriesList.map((c) => (
                          <option key={c.isoCode} value={c.isoCode}>
                            {c.name} ({c.isoCode}) — {c.stateCount} states
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Select state or region on board"
                        value={selectedState}
                        onChange={(e) => {
                          setSelectedState(e.target.value);
                          setBoardFilter('');
                          setBoardPage(1);
                        }}
                        className="h-9 px-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1a2333] text-xs font-bold"
                      >
                        <option value="">All States / Regions ({countryStates.length})</option>
                        <option value="ALL">All Cities in Country</option>
                        {countryStates.map((s) => (
                          <option key={s.stateCode} value={s.stateCode}>
                            {s.name} ({s.cityCount} cities)
                          </option>
                        ))}
                      </select>
                    </>
                  )}

                  <input
                    type="text"
                    value={boardFilter}
                    onChange={(e) => {
                      setBoardFilter(e.target.value);
                      setBoardPage(1);
                    }}
                    placeholder={
                      boardScope === 'countries'
                        ? 'Filter 250 countries (e.g. India, IN, Brazil)...'
                        : selectedState
                          ? `Filter ${citiesTotalCount} cities...`
                          : 'Filter states/regions...'
                    }
                    className="h-9 flex-1 px-3 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1a2333] text-xs font-semibold"
                  />
                </div>
              )}

              {/* Desktop table header */}
              <div
                className="hidden md:grid md:grid-cols-[minmax(160px,1.25fr)_repeat(4,minmax(110px,1fr))_minmax(150px,1.1fr)] gap-3 px-4 py-2.5 border-b border-slate-300 dark:border-slate-700 text-[11px] font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-300 bg-[#F7F9F8] dark:bg-[#151e2e]"
                aria-hidden="true"
              >
                <div>Destination</div>
                <div>Weather</div>
                <div>Disasters</div>
                <div>Health</div>
                <div>Political</div>
                <div className="text-right">Overall</div>
              </div>

              {/* Flip-board rows (ONLY animation on the landing page) */}
              <div className="divide-y divide-slate-300 dark:divide-slate-700">
                {boardRows.map((row, index) => {
                  const isLastRow = index === boardRows.length - 1;
                  return (
                    <motion.div
                      key={`${boardScope}-${row.slug}-${index}`}
                      initial={{ opacity: 0, rotateX: -75 }}
                      animate={{ opacity: 1, rotateX: 0 }}
                      transition={{ duration: 0.38, delay: index * 0.06, ease: 'easeOut' }}
                      style={{ transformPerspective: 800, transformOrigin: 'top center' }}
                      className="relative hover:z-20 focus-within:z-20"
                    >
                      <Link
                        to={buildDetailPath(row)}
                        className={`block px-4 py-3.5 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] transition-colors focus:outline-none focus:bg-[#EDF2F5] dark:focus:bg-[#232f44] ${
                          isLastRow ? 'rounded-b-[2px]' : ''
                        }`}
                      >
                        {/* Desktop layout */}
                        <div className="hidden md:grid md:grid-cols-[minmax(160px,1.25fr)_repeat(4,minmax(110px,1fr))_minmax(150px,1.1fr)] gap-3 items-center">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#14213D] text-[#FFC629] text-[11px] font-extrabold tracking-wider shrink-0">
                                {row.code}
                              </span>
                              <span className="font-bold text-sm text-[#14213D] dark:text-white truncate">
                                {row.name}
                              </span>
                            </div>
                            <div className="text-xs text-[#4A5568] dark:text-slate-400 mt-0.5 truncate">
                              {row.subtitle || row.countryName}
                            </div>
                          </div>

                          <BoardStatusCell level={row.weather} info={row.info.weather} dropUp={isLastRow} />
                          <BoardStatusCell level={row.disasters} info={row.info.disasters} dropUp={isLastRow} />
                          <BoardStatusCell level={row.health} info={row.info.health} dropUp={isLastRow} />
                          <BoardStatusCell level={row.political} info={row.info.political} dropUp={isLastRow} />
                          <div className="flex items-center justify-end gap-2">
                            <div className="flex-1 min-w-[92px]">
                              <BoardStatusCell
                                level={row.overall}
                                info={row.info.overall}
                                align="right"
                                dropUp={isLastRow}
                                badgeClass="w-full justify-center"
                              />
                            </div>
                            {row.overallScore !== null && (
                              <span className="text-xs font-extrabold text-[#4A5568] dark:text-slate-300 tabular-nums shrink-0">
                                {row.overallScore}/100
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mobile stacked block layout (<768px / 375px) */}
                        <div className="md:hidden space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="px-1.5 py-0.5 rounded-[4px] bg-[#14213D] text-[#FFC629] text-xs font-extrabold tracking-wider shrink-0">
                                {row.code}
                              </span>
                              <div className="min-w-0">
                                <div className="font-bold text-base text-[#14213D] dark:text-white truncate">
                                  {row.name}
                                </div>
                                <div className="text-xs text-[#4A5568] dark:text-slate-400 truncate">
                                  {row.subtitle || row.countryName}
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-0.5">
                              <RiskBadge level={row.overall} size="sm" />
                              {row.overallScore !== null && (
                                <span className="text-[11px] font-bold text-[#4A5568] dark:text-slate-300">
                                  {row.overallScore}/100
                                </span>
                              )}
                            </div>
                          </div>

                          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                            <div className="space-y-1">
                              <dt className="font-bold uppercase tracking-wider text-[10px] text-[#4A5568] dark:text-slate-400">
                                Weather
                              </dt>
                              <dd>
                                <RiskBadge level={row.weather} size="sm" className="w-full justify-start" />
                              </dd>
                            </div>
                            <div className="space-y-1">
                              <dt className="font-bold uppercase tracking-wider text-[10px] text-[#4A5568] dark:text-slate-400">
                                Disasters
                              </dt>
                              <dd>
                                <RiskBadge level={row.disasters} size="sm" className="w-full justify-start" />
                              </dd>
                            </div>
                            <div className="space-y-1">
                              <dt className="font-bold uppercase tracking-wider text-[10px] text-[#4A5568] dark:text-slate-400">
                                Health
                              </dt>
                              <dd>
                                <RiskBadge level={row.health} size="sm" className="w-full justify-start" />
                              </dd>
                            </div>
                            <div className="space-y-1">
                              <dt className="font-bold uppercase tracking-wider text-[10px] text-[#4A5568] dark:text-slate-400">
                                Political
                              </dt>
                              <dd>
                                <RiskBadge level={row.political} size="sm" className="w-full justify-start" />
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              {boardScope !== 'featured' && (
                <div className="px-4 py-2.5 border-t border-slate-300 dark:border-slate-700 bg-[#F7F9F8] dark:bg-[#151e2e] flex items-center justify-between text-xs font-bold">
                  <span>
                    Page {boardPage} of {totalBoardPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={boardPage <= 1}
                      onClick={() => setBoardPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={boardPage >= totalBoardPages}
                      onClick={() => setBoardPage((p) => Math.min(totalBoardPages, p + 1))}
                      className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] px-4 py-3 text-sm">
              <span className="font-semibold text-[#4A5568] dark:text-slate-300">
                Open the full Global Risk Explorer with live stats for all 250 countries, states, and cities.
              </span>
              <Link
                to="/explore"
                className="px-4 py-2 rounded-[4px] bg-[#1D5FBF] hover:bg-[#174d9c] text-white font-bold text-xs uppercase tracking-wider"
              >
                Explore all 250 countries, states &amp; cities
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SAMPLE TRIP ROUTE LINE */}
      <section
        id="trip-timeline"
        className="border-t border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] py-12 sm:py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-[4px] bg-[#1D5FBF] text-white text-xs font-extrabold uppercase tracking-wider">
                Example
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A5568] dark:text-slate-300">
                Sample trip alert route
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14213D] dark:text-white">
              How alerts follow your trip timeline
            </h2>
            <p className="text-sm sm:text-base text-[#4A5568] dark:text-slate-300">
              Example route showing when automated checks and traveler alerts arrive from booking through return.
            </p>
          </div>

          <div className="relative">
            <ol className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8 relative">
              {EXAMPLE_TIMELINE_STOPS.map((stop, idx) => {
                const hasNext = idx < EXAMPLE_TIMELINE_STOPS.length - 1;
                return (
                  <li
                    key={stop.stage}
                    className={`relative pl-6 lg:pl-0 lg:pt-10 border-l-2 lg:border-l-0 ${
                      hasNext ? 'border-[#1D5FBF]' : 'border-transparent'
                    }`}
                  >
                    {hasNext && (
                      <span
                        className="hidden lg:block absolute top-[16px] left-4 -right-8 h-1 bg-[#1D5FBF]"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className="absolute -left-[9px] top-0 lg:left-0 lg:top-[10px] w-4 h-4 rounded-[2px] bg-[#FFC629] border-2 border-[#1D5FBF] z-10"
                      aria-hidden="true"
                    />
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
                        <span>Stop {idx + 1}</span>
                        <span>·</span>
                        <span>{stop.timing}</span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#14213D] dark:text-white">{stop.stage}</h3>
                      <p className="text-sm font-bold text-[#14213D] dark:text-slate-200">{stop.alertTitle}</p>
                      <p className="text-sm text-[#4A5568] dark:text-slate-300 leading-relaxed">{stop.alertExample}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* FOUR RISK CATEGORIES COMPARISON LIST */}
      <section id="risk-sources" className="border-t border-slate-300 dark:border-slate-700 py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14213D] dark:text-white">
              Four risk categories and their sources
            </h2>
            <p className="text-sm sm:text-base text-[#4A5568] dark:text-slate-300">
              Each destination score combines four transparent rule-based categories backed by public feeds. Missing
              feeds are shown as unavailable and never lowered to Low.
            </p>
          </div>

          <div className="border-t-2 border-b-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] divide-y divide-slate-300 dark:divide-slate-700">
            <div
              className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-3 text-xs font-extrabold uppercase tracking-wider bg-[#EDF2F5] dark:bg-[#232f44] text-[#14213D] dark:text-slate-200"
              aria-hidden="true"
            >
              <div className="col-span-3">Category</div>
              <div className="col-span-1">Weight</div>
              <div className="col-span-4">Official Data Source</div>
              <div className="col-span-4">What Is Checked</div>
            </div>

            {CATEGORY_SOURCES.map((item) => (
              <div
                key={item.category}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 px-4 py-4 items-start hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] transition-colors"
              >
                <div className="md:col-span-3 font-extrabold text-base text-[#14213D] dark:text-white">
                  {item.category}
                </div>
                <div className="md:col-span-1 text-sm font-extrabold text-[#1D5FBF] dark:text-blue-400">
                  {item.weight}
                </div>
                <div className="md:col-span-4 space-y-0.5">
                  <div className="text-sm font-bold text-[#14213D] dark:text-white">{item.source}</div>
                  <div className="text-xs font-semibold text-[#4A5568] dark:text-slate-400">{item.sourceDomain}</div>
                </div>
                <div className="md:col-span-4 text-sm text-[#4A5568] dark:text-slate-300 leading-relaxed">
                  {item.whatItChecks}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ADVISORY DISCLAIMER */}
      <section className="border-t border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="border-l-4 border-[#FFC629] bg-[#F7F9F8] dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-[4px] p-4 sm:p-5">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#14213D] dark:text-white">
              Advisory Disclaimer
            </h2>
            <p className="mt-1 text-sm text-[#4A5568] dark:text-slate-300 leading-relaxed">
              Risk scores and alerts on SafeWay are informational and rule-based over public data feeds. Always confirm
              official travel advisories, entry rules, and emergency instructions with local authorities and your embassy
              before departure.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
