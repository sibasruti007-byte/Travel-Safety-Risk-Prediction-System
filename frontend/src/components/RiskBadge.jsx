import { AlertOctagon, AlertTriangle, HelpCircle, ShieldCheck } from 'lucide-react';

const LEVEL_STYLES = {
  LOW: {
    label: 'Low',
    Icon: ShieldCheck,
    classes:
      'bg-emerald-50 text-emerald-900 border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
  },
  MODERATE: {
    label: 'Moderate',
    Icon: AlertTriangle,
    classes:
      'bg-amber-50 text-amber-950 border-amber-500 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
  },
  HIGH: {
    label: 'High',
    Icon: AlertOctagon,
    classes:
      'bg-rose-50 text-rose-950 border-rose-500 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700',
  },
  UNKNOWN: {
    label: 'Not available yet',
    Icon: HelpCircle,
    classes:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
  },
};

export function RiskBadge({ level = 'UNKNOWN', labelOverride, size = 'md', className = '' }) {
  const normalized = LEVEL_STYLES[level] ? level : 'UNKNOWN';
  const { label, Icon, classes } = LEVEL_STYLES[normalized];
  const displayLabel = labelOverride || label;
  const allowWrap = normalized === 'UNKNOWN' || displayLabel.length > 10;
  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-1.5 text-xs leading-none gap-1.5 min-h-[30px]'
      : 'px-3 py-1.5 text-xs sm:text-sm leading-tight gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-bold rounded-[4px] border text-left max-w-full ${
        allowWrap ? 'leading-tight' : 'whitespace-nowrap'
      } ${sizeClass} ${classes} ${className}`}
      aria-label={`Risk level: ${displayLabel}`}
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
      <span>{displayLabel}</span>
    </span>
  );
}
