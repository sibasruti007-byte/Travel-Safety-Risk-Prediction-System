import { AlertOctagon, AlertTriangle, HelpCircle, ShieldCheck } from 'lucide-react';

const LEVEL_STYLES = {
  LOW: {
    label: 'Low',
    Icon: ShieldCheck,
    classes:
      'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700',
  },
  MODERATE: {
    label: 'Moderate',
    Icon: AlertTriangle,
    classes:
      'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700',
  },
  HIGH: {
    label: 'High',
    Icon: AlertOctagon,
    classes:
      'bg-rose-100 text-rose-950 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700',
  },
  UNKNOWN: {
    label: 'Unknown',
    Icon: HelpCircle,
    classes:
      'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
  },
};

export function RiskBadge({ level = 'UNKNOWN', size = 'md' }) {
  const normalized = LEVEL_STYLES[level] ? level : 'UNKNOWN';
  const { label, Icon, classes } = LEVEL_STYLES[normalized];
  const sizeClass =
    size === 'sm' ? 'px-2.5 py-0.5 text-xs gap-1' : 'px-3 py-1 text-sm gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border ${sizeClass} ${classes}`}
      aria-label={`Risk level: ${label}`}
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
