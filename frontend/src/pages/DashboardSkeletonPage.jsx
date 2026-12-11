import { useAuth } from '../context/AuthContext.jsx';

export function DashboardSkeletonPage({ section = 'Traveler Workspace' }) {
  const { user } = useAuth();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border border-slate-300 dark:border-slate-700 p-6 space-y-2">
        <span className="inline-block text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-[4px] border border-[#14213D] bg-[#FFC629] text-[#14213D]">
          {user?.role}
        </span>
        <h1 className="text-2xl font-extrabold text-[#14213D] dark:text-white">{section}</h1>
        <p className="text-sm text-[#4A5568] dark:text-slate-300">
          Signed in as <strong>{user?.name}</strong> ({user?.email}).
          {user?.isDemo && ' [Demo Account]'}
        </p>
        <p className="text-sm text-[#4A5568] dark:text-slate-400 pt-2">
          Your account is active. Destination risk feeds, trip plans, and alert preferences will appear here once data
          sources are connected.
        </p>
      </div>
    </div>
  );
}
