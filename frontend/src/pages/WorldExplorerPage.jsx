import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, Globe2, MapPin, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { BoardStatusCell, buildCellInfo } from '../components/BoardStatusCell.jsx';
import { RiskBadge } from '../components/RiskBadge.jsx';

function buildDetailUrl(item) {
  const params = new URLSearchParams({
    name: item.name,
    country: item.countryName || item.name,
    iso: item.isoCode || item.countryCode || '',
    lat: String(item.latitude),
    lon: String(item.longitude),
  });
  if (item.admin1) params.set('admin1', item.admin1);
  if (item.timezone) params.set('tz', item.timezone);
  return `/destinations/${item.slug}?${params.toString()}`;
}

function buildRowCells(item, live) {
  const weather = live?.weatherLevel || 'UNKNOWN';
  const disasters = live?.disasterLevel || item.disasterLevel || 'UNKNOWN';
  const health = live?.healthLevel || item.healthLevel || 'UNKNOWN';
  const political = live?.politicalLevel || item.politicalLevel || 'UNKNOWN';
  const overall = live?.overallLevel || item.globalLevel || 'UNKNOWN';
  const overallScore = live?.overallScore ?? null;
  const info = live
    ? buildCellInfo({ snapshot: live, politicalLabel: item.politicalLabel })
    : buildCellInfo({
        snapshot: {
          weatherLevel: 'UNKNOWN',
          disasterLevel: disasters,
          healthLevel: health,
          politicalLevel: political,
          overallLevel: overall,
          overallScore: null,
          factors: [],
        },
        politicalLabel: item.politicalLabel,
      });
  return { weather, disasters, health, political, overall, overallScore, info };
}

export function WorldExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedCountryIso = (searchParams.get('country') || '').toUpperCase();
  const selectedStateCode = (searchParams.get('state') || '').toUpperCase();

  const [worldData, setWorldData] = useState(null);
  const [worldLoading, setWorldLoading] = useState(false);
  const [worldError, setWorldError] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [countryPage, setCountryPage] = useState(1);

  const [countryDetail, setCountryDetail] = useState(null);
  const [statesLoading, setStatesLoading] = useState(false);
  const [stateFilter, setStateFilter] = useState('');
  const [statePage, setStatePage] = useState(1);

  const [citiesData, setCitiesData] = useState(null);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [cityFilter, setCityFilter] = useState('');
  const [cityPage, setCityPage] = useState(1);

  const [liveMap, setLiveMap] = useState({});
  const [batchLoading, setBatchLoading] = useState(false);

  useEffect(() => {
    if (selectedCountryIso) return;
    let active = true;
    setWorldLoading(true);
    setWorldError('');
    apiFetch('/api/destinations/countries')
      .then((res) => {
        if (active) setWorldData(res);
      })
      .catch((err) => {
        if (active) setWorldError(err.message || 'Unable to load world directory');
      })
      .finally(() => {
        if (active) setWorldLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCountryIso]);

  useEffect(() => {
    if (!selectedCountryIso || selectedStateCode) return;
    let active = true;
    setStatesLoading(true);
    setWorldError('');
    setStatePage(1);
    setStateFilter('');
    apiFetch(`/api/destinations/countries/${encodeURIComponent(selectedCountryIso)}/states`)
      .then((res) => {
        if (active) setCountryDetail(res);
      })
      .catch((err) => {
        if (active) setWorldError(err.message || 'Unable to load country states');
      })
      .finally(() => {
        if (active) setStatesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCountryIso, selectedStateCode]);

  useEffect(() => {
    if (!selectedCountryIso || !selectedStateCode) return;
    let active = true;
    setCitiesLoading(true);
    setWorldError('');
    const endpoint =
      selectedStateCode === 'ALL'
        ? `/api/destinations/countries/${encodeURIComponent(selectedCountryIso)}/cities?q=${encodeURIComponent(cityFilter)}&page=${cityPage}&limit=10`
        : `/api/destinations/countries/${encodeURIComponent(selectedCountryIso)}/states/${encodeURIComponent(selectedStateCode)}/cities?q=${encodeURIComponent(cityFilter)}&page=${cityPage}&limit=10`;

    apiFetch(endpoint)
      .then((res) => {
        if (active) setCitiesData(res);
      })
      .catch((err) => {
        if (active) setWorldError(err.message || 'Unable to load cities');
      })
      .finally(() => {
        if (active) setCitiesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCountryIso, selectedStateCode, cityFilter, cityPage]);

  const runBatchEvaluation = useCallback(async (items) => {
    if (!Array.isArray(items) || items.length === 0) return;
    setBatchLoading(true);
    try {
      const payload = {
        items: items.slice(0, 10).map((item) => ({
          slug: item.slug,
          name: item.name,
          admin1: item.admin1 || null,
          countryName: item.countryName || item.name,
          isoCode: item.countryCode || item.isoCode || '',
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
          timezone: item.timezone || 'UTC',
        })),
      };
      const res = await apiFetch('/api/destinations/batch-evaluate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setLiveMap((prev) => {
        const next = { ...prev };
        for (const r of res.results || []) {
          next[r.slug] = r;
        }
        return next;
      });
    } catch {
      // Partial batch errors leave unaffected rows intact
    } finally {
      setBatchLoading(false);
    }
  }, []);

  const filteredCountries = useMemo(() => {
    const list = worldData?.countries || [];
    const q = countryFilter.trim().toLowerCase();
    return list.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.isoCode.toLowerCase().includes(q)) {
        return false;
      }
      if (levelFilter !== 'ALL' && c.globalLevel !== levelFilter) {
        return false;
      }
      return true;
    });
  }, [worldData, countryFilter, levelFilter]);

  const countryTotalPages = Math.max(1, Math.ceil(filteredCountries.length / 10));
  const pagedCountries = filteredCountries.slice((countryPage - 1) * 10, countryPage * 10);

  const filteredStates = useMemo(() => {
    const list = countryDetail?.states || [];
    const q = stateFilter.trim().toLowerCase();
    return list.filter((s) => !q || s.name.toLowerCase().includes(q) || s.stateCode.toLowerCase().includes(q));
  }, [countryDetail, stateFilter]);

  const stateTotalPages = Math.max(1, Math.ceil(filteredStates.length / 10));
  const pagedStates = filteredStates.slice((statePage - 1) * 10, statePage * 10);

  useEffect(() => {
    if (selectedCountryIso || pagedCountries.length === 0) return;
    const missing = pagedCountries.filter((c) => !liveMap[c.slug]);
    if (missing.length > 0) {
      runBatchEvaluation(missing);
    }
  }, [selectedCountryIso, pagedCountries, liveMap, runBatchEvaluation]);

  useEffect(() => {
    if (!selectedCountryIso || selectedStateCode || pagedStates.length === 0) return;
    const missing = pagedStates.filter((s) => !liveMap[s.slug]);
    if (missing.length > 0) {
      runBatchEvaluation(missing);
    }
  }, [selectedCountryIso, selectedStateCode, pagedStates, liveMap, runBatchEvaluation]);

  useEffect(() => {
    if (!selectedCountryIso || !selectedStateCode || !citiesData?.cities?.length) return;
    const missing = citiesData.cities.filter((c) => !liveMap[c.slug]);
    if (missing.length > 0) {
      runBatchEvaluation(missing);
    }
  }, [selectedCountryIso, selectedStateCode, citiesData, liveMap, runBatchEvaluation]);

  const openCountry = (iso) => {
    setSearchParams({ country: iso });
  };

  const openStateCities = (iso, stateCode) => {
    setCityFilter('');
    setCityPage(1);
    setSearchParams({ country: iso, state: stateCode });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
          <button type="button" onClick={() => setSearchParams({})} className="hover:underline">
            World (All Countries)
          </button>
          {selectedCountryIso && (
            <>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <button
                type="button"
                onClick={() => openCountry(selectedCountryIso)}
                className="hover:underline"
              >
                {countryDetail?.country?.name || citiesData?.country?.name || selectedCountryIso}
              </button>
            </>
          )}
          {selectedStateCode && (
            <>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{citiesData?.state?.name || 'All Cities'}</span>
            </>
          )}
        </div>

        <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">
          {!selectedCountryIso
            ? 'Global Risk Directory: Every Country, State & City'
            : !selectedStateCode
              ? `${countryDetail?.country?.name || selectedCountryIso} — States & Regions`
              : `${citiesData?.state?.name || citiesData?.country?.name || ''} — Cities & Towns`}
        </h1>
        <p className="text-sm text-[#4A5568] dark:text-slate-300">
          Live Weather, Disasters, Health, Political, and Overall risk data with hover factor explanations across all
          250 countries, states/regions, and cities.
        </p>
      </div>

      {worldError && (
        <div role="alert" className="p-3 rounded-[4px] border border-rose-400 bg-rose-50 dark:bg-rose-950/60 text-sm">
          {worldError}
        </div>
      )}

      {/* VIEW 1: ALL COUNTRIES */}
      {!selectedCountryIso && (
        <div className="space-y-5">
          {worldData?.summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
                  Countries Covered
                </div>
                <div className="text-2xl font-extrabold">{worldData.summary.totalCountries}</div>
              </div>
              <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
                  High Advisory / Alert
                </div>
                <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400">
                  {worldData.summary.highCount}
                </div>
              </div>
              <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
                  WHO Outbreak Notices
                </div>
                <div className="text-2xl font-extrabold">{worldData.summary.activeHealthOutbreakCountries}</div>
              </div>
              <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
                  GDACS Disaster Alerts
                </div>
                <div className="text-2xl font-extrabold">{worldData.summary.activeDisasterCountries}</div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#4A5568] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value);
                  setCountryPage(1);
                }}
                placeholder="Filter by country name or ISO code (e.g. India, IN, Japan, Brazil)..."
                aria-label="Filter countries"
                className="w-full h-11 pl-9 pr-4 rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] text-sm font-medium"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'HIGH', 'MODERATE', 'LOW', 'UNKNOWN'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setLevelFilter(lvl);
                    setCountryPage(1);
                  }}
                  className={`px-3 py-2 rounded-[4px] border text-xs font-extrabold uppercase ${
                    levelFilter === lvl
                      ? 'bg-[#FFC629] text-[#14213D] border-[#14213D]'
                      : 'bg-white dark:bg-[#1a2333] border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {lvl}
                </button>
              ))}
              <button
                type="button"
                disabled={batchLoading || pagedCountries.length === 0}
                onClick={() => runBatchEvaluation(pagedCountries)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] border border-[#14213D] text-xs font-extrabold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${batchLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Live Refresh
              </button>
            </div>
          </div>

          {worldLoading ? (
            <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-6 text-sm font-semibold">
              Loading live global feeds across 250 countries and territories...
            </div>
          ) : (
            <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] divide-y divide-slate-200 dark:divide-slate-700 overflow-visible">
              <div
                className="hidden lg:grid lg:grid-cols-[minmax(190px,1.5fr)_repeat(4,minmax(100px,1fr))_minmax(130px,1fr)_minmax(195px,1.2fr)] gap-3 px-4 py-2.5 bg-[#EDF2F5] dark:bg-[#232f44] text-[11px] font-extrabold uppercase tracking-wider"
                aria-hidden="true"
              >
                <div>Country / Info</div>
                <div>Weather</div>
                <div>Disasters</div>
                <div>Health</div>
                <div>Political</div>
                <div className="text-right">Overall</div>
                <div className="text-right">Actions</div>
              </div>

              {pagedCountries.map((c, index) => {
                const live = liveMap[c.slug];
                const cells = buildRowCells(c, live);
                const isLastRow = index === pagedCountries.length - 1;
                return (
                  <div
                    key={c.isoCode}
                    className="relative p-4 hover:bg-[#F7F9F8] dark:hover:bg-[#232f44] hover:z-20 focus-within:z-20 transition-colors"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(190px,1.5fr)_repeat(4,minmax(100px,1fr))_minmax(130px,1fr)_minmax(195px,1.2fr)] gap-3 items-center">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-[#14213D] text-[#FFC629] text-[11px] font-extrabold shrink-0">
                            {c.isoCode}
                          </span>
                          <span className="font-extrabold text-sm text-[#14213D] dark:text-white truncate">
                            {c.name}
                          </span>
                        </div>
                        <div className="text-xs text-[#4A5568] dark:text-slate-400 mt-0.5 truncate">
                          {c.stateCount} states · {c.currency || '—'} · +{c.phonecode || '—'}
                          {live?.currentTempC !== null && live?.currentTempC !== undefined
                            ? ` · ${Math.round(live.currentTempC)}°C ${live.currentWeatherLabel || ''}`
                            : ''}
                        </div>
                        {c.politicalLabel && (
                          <div className="text-[11px] font-semibold text-[#1D5FBF] dark:text-blue-400 mt-0.5 truncate">
                            {c.politicalLabel}
                            {Array.isArray(c.politicalIndicators) && c.politicalIndicators.length > 0
                              ? ` · ${c.politicalIndicators.join(', ')}`
                              : ''}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="lg:hidden text-[10px] font-bold uppercase text-[#4A5568] mb-1">Weather</div>
                        <BoardStatusCell level={cells.weather} info={cells.info.weather} dropUp={isLastRow} />
                      </div>
                      <div>
                        <div className="lg:hidden text-[10px] font-bold uppercase text-[#4A5568] mb-1">Disasters</div>
                        <BoardStatusCell level={cells.disasters} info={cells.info.disasters} dropUp={isLastRow} />
                      </div>
                      <div>
                        <div className="lg:hidden text-[10px] font-bold uppercase text-[#4A5568] mb-1">Health</div>
                        <BoardStatusCell level={cells.health} info={cells.info.health} dropUp={isLastRow} />
                      </div>
                      <div>
                        <div className="lg:hidden text-[10px] font-bold uppercase text-[#4A5568] mb-1">Political</div>
                        <BoardStatusCell level={cells.political} info={cells.info.political} dropUp={isLastRow} />
                      </div>
                      <div className="flex items-center lg:justify-end gap-2">
                        <div className="flex-1 min-w-[88px]">
                          <BoardStatusCell
                            level={cells.overall}
                            info={cells.info.overall}
                            align="right"
                            dropUp={isLastRow}
                            badgeClass="w-full justify-center"
                          />
                        </div>
                        {cells.overallScore !== null && (
                          <span className="text-xs font-extrabold tabular-nums shrink-0">{cells.overallScore}/100</span>
                        )}
                      </div>

                      <div className="flex flex-wrap lg:justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openCountry(c.isoCode)}
                          className="px-2.5 py-1.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] text-xs font-extrabold"
                        >
                          States &amp; Cities ({c.stateCount})
                        </button>
                        <Link
                          to={buildDetailUrl(c)}
                          className="px-2.5 py-1.5 rounded-[4px] border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-slate-800 text-xs font-bold"
                        >
                          Report
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="px-4 py-3 bg-[#F7F9F8] dark:bg-[#151e2e] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span>
                  Showing {pagedCountries.length} of {filteredCountries.length} countries (Page {countryPage} of{' '}
                  {countryTotalPages})
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={countryPage <= 1}
                    onClick={() => setCountryPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={countryPage >= countryTotalPages}
                    onClick={() => setCountryPage((p) => Math.min(countryTotalPages, p + 1))}
                    className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: STATES / REGIONS OF SELECTED COUNTRY */}
      {selectedCountryIso && !selectedStateCode && (
        <div className="space-y-5">
          {statesLoading ? (
            <div className="rounded-[4px] border-2 border-[#14213D] bg-white dark:bg-[#1a2333] p-6 text-sm font-semibold">
              Loading country risk overview and state directory...
            </div>
          ) : countryDetail ? (
            <>
              <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
                      {countryDetail.country.isoCode} · +{countryDetail.country.phonecode || '—'} ·{' '}
                      {countryDetail.country.currency || '—'} · {countryDetail.country.timezone}
                    </div>
                    <h2 className="text-xl font-extrabold">{countryDetail.country.name}</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge level={countryDetail.snapshot.weatherLevel} size="sm" />
                    <RiskBadge level={countryDetail.snapshot.disasterLevel} size="sm" />
                    <RiskBadge level={countryDetail.snapshot.healthLevel} size="sm" />
                    <RiskBadge level={countryDetail.snapshot.politicalLevel} size="sm" />
                    <RiskBadge level={countryDetail.snapshot.overallLevel} size="sm" />
                    <Link
                      to={buildDetailUrl(countryDetail.country)}
                      className="px-3 py-1.5 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] text-xs font-extrabold"
                    >
                      Open Country Dashboard
                    </Link>
                  </div>
                </div>

                {(countryDetail.snapshot?.alerts?.find((a) => a.source === 'STATE_DEPT') ||
                  countryDetail.safety?.stateDeptCountryInfo) && (
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#4A5568] dark:text-slate-300">
                    {countryDetail.snapshot?.alerts?.find((a) => a.source === 'STATE_DEPT') && (
                      <div className="md:col-span-2">
                        <strong>
                          {countryDetail.snapshot.alerts.find((a) => a.source === 'STATE_DEPT').title}:
                        </strong>{' '}
                        {countryDetail.snapshot.alerts.find((a) => a.source === 'STATE_DEPT').summary}
                      </div>
                    )}
                    {countryDetail.safety?.stateDeptCountryInfo?.safetyNotes && (
                      <div>
                        <strong>Safety &amp; Security:</strong> {countryDetail.safety.stateDeptCountryInfo.safetyNotes}
                      </div>
                    )}
                    {countryDetail.safety?.stateDeptCountryInfo?.localLaws && (
                      <div>
                        <strong>Local Laws:</strong> {countryDetail.safety.stateDeptCountryInfo.localLaws}
                      </div>
                    )}
                    {countryDetail.safety?.stateDeptCountryInfo?.entryExit && (
                      <div>
                        <strong>Entry &amp; Exit:</strong> {countryDetail.safety.stateDeptCountryInfo.entryExit}
                      </div>
                    )}
                    {countryDetail.safety?.stateDeptCountryInfo?.embassyInfo && (
                      <div>
                        <strong>Embassy / Consulate:</strong> {countryDetail.safety.stateDeptCountryInfo.embassyInfo}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {countryDetail.states.length === 0 ? (
                <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm">
                    This country/territory has no sub-states listed ({countryDetail.directCityCount} cities/towns).
                  </p>
                  <button
                    type="button"
                    onClick={() => openStateCities(selectedCountryIso, 'ALL')}
                    className="px-4 py-2 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] text-xs font-extrabold"
                  >
                    Browse All Cities ({countryDetail.directCityCount})
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1">
                      <Search
                        className="w-4 h-4 text-[#4A5568] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={stateFilter}
                        onChange={(e) => {
                          setStateFilter(e.target.value);
                          setStatePage(1);
                        }}
                        placeholder={`Filter ${countryDetail.states.length} states / regions...`}
                        className="w-full h-11 pl-9 pr-4 rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={batchLoading}
                      onClick={() => runBatchEvaluation(pagedStates)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[4px] border border-[#14213D] dark:border-slate-500 bg-white dark:bg-[#1a2333] text-xs font-extrabold"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${batchLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                      {batchLoading ? 'Fetching live weather & quakes...' : 'Refresh Live Page'}
                    </button>
                  </div>

                  <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] divide-y divide-slate-200 dark:divide-slate-700 overflow-visible">
                    <div
                      className="hidden lg:grid lg:grid-cols-[minmax(190px,1.5fr)_repeat(4,minmax(100px,1fr))_minmax(130px,1fr)_minmax(180px,1.1fr)] gap-3 px-4 py-2.5 bg-[#EDF2F5] dark:bg-[#232f44] text-[11px] font-extrabold uppercase tracking-wider"
                      aria-hidden="true"
                    >
                      <div>State / Region</div>
                      <div>Weather</div>
                      <div>Disasters</div>
                      <div>Health</div>
                      <div>Political</div>
                      <div className="text-right">Overall</div>
                      <div className="text-right">Drill Down</div>
                    </div>

                    {pagedStates.map((s, index) => {
                      const live = liveMap[s.slug];
                      const cells = buildRowCells(s, live);
                      const isLastRow = index === pagedStates.length - 1;
                      return (
                        <div
                          key={s.stateCode}
                          className="relative p-4 hover:bg-[#F7F9F8] dark:hover:bg-[#232f44] hover:z-20 focus-within:z-20 transition-colors"
                        >
                          <div className="grid grid-cols-1 lg:grid-cols-[minmax(190px,1.5fr)_repeat(4,minmax(100px,1fr))_minmax(130px,1fr)_minmax(180px,1.1fr)] gap-3 items-center">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="px-1.5 py-0.5 rounded-[4px] bg-[#14213D] text-[#FFC629] text-[11px] font-extrabold shrink-0">
                                  {s.stateCode}
                                </span>
                                <span className="font-extrabold text-sm truncate">{s.name}</span>
                              </div>
                              <div className="text-xs text-[#4A5568] dark:text-slate-400 mt-0.5 truncate">
                                {s.cityCount} cities · {s.latitude.toFixed(2)}, {s.longitude.toFixed(2)}
                                {live?.currentTempC !== null && live?.currentTempC !== undefined
                                  ? ` · ${Math.round(live.currentTempC)}°C ${live.currentWeatherLabel || ''}`
                                  : ''}
                              </div>
                            </div>

                            <BoardStatusCell level={cells.weather} info={cells.info.weather} dropUp={isLastRow} />
                            <BoardStatusCell level={cells.disasters} info={cells.info.disasters} dropUp={isLastRow} />
                            <BoardStatusCell level={cells.health} info={cells.info.health} dropUp={isLastRow} />
                            <BoardStatusCell level={cells.political} info={cells.info.political} dropUp={isLastRow} />

                            <div className="flex items-center lg:justify-end gap-2">
                              <div className="flex-1 min-w-[88px]">
                                <BoardStatusCell
                                  level={cells.overall}
                                  info={cells.info.overall}
                                  align="right"
                                  dropUp={isLastRow}
                                  badgeClass="w-full justify-center"
                                />
                              </div>
                              {cells.overallScore !== null && (
                                <span className="text-xs font-extrabold tabular-nums shrink-0">
                                  {cells.overallScore}/100
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap lg:justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openStateCities(selectedCountryIso, s.stateCode)}
                                className="px-2.5 py-1.5 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] text-xs font-extrabold"
                              >
                                Cities ({s.cityCount})
                              </button>
                              <button
                                type="button"
                                onClick={() => navigate(buildDetailUrl({ ...s, admin1: s.name }))}
                                className="px-2.5 py-1.5 rounded-[4px] border border-slate-300 dark:border-slate-600 text-xs font-bold"
                              >
                                Report
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    <div className="px-4 py-3 bg-[#F7F9F8] dark:bg-[#151e2e] flex items-center justify-between text-xs font-bold">
                      <span>
                        Page {statePage} of {stateTotalPages} ({filteredStates.length} states)
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={statePage <= 1}
                          onClick={() => setStatePage((p) => Math.max(1, p - 1))}
                          className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={statePage >= stateTotalPages}
                          onClick={() => setStatePage((p) => Math.min(stateTotalPages, p + 1))}
                          className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* VIEW 3: CITIES & TOWNS IN SELECTED STATE */}
      {selectedCountryIso && selectedStateCode && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#4A5568] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => {
                  setCityFilter(e.target.value);
                  setCityPage(1);
                }}
                placeholder="Search city or town name..."
                className="w-full h-11 pl-9 pr-4 rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openCountry(selectedCountryIso)}
                className="px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 text-xs font-bold"
              >
                All States
              </button>
              <button
                type="button"
                disabled={batchLoading || !citiesData?.cities?.length}
                onClick={() => runBatchEvaluation(citiesData?.cities || [])}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] border border-[#14213D] text-xs font-extrabold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${batchLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                {batchLoading ? 'Updating live...' : 'Refresh Live'}
              </button>
            </div>
          </div>

          {citiesLoading ? (
            <div className="rounded-[4px] border-2 border-[#14213D] bg-white dark:bg-[#1a2333] p-6 text-sm font-semibold">
              Loading cities and fetching live Open-Meteo, USGS, WHO, GDACS, and State Dept risk levels...
            </div>
          ) : citiesData ? (
            <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] divide-y divide-slate-200 dark:divide-slate-700 overflow-visible">
              <div
                className="hidden lg:grid lg:grid-cols-[minmax(190px,1.5fr)_repeat(4,minmax(100px,1fr))_minmax(130px,1fr)_minmax(115px,0.7fr)] gap-3 px-4 py-2.5 bg-[#EDF2F5] dark:bg-[#232f44] text-[11px] font-extrabold uppercase tracking-wider"
                aria-hidden="true"
              >
                <div>City / Coordinates</div>
                <div>Weather</div>
                <div>Disasters</div>
                <div>Health</div>
                <div>Political</div>
                <div className="text-right">Overall</div>
                <div className="text-right">Details</div>
              </div>

              {citiesData.cities.length === 0 ? (
                <div className="p-6 text-sm text-[#4A5568]">No cities matched your filter.</div>
              ) : (
                citiesData.cities.map((c, index) => {
                  const live = liveMap[c.slug];
                  const cells = buildRowCells(c, live);
                  const isLastRow = index === citiesData.cities.length - 1;
                  return (
                    <div
                      key={`${c.slug}-${c.latitude}`}
                      className="relative p-4 hover:bg-[#F7F9F8] dark:hover:bg-[#232f44] hover:z-20 focus-within:z-20 transition-colors"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-[minmax(190px,1.5fr)_repeat(4,minmax(100px,1fr))_minmax(130px,1fr)_minmax(115px,0.7fr)] gap-3 items-center">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#1D5FBF] shrink-0" aria-hidden="true" />
                            <span className="font-extrabold text-sm truncate">{c.name}</span>
                          </div>
                          <div className="text-xs text-[#4A5568] dark:text-slate-400 mt-0.5 truncate">
                            {c.admin1 ? `${c.admin1}, ` : ''}
                            {c.countryName} · {c.latitude.toFixed(2)}, {c.longitude.toFixed(2)}
                            {live?.currentTempC !== null && live?.currentTempC !== undefined
                              ? ` · ${Math.round(live.currentTempC)}°C ${live.currentWeatherLabel || ''}`
                              : ''}
                          </div>
                        </div>

                        <BoardStatusCell level={cells.weather} info={cells.info.weather} dropUp={isLastRow} />
                        <BoardStatusCell level={cells.disasters} info={cells.info.disasters} dropUp={isLastRow} />
                        <BoardStatusCell level={cells.health} info={cells.info.health} dropUp={isLastRow} />
                        <BoardStatusCell level={cells.political} info={cells.info.political} dropUp={isLastRow} />

                        <div className="flex items-center lg:justify-end gap-2">
                          <div className="flex-1 min-w-[88px]">
                            <BoardStatusCell
                              level={cells.overall}
                              info={cells.info.overall}
                              align="right"
                              dropUp={isLastRow}
                              badgeClass="w-full justify-center"
                            />
                          </div>
                          {cells.overallScore !== null && (
                            <span className="text-xs font-extrabold tabular-nums shrink-0">
                              {cells.overallScore}/100
                            </span>
                          )}
                        </div>

                        <div className="flex lg:justify-end">
                          <Link
                            to={buildDetailUrl(c)}
                            className="px-3 py-1.5 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] text-xs font-extrabold"
                          >
                            Full Report
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              <div className="px-4 py-3 bg-[#F7F9F8] dark:bg-[#151e2e] flex items-center justify-between text-xs font-bold">
                <span>
                  Page {citiesData.page} of {citiesData.totalPages} ({citiesData.totalCities} cities)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={cityPage <= 1}
                    onClick={() => setCityPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={cityPage >= citiesData.totalPages}
                    onClick={() => setCityPage((p) => Math.min(citiesData.totalPages, p + 1))}
                    className="px-3 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <div className="border-l-4 border-[#FFC629] bg-white dark:bg-[#1a2333] border border-slate-300 dark:border-slate-700 rounded-[4px] p-4 text-xs flex items-center gap-2">
        <Globe2 className="w-4 h-4 text-[#1D5FBF] shrink-0" aria-hidden="true" />
        <span>
          <strong>Advisory Disclaimer:</strong> All risk levels reflect live public feeds and rule-based forecasts.
          Always confirm entry and safety conditions with local authorities.
        </span>
      </div>
    </div>
  );
}
