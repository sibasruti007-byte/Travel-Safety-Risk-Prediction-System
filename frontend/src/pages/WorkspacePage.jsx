import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  Flag,
  Globe2,
  LifeBuoy,
  Search,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../api/client.js';

export function WorkspacePage({ section = 'Traveler Workspace' }) {
  const { user } = useAuth();
  const [counts, setCounts] = useState({
    trips: null,
    subscriptions: null,
    unreadNotifications: null,
  });

  useEffect(() => {
    let active = true;
    async function loadSummary() {
      try {
        const [tripsRes, subsRes, notifRes] = await Promise.allSettled([
          apiFetch('/api/trips'),
          apiFetch('/api/subscriptions'),
          apiFetch('/api/notifications'),
        ]);
        if (!active) return;
        const next = { trips: null, subscriptions: null, unreadNotifications: null };
        if (tripsRes.status === 'fulfilled') {
          next.trips = Array.isArray(tripsRes.value.trips) ? tripsRes.value.trips.length : 0;
        }
        if (subsRes.status === 'fulfilled') {
          next.subscriptions = Array.isArray(subsRes.value.subscriptions) ? subsRes.value.subscriptions.length : 0;
        }
        if (notifRes.status === 'fulfilled') {
          next.unreadNotifications = typeof notifRes.value.unreadCount === 'number' ? notifRes.value.unreadCount : 0;
        }
        setCounts(next);
      } catch {
        if (active) {
          setCounts({ trips: null, subscriptions: null, unreadNotifications: null });
        }
      }
    }
    loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const links = [
    {
      to: '/trips',
      title: 'Travel Plans',
      description: 'Create, edit, and review upcoming trips with 7-day forecast checks.',
      meta: counts.trips !== null ? `${counts.trips} saved` : 'Plan dates & destinations',
      icon: CalendarClock,
    },
    {
      to: '/alerts/settings',
      title: 'Alert Settings',
      description: 'Configure destination subscriptions, categories, and email or in-app delivery.',
      meta: counts.subscriptions !== null ? `${counts.subscriptions} active` : 'Manage rules',
      icon: SlidersHorizontal,
    },
    {
      to: '/notifications',
      title: 'Notifications Centre',
      description: 'Review severity changes, new hazard bulletins, and pre-departure reminders.',
      meta: counts.unreadNotifications !== null ? `${counts.unreadNotifications} unread` : 'View inbox',
      icon: Bell,
    },
    {
      to: '/safety',
      title: 'Safety Guide & Emergency Contacts',
      description: 'Verified emergency telephone numbers and preparation checklists by hub.',
      meta: '6 global hubs',
      icon: LifeBuoy,
    },
    {
      to: '/explore',
      title: 'World Risk Directory',
      description: 'Browse all 250 countries, every state/region, and cities with live feed checks.',
      meta: 'Global index',
      icon: Globe2,
    },
    {
      to: '/search',
      title: 'Destination Lookup',
      description: 'Search global cities and territories to inspect live weather, disasters, and advisories.',
      meta: 'Live telemetry',
      icon: Search,
    },
    {
      to: '/report',
      title: 'Report an Issue',
      description: 'Flag local hazards, stale feed details, or destination data discrepancies.',
      meta: 'Direct triage',
      icon: Flag,
    },
  ];

  if (user?.role === 'ADMIN') {
    links.push({
      to: '/admin',
      title: 'Admin Operations Desk',
      description: 'Monitor feed sync health, issue manual alerts, log overrides, and export CSV.',
      meta: 'Administrator access',
      icon: ShieldAlert,
    });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border border-slate-300 dark:border-slate-700 p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-[4px] border border-[#14213D] bg-[#FFC629] text-[#14213D]">
              {user?.role || 'TRAVELER'}
            </span>
            {user?.isDemo && (
              <span className="inline-block text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-[#111827] text-[#14213D] dark:text-slate-200">
                Demo Account
              </span>
            )}
          </div>
          <Link
            to="/trips"
            className="px-4 py-2 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] text-xs font-extrabold uppercase tracking-wider hover:bg-[#eab308] transition-colors"
          >
            Open Travel Plans
          </Link>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#14213D] dark:text-white">{section}</h1>
        <p className="text-sm text-[#4A5568] dark:text-slate-300">
          Signed in as <strong className="text-[#14213D] dark:text-white">{user?.name}</strong> ({user?.email}).
        </p>
      </div>

      <section aria-label="Workspace modules" className="space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4A5568] dark:text-slate-400">
          Traveler & Safety Modules
        </h2>
        <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] divide-y divide-slate-200 dark:divide-slate-700">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 hover:bg-[#F7F9F8] dark:hover:bg-[#232f44] transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-[#F7F9F8] dark:bg-[#111827] text-[#1D5FBF] dark:text-blue-400 shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-base font-extrabold text-[#14213D] dark:text-white">{item.title}</div>
                    <p className="text-sm text-[#4A5568] dark:text-slate-300">{item.description}</p>
                  </div>
                </div>
                <span className="inline-flex items-center self-start sm:self-center shrink-0 px-2.5 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-[#F7F9F8] dark:bg-[#111827] text-xs font-bold text-[#14213D] dark:text-slate-200">
                  {item.meta}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
