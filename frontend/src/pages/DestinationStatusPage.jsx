import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BellPlus, CalendarPlus, CloudRain, ExternalLink, Phone, ShieldAlert, Thermometer, Wind } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { RiskBadge } from '../components/RiskBadge.jsx';
import { RiskHistoryChart } from '../components/RiskHistoryChart.jsx';

const RiskSectorMap = lazy(() =>
  import('../components/RiskSectorMap.jsx').then((m) => ({ default: m.RiskSectorMap }))
);

const CATEGORY_LABELS = {
  POLITICAL: 'Political & Safety',
  WEATHER: 'Weather & Forecast',
  DISASTER: 'Natural Disasters',
  HEALTH: 'Health Outbreaks',
};

export function DestinationStatusPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const qs = searchParams.toString();
    const path = `/api/destinations/${encodeURIComponent(slug)}${qs ? `?${qs}` : ''}`;

    Promise.all([
      apiFetch(path),
      apiFetch(`/api/destinations/${encodeURIComponent(slug)}/history?days=30`).catch(() => ({
        history: [],
      })),
    ])
      .then(([detailRes, historyRes]) => {
        if (active) {
          setData(detailRes);
          setHistory(historyRes.history || []);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load destination risk data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, searchParams]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border-2 border-[#14213D] dark:border-slate-600 p-8 space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
            Loading live feeds
          </p>
          <h1 className="text-2xl font-extrabold">
            Checking Open-Meteo, GDACS, USGS, US State Dept, and WHO...
          </h1>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border-2 border-[#14213D] dark:border-slate-600 p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold">Destination data unavailable</h1>
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            {error || 'Destination could not be resolved.'}
          </p>
          <Link
            to="/"
            className="inline-block px-4 py-2 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] font-bold text-sm"
          >
            Back to departure board
          </Link>
        </div>
      </div>
    );
  }

  const { destination, snapshot, safety } = data;
  const categoryFactors = (snapshot.factors || []).filter((f) => CATEGORY_LABELS[f.category]);
  const ruleFactors = (snapshot.factors || []).filter((f) => !CATEGORY_LABELS[f.category]);
  const weather = snapshot.weatherMetrics || {};
  const forecastDays = weather.forecastDays || [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header summary */}
      <section className="rounded-[4px] bg-white dark:bg-[#1a2333] border-2 border-[#14213D] dark:border-slate-600 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
              <span>{destination.isoCode || 'INTL'}</span>
              <span>·</span>
              <span>
                {destination.latitude.toFixed(2)}, {destination.longitude.toFixed(2)}
              </span>
              <span>·</span>
              <span>{destination.timezone}</span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">
              {destination.name}
              {destination.admin1 &&
              destination.admin1.toLowerCase() !== destination.name.toLowerCase()
                ? `, ${destination.admin1}`
                : ''}
              {destination.countryName &&
              destination.countryName.toLowerCase() !== destination.name.toLowerCase()
                ? `, ${destination.countryName}`
                : ''}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-left md:text-right">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
                Overall Risk Score
              </div>
              <div className="text-2xl font-extrabold text-[#14213D] dark:text-white">
                {snapshot.overallScore !== null ? `${snapshot.overallScore} / 100` : 'Unavailable'}
              </div>
            </div>
            <RiskBadge level={snapshot.overallLevel} />
          </div>
        </div>

        <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#4A5568] dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span>Data completeness: {snapshot.dataCompleteness}%</span>
            <span>·</span>
            <span>Last evaluated: {new Date(snapshot.recordedAt).toLocaleString()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/trips?destination=${encodeURIComponent(destination.slug)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] font-bold"
            >
              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
              Plan trip
            </Link>
            <Link
              to={`/alerts/settings?destination=${encodeURIComponent(destination.slug)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-slate-300 dark:border-slate-600 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] font-bold"
            >
              <BellPlus className="w-3.5 h-3.5" aria-hidden="true" />
              Subscribe to alerts
            </Link>
            <Link
              to="/"
              className="inline-block px-3 py-1.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-bold"
            >
              Departure board
            </Link>
          </div>
        </div>
      </section>

      {weather.currentTempC !== null && weather.currentTempC !== undefined && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
              <Thermometer className="w-3.5 h-3.5 text-[#1D5FBF]" aria-hidden="true" />
              Current Weather
            </div>
            <div className="text-xl font-extrabold">{Math.round(weather.currentTempC)}°C</div>
            <div className="text-xs text-[#4A5568] dark:text-slate-300">{weather.currentWeatherLabel}</div>
          </div>
          <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
              <Wind className="w-3.5 h-3.5 text-[#1D5FBF]" aria-hidden="true" />
              Max 7d Wind Gusts
            </div>
            <div className="text-xl font-extrabold">{weather.maxWindKmh ?? 0} km/h</div>
            <div className="text-xs text-[#4A5568] dark:text-slate-300">Open-Meteo 10m gust</div>
          </div>
          <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
              <CloudRain className="w-3.5 h-3.5 text-[#1D5FBF]" aria-hidden="true" />
              Max Daily Rain
            </div>
            <div className="text-xl font-extrabold">{weather.maxPrecipMm ?? 0} mm</div>
            <div className="text-xs text-[#4A5568] dark:text-slate-300">7-day precipitation peak</div>
          </div>
          <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-4 space-y-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
              7-Day Temp Range
            </div>
            <div className="text-xl font-extrabold">
              {weather.minTempC ?? '–'}° / {weather.maxTempC ?? '–'}°C
            </div>
            <div className="text-xs text-[#4A5568] dark:text-slate-300">Daily low to high</div>
          </div>
        </section>
      )}

      {/* Why this score? / 4 Categories */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#14213D] dark:text-white">
            Why this score?
          </h2>
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            Rule-based category breakdown. Missing feeds are excluded from weighting and never lower the overall score.
          </p>
        </div>

        <div className="border-t-2 border-b-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] divide-y divide-slate-300 dark:divide-slate-700">
          {categoryFactors.map((factor) => (
            <div
              key={factor.category}
              className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-start hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] transition-colors"
            >
              <div className="md:col-span-3 space-y-1">
                <div className="font-extrabold text-base text-[#14213D] dark:text-white">
                  {CATEGORY_LABELS[factor.category]}
                </div>
                <div className="text-xs font-bold text-[#1D5FBF] dark:text-blue-400">
                  Weight {factor.weight}% · {factor.score !== null ? `Score ${factor.score}/100` : 'No score'}
                </div>
              </div>

              <div className="md:col-span-2">
                <RiskBadge
                  level={factor.level}
                  labelOverride={
                    factor.level === 'UNKNOWN'
                      ? factor.status === 'STALE'
                        ? 'Stale'
                        : 'Data unavailable'
                      : undefined
                  }
                  size="sm"
                />
              </div>

              <div className="md:col-span-4 text-sm text-[#14213D] dark:text-slate-200">{factor.reason}</div>

              <div className="md:col-span-3 text-xs space-y-1 md:text-right">
                {factor.sourceUrl ? (
                  <a
                    href={factor.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline"
                  >
                    <span>{factor.sourceName}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="font-bold">{factor.sourceName}</span>
                )}
                <div className="text-[#4A5568] dark:text-slate-400">
                  {factor.lastUpdated
                    ? `Updated ${new Date(factor.lastUpdated).toLocaleString()}`
                    : 'Timestamp unavailable'}
                </div>
              </div>
            </div>
          ))}

          {ruleFactors.map((rf, i) => (
            <div key={i} className="p-4 bg-[#EDF2F5] dark:bg-[#232f44] text-sm font-semibold">
              {rf.reason}
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Suspense
          fallback={
            <div className="rounded-[4px] border-2 border-[#14213D] p-6 text-sm">Loading sector map...</div>
          }
        >
          <RiskSectorMap destination={destination} alerts={snapshot.alerts || []} />
        </Suspense>
        <RiskHistoryChart snapshot={snapshot} history={history} />
      </section>

      {/* Weather Forecast Strip */}
      {forecastDays.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-[#14213D] dark:text-white">
            7-Day Weather Outlook (Open-Meteo)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {forecastDays.slice(0, 7).map((day) => (
              <div
                key={day.date}
                className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] hover:border-[#14213D] dark:hover:border-slate-400 hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] p-3 space-y-1 text-xs transition-colors"
              >
                <div className="font-extrabold text-[#14213D] dark:text-white">{day.date}</div>
                <div className="text-[#4A5568] dark:text-slate-300">{day.weatherLabel}</div>
                <div className="font-bold">
                  {Math.round(day.tempMinC)}° / {Math.round(day.tempMaxC)}°C
                </div>
                <div className="text-[#4A5568] dark:text-slate-400">
                  Rain {day.precipMm}mm · Gust {Math.round(day.windGustMaxKmh)}km/h
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Alerts */}
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-[#14213D] dark:text-white">
          Official Notices &amp; Active Alerts ({snapshot.alerts?.length || 0})
        </h2>
        {!snapshot.alerts || snapshot.alerts.length === 0 ? (
          <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 text-sm text-[#4A5568] dark:text-slate-300">
            No elevated weather, disaster, or outbreak alerts triggered from currently available feeds.
          </div>
        ) : (
          <div className="divide-y divide-slate-300 dark:divide-slate-700 border border-slate-300 dark:border-slate-700 rounded-[4px] bg-white dark:bg-[#1a2333]">
            {snapshot.alerts.map((alert) => (
              <article key={alert.externalId} className="p-4 sm:p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <RiskBadge level={alert.severity} size="sm" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
                      {alert.category}
                    </span>
                  </div>
                  <span className="text-xs text-[#4A5568] dark:text-slate-400">
                    Updated {new Date(alert.lastUpdatedAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="font-extrabold text-base text-[#14213D] dark:text-white">{alert.title}</h3>
                <p className="text-sm text-[#4A5568] dark:text-slate-300 leading-relaxed">{alert.summary}</p>
                <a
                  href={alert.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline"
                >
                  <span>Official source ({alert.source})</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Political, Legal & Diplomatic Advisory */}
      {(snapshot.alerts?.some((a) => a.source === 'STATE_DEPT') || safety?.stateDeptCountryInfo) && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#14213D] dark:text-white">
            Political, Legal &amp; Diplomatic Advisory
          </h2>
          {(() => {
            const stateDeptAlert = snapshot.alerts?.find((a) => a.source === 'STATE_DEPT');
            const info = safety?.stateDeptCountryInfo || {};
            return (
              <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-4">
                {stateDeptAlert && (
                  <div className="space-y-2 border-b border-slate-200 dark:border-slate-700 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <RiskBadge level={stateDeptAlert.severity} size="sm" />
                        <span className="font-extrabold text-base">{stateDeptAlert.title}</span>
                      </div>
                      <span className="text-xs text-[#4A5568] dark:text-slate-400">
                        Updated {new Date(stateDeptAlert.lastUpdatedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-[#4A5568] dark:text-slate-300 leading-relaxed">
                      {stateDeptAlert.summary}
                    </p>
                    <a
                      href={stateDeptAlert.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline"
                    >
                      <span>Official US Department of State Advisory</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-[#4A5568] dark:text-slate-300">
                  {info.destinationDescription && (
                    <div className="space-y-1">
                      <div className="font-extrabold uppercase tracking-wider text-xs text-[#14213D] dark:text-white">
                        Geopolitical Overview
                      </div>
                      <p className="leading-relaxed">{info.destinationDescription}</p>
                    </div>
                  )}
                  {info.entryExit && (
                    <div className="space-y-1">
                      <div className="font-extrabold uppercase tracking-wider text-xs text-[#14213D] dark:text-white">
                        Entry, Exit &amp; Visa Rules
                      </div>
                      <p className="leading-relaxed">{info.entryExit}</p>
                    </div>
                  )}
                  {info.localLaws && (
                    <div className="space-y-1">
                      <div className="font-extrabold uppercase tracking-wider text-xs text-[#14213D] dark:text-white">
                        Local Laws &amp; Special Circumstances
                      </div>
                      <p className="leading-relaxed">{info.localLaws}</p>
                    </div>
                  )}
                  {info.transportation && (
                    <div className="space-y-1">
                      <div className="font-extrabold uppercase tracking-wider text-xs text-[#14213D] dark:text-white">
                        Transportation &amp; Transit Security
                      </div>
                      <p className="leading-relaxed">{info.transportation}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Emergency Contacts & Checklist */}
      {(safety?.emergencyContacts || safety?.stateDeptCountryInfo || (safety?.safetyChecklist || []).length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-base">
              <Phone className="w-4 h-4 text-[#1D5FBF]" aria-hidden="true" />
              <h2>Verified Emergency Contacts</h2>
            </div>
            {safety.emergencyContacts?.contacts?.length > 0 ? (
              <ul className="space-y-2 text-sm">
                {safety.emergencyContacts.contacts.map((c) => (
                  <li
                    key={c.label}
                    className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-1.5"
                  >
                    <span>{c.label}</span>
                    <strong className="font-mono">{c.number}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#4A5568] dark:text-slate-300">
                {safety.stateDeptCountryInfo?.embassyInfo ||
                  'Verify local emergency numbers with your destination embassy.'}
              </p>
            )}
            {safety.stateDeptCountryInfo?.safetyNotes && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300 pt-1">
                <strong>US State Dept Safety Note:</strong> {safety.stateDeptCountryInfo.safetyNotes}
              </p>
            )}
            {(safety.emergencyContacts?.sourceUrl || safety.stateDeptCountryInfo?.sourceUrl) && (
              <a
                href={safety.emergencyContacts?.sourceUrl || safety.stateDeptCountryInfo?.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline"
              >
                <span>
                  Source: {safety.emergencyContacts?.sourceName || safety.stateDeptCountryInfo?.sourceName}
                </span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-base">
              <ShieldAlert className="w-4 h-4 text-[#1D5FBF]" aria-hidden="true" />
              <h2>Pre-Departure Safety Checklist &amp; Health Brief</h2>
            </div>
            {safety.safetyChecklist?.length > 0 && (
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#4A5568] dark:text-slate-300">
                {safety.safetyChecklist.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            )}
            {safety.stateDeptCountryInfo?.healthNotes && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300 pt-1">
                <strong>Health &amp; Medical Note:</strong> {safety.stateDeptCountryInfo.healthNotes}
              </p>
            )}
            {safety.stateDeptCountryInfo?.embassyInfo && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300">
                <strong>Embassy Info:</strong> {safety.stateDeptCountryInfo.embassyInfo}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Disclaimer */}
      <div className="border-l-4 border-[#FFC629] bg-white dark:bg-[#1a2333] border border-slate-300 dark:border-slate-700 rounded-[4px] p-4 text-xs sm:text-sm">
        <strong>Advisory Disclaimer:</strong> Risk scores are calculated using documented rules over public feeds and
        forecasts. Always confirm current safety and entry requirements with official authorities.
      </div>
    </div>
  );
}
