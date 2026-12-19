import { BarChart3 } from 'lucide-react';

const CATEGORY_BARS = [
  { key: 'politicalScore', label: 'Political (30%)', levelKey: 'politicalLevel' },
  { key: 'weatherScore', label: 'Weather (25%)', levelKey: 'weatherLevel' },
  { key: 'disasterScore', label: 'Disasters (25%)', levelKey: 'disasterLevel' },
  { key: 'healthScore', label: 'Health (20%)', levelKey: 'healthLevel' },
];

function barColor(level) {
  if (level === 'HIGH') return 'bg-rose-600';
  if (level === 'MODERATE') return 'bg-amber-500';
  if (level === 'LOW') return 'bg-emerald-600';
  return 'bg-slate-400';
}

export function RiskHistoryChart({ snapshot, history = [] }) {
  const points =
    history.length > 0
      ? history
      : snapshot
        ? [{ recordedAt: snapshot.recordedAt, overallScore: snapshot.overallScore }]
        : [];

  const validPoints = points.filter((p) => p.overallScore !== null && p.overallScore !== undefined);

  return (
    <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[#14213D] dark:text-white">
            Category Scores &amp; History
          </h2>
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
          {validPoints.length} snapshot(s)
        </span>
      </div>

      <div className="space-y-3">
        {CATEGORY_BARS.map((item) => {
          const score = snapshot?.[item.key];
          const level = snapshot?.[item.levelKey] || 'UNKNOWN';
          return (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{item.label}</span>
                <span>{score !== null && score !== undefined ? `${score} / 100` : 'Unavailable'}</span>
              </div>
              <div className="h-2.5 w-full rounded-[2px] bg-[#EDF2F5] dark:bg-slate-800 overflow-hidden border border-slate-300 dark:border-slate-700">
                <div
                  className={`h-full ${barColor(level)} transition-all duration-300`}
                  style={{ width: `${score !== null && score !== undefined ? Math.max(4, score) : 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
          Recorded Overall Risk Trend (0–100)
        </div>
        {validPoints.length === 0 ? (
          <p className="text-xs text-[#4A5568] dark:text-slate-400">
            No numeric historical snapshots recorded yet.
          </p>
        ) : (
          <div className="flex items-end gap-1.5 h-24 pt-2 border-b border-slate-300 dark:border-slate-700">
            {validPoints.slice(-14).map((pt, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full min-w-[14px]">
                <div
                  title={`${new Date(pt.recordedAt).toLocaleDateString()}: ${pt.overallScore}/100`}
                  className={`w-full max-w-[26px] rounded-t-[2px] ${barColor(pt.overallLevel || snapshot?.overallLevel)}`}
                  style={{ height: `${Math.max(10, pt.overallScore)}%` }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
