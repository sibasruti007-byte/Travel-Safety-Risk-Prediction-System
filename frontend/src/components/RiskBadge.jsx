import { AlertOctagon, AlertTriangle, HelpCircle, ShieldCheck } from 'lucide-react';

const LEVEL_STYLES = {
  LOW: {
    label: 'Low',
    Icon: ShieldCheck,
    classes:
      'bg-emerald-50 text-emerald-900 border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
  },
  MODERATE: {
    label: 'Moderate',
    Icon: AlertTriangle,
    classes:
      'bg-amber-50 text-amber-950 border-amber-400 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
  },
  HIGH: {
    label: 'High',
    Icon: AlertOctagon,
    classes:
      'bg-rose-50 text-rose-950 border-rose-400 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700',
  },
  UNKNOWN: {
    label: 'Not available yet',
    Icon: HelpCircle,
    classes:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
  },
};

export function RiskBadge({ level = 'UNKNOWN', labelOverride, size = 'md' }) {
  const normalized = LEVEL_STYLES[level] ? level : 'UNKNOWN';
  const { label, Icon, classes } = LEVEL_STYLES[normalized];
  const displayLabel = labelOverride || label;
  const sizeClass =
    size === 'sm' ? 'px-1.5 py-0.5 text-[11px] leading-tight gap-1' : 'px-2.5 py-1 text-xs sm:text-sm gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-bold rounded-[4px] border ${sizeClass} ${classes}`}
      aria-label={`Risk level: ${displayLabel}`}
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
      <span>{displayLabel}</span>
    </span>
  );
}
