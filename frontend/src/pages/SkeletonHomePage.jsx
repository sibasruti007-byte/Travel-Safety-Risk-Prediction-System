import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { RiskBadge } from '../components/RiskBadge.jsx';

export function SkeletonHomePage() {
  const [health, setHealth] = useState({ status: 'checking', database: 'checking' });

  useEffect(() => {
    let active = true;
    apiFetch('/api/health')
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth({ status: 'offline', database: 'unavailable' });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <section className="rounded-2xl bg-[#0A1628] text-white p-6 sm:p-10 shadow-lg border border-slate-800 space-y-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          Phase 1 Skeleton — Auth &amp; Infrastructure Ready
        </div>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
          Know the risks before you go
        </h1>
        <p className="text-slate-300 max-w-2xl text-base sm:text-lg">
          Phase 1 sets up the database schema, cookie-based authentication, role protection, and deployment skeleton.
          The full landing page will be built after hero and card mockup approval in Phase 3.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#0A1628] font-semibold text-sm transition-colors"
          >
            Create Traveler Account
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/15 transition-colors"
          >
            Sign In / Demo Accounts
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-[#0E1C33] p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-heading font-semibold">
            <Activity className="w-5 h-5" aria-hidden="true" />
            <h2>API &amp; Database Status</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            API status: <strong className="text-slate-900 dark:text-white">{health.status}</strong>
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            PostgreSQL (Neon): <strong className="text-slate-900 dark:text-white">{health.database}</strong>
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0E1C33] p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h2 className="font-heading font-semibold text-slate-900 dark:text-white">
            Design System Risk Badges
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Every severity indicator pairs color with an icon and text label:
          </p>
          <div className="flex flex-wrap gap-2">
            <RiskBadge level="LOW" />
            <RiskBadge level="MODERATE" />
            <RiskBadge level="HIGH" />
            <RiskBadge level="UNKNOWN" />
          </div>
        </div>
      </section>
    </div>
  );
}
