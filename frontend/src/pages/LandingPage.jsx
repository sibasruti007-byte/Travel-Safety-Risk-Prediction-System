import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { apiFetch } from '../api/client.js';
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

function buildCellInfo(dest) {
  const factors = Array.isArray(dest.snapshot?.factors) ? dest.snapshot.factors : [];
  const byCat = Object.fromEntries(factors.map((f) => [f.category, f]));
  const overallScore = dest.snapshot?.overallScore ?? null;
  const completeness = dest.snapshot?.dataCompleteness ?? 0;

  return {
    weather: {
      title: 'Weather & Forecast',
      score: dest.snapshot?.weatherScore ?? byCat.WEATHER?.score ?? null,
      reason: byCat.WEATHER?.reason || 'Weather forecast data is not available yet.',
      sourceName: byCat.WEATHER?.sourceName || 'Open-Meteo Weather & Forecast',
    },
    disasters: {
      title: 'Natural Disasters',
      score: dest.snapshot?.disasterScore ?? byCat.DISASTER?.score ?? null,
      reason: byCat.DISASTER?.reason || 'Disaster and earthquake feed data is not available yet.',
      sourceName: byCat.DISASTER?.sourceName || 'GDACS & USGS Earthquakes',
    },
    health: {
      title: 'Health Outbreaks',
      score: dest.snapshot?.healthScore ?? byCat.HEALTH?.score ?? null,
      reason: byCat.HEALTH?.reason || 'Health outbreak feed data is not available yet.',
      sourceName: byCat.HEALTH?.sourceName || 'WHO Disease Outbreak News',
    },
    political: {
      title: 'Political & Safety',
      score: dest.snapshot?.politicalScore ?? byCat.POLITICAL?.score ?? null,
      reason: byCat.POLITICAL?.reason || 'Official government advisory data is not available yet.',
      sourceName: byCat.POLITICAL?.sourceName || 'US Department of State Travel Advisories',
    },
    overall: {
      title: 'Overall Risk',
      score: overallScore,
      reason:
        byCat.OVERALL_RULE?.reason ||
        (overallScore !== null
          ? `Weighted score (${completeness}% source coverage): Political 30%, Weather 25%, Disasters 25%, Health 20%.`
          : 'Live destination feeds are not available yet.'),
      sourceName: 'SafeWay Rule Engine',
    },
  };
}

function BoardStatusCell({
  level,
  info,
  align = 'left',
  dropUp = false,
  badgeClass = 'w-full justify-start',
}) {
  const alignClass = align === 'right' ? 'right-0' : 'left-0';
  const verticalClass = dropUp ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <div className="relative group/cell min-w-0">
      <div className="rounded-[4px] transition-all duration-150 group-hover/cell:-translate-y-[1px] motion-reduce:group-hover/cell:translate-y-0 group-hover/cell:ring-2 group-hover/cell:ring-[#14213D] dark:group-hover/cell:ring-white">
        <RiskBadge level={level} size="sm" className={badgeClass} />
      </div>

      <div
        role="tooltip"
        className={`hidden md:block pointer-events-none opacity-0 group-hover/cell:opacity-100 group-focus-within/cell:opacity-100 transition-opacity duration-150 absolute ${verticalClass} ${alignClass} z-40 w-72 sm:w-80 rounded-[4px] border-2 border-[#14213D] dark:border-slate-500 bg-white dark:bg-[#111827] p-3.5 text-left text-xs sm:text-sm text-[#14213D] dark:text-slate-100`}
      >
        <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-slate-200 dark:border-slate-700">
          <span className="font-extrabold uppercase tracking-wider text-xs">{info.title}</span>
          {info.score !== null && (
            <span className="px-2 py-0.5 rounded-[4px] bg-[#EDF2F5] dark:bg-slate-800 font-extrabold text-xs">
              {info.score}/100
            </span>
          )}
        </div>
        <p className="text-[#14213D] dark:text-slate-200 leading-snug">{info.reason}</p>
        <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
          Source: {info.sourceName}
        </p>
      </div>
    </div>
  );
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
            placeholder="Enter city or country (e.g. Tokyo, Lisbon)"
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
                  {item.name}, {item.countryName}
                </span>
                <span className="text-xs font-bold uppercase text-[#4A5568] dark:text-slate-400">
                  {item.isoCode || 'INTL'}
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
  const [boardRows, setBoardRows] = useState(() =>
    DEFAULT_BOARD_ROWS.map((d) => ({ ...d, info: buildCellInfo({ snapshot: null }) }))
  );
  const [boardStatus, setBoardStatus] = useState('loading');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  useEffect(() => {
    let active = true;
    apiFetch('/api/destinations/featured')
      .then((data) => {
        if (active && Array.isArray(data.destinations) && data.destinations.length > 0) {
          setBoardRows(
            data.destinations.map((dest) => ({
              slug: dest.slug,
              code: (dest.isoCode || dest.name.slice(0, 3)).toUpperCase(),
              name: dest.name,
              countryName: dest.countryName,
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
    const trimmed = heroQuery.trim();
    if (trimmed.length < 2) {
      setHeroSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch(`/api/destinations/search?q=${encodeURIComponent(trimmed)}`)
        .then((data) => setHeroSuggestions((data.results || []).slice(0, 5)))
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
              Check weather forecasts, natural disasters, health notices, and government travel advisories in one place
              before booking or boarding.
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
              Click any destination row on the departures board to open its full risk report and official sources.
            </p>
          </div>

          {/* Right column: Departure Board */}
          <div className="min-w-0">
            <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] overflow-visible">
              <div className="px-4 py-3 border-b-2 border-[#14213D] dark:border-slate-600 bg-[#EDF2F5] dark:bg-[#232f44] rounded-t-[2px] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block w-3 h-3 rounded-[2px] bg-[#FFC629] border border-[#14213D]"
                    aria-hidden="true"
                  />
                  <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] text-[#14213D] dark:text-white">
                    Destination Risk Departures
                  </h2>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#4A5568] dark:text-slate-300">
                  {boardStatus === 'loading'
                    ? 'Checking feeds...'
                    : lastSyncedAt
                      ? `Updated ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : 'Feed status'}
                </span>
              </div>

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
                      key={row.slug}
                      initial={{ opacity: 0, rotateX: -75 }}
                      animate={{ opacity: 1, rotateX: 0 }}
                      transition={{ duration: 0.38, delay: index * 0.09, ease: 'easeOut' }}
                      style={{ transformPerspective: 800, transformOrigin: 'top center' }}
                      className="relative hover:z-20 focus-within:z-20"
                    >
                      <Link
                        to={`/destinations/${row.slug}`}
                        className={`block px-4 py-3.5 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] transition-colors focus:outline-none focus:bg-[#EDF2F5] dark:focus:bg-[#232f44] ${
                          isLastRow ? 'rounded-b-[2px]' : ''
                        }`}
                      >
                        {/* Desktop layout */}
                        <div className="hidden md:grid md:grid-cols-[minmax(160px,1.25fr)_repeat(4,minmax(110px,1fr))_minmax(150px,1.1fr)] gap-3 items-center">
                          {/* Right column: Departure Board */}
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
                              {row.countryName}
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
                                  {row.countryName}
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
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] px-4 py-3 text-sm">
              <span className="font-semibold text-[#4A5568] dark:text-slate-300">
                Looking for another country, state, or city?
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
                <div className="md:col-span-4 text-sm">
                  <div className="font-bold text-[#14213D] dark:text-slate-100">{item.source}</div>
                  <div className="text-xs text-[#4A5568] dark:text-slate-400 font-mono">{item.sourceDomain}</div>
                </div>
                <div className="md:col-span-4 text-sm text-[#4A5568] dark:text-slate-300">{item.whatItChecks}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ADVISORY DISCLAIMER */}
      <section className="border-t border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="border-l-4 border-[#FFC629] bg-[#F7F9F8] dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-[4px] p-4 sm:p-5">
            <p className="text-sm text-[#14213D] dark:text-slate-200 leading-relaxed">
              <strong>Advisory Disclaimer:</strong> Information on SafeWay is advisory only and uses documented rules
              with public feeds and weather forecasts. Always verify entry requirements, local conditions, and emergency
              guidance with official government authorities before traveling.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
