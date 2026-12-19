import { RiskBadge } from './RiskBadge.jsx';

export function buildCellInfo(dest) {
  const snap = dest?.snapshot || dest || {};
  const factors = Array.isArray(snap.factors) ? snap.factors : [];
  const byCat = Object.fromEntries(factors.map((f) => [f.category, f]));
  const overallScore = snap.overallScore ?? null;
  const completeness = snap.dataCompleteness ?? 0;

  return {
    weather: {
      title: 'Weather & Forecast',
      score: snap.weatherScore ?? byCat.WEATHER?.score ?? null,
      reason: byCat.WEATHER?.reason || 'Weather forecast data is not available yet.',
      sourceName: byCat.WEATHER?.sourceName || 'Open-Meteo Weather & Forecast',
    },
    disasters: {
      title: 'Natural Disasters',
      score: snap.disasterScore ?? byCat.DISASTER?.score ?? null,
      reason: byCat.DISASTER?.reason || 'Disaster and earthquake feed data is not available yet.',
      sourceName: byCat.DISASTER?.sourceName || 'GDACS & USGS Earthquakes',
    },
    health: {
      title: 'Health Outbreaks',
      score: snap.healthScore ?? byCat.HEALTH?.score ?? null,
      reason: byCat.HEALTH?.reason || 'Health outbreak feed data is not available yet.',
      sourceName: byCat.HEALTH?.sourceName || 'WHO Disease Outbreak News',
    },
    political: {
      title: 'Political & Safety',
      score: snap.politicalScore ?? byCat.POLITICAL?.score ?? null,
      reason:
        byCat.POLITICAL?.reason ||
        (dest?.politicalLabel
          ? `${dest.politicalLabel}${
              Array.isArray(dest.politicalIndicators) && dest.politicalIndicators.length > 0
                ? ` [${dest.politicalIndicators.join(', ')}]`
                : ''
            }${dest.politicalSummary ? ` — ${dest.politicalSummary}` : ''}`
          : 'Official government advisory data is not available yet.'),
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

export function BoardStatusCell({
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
