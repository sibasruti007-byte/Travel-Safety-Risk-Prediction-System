import { useAuth } from '../context/AuthContext.jsx';

export function DashboardSkeletonPage({ section = 'Traveler Workspace' }) {
  const { user } = useAuth();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-2xl bg-white dark:bg-[#0E1C33] border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-2">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200">
          {user?.role}
        </span>
        <h1 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">{section}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Signed in as <strong>{user?.name}</strong> ({user?.email}).
          {user?.isDemo && ' [Demo Account]'}
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 pt-2">
          Phase 1 authentication and session protection are active. Destination search, live risk feeds, travel plans,
          and admin analytics will populate here in Phases 2–5.
        </p>
      </div>
    </div>
  );
}
