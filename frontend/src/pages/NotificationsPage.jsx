import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { RiskBadge } from '../components/RiskBadge.jsx';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = filter === 'all' ? '' : `?filter=${filter}`;
      const data = await apiFetch(`/api/notifications${qs}`);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(err.message || 'Unable to load notifications');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await loadNotifications();
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    await loadNotifications();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
          <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">
            Notifications ({unreadCount} unread)
          </h1>
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            Severity-rise alerts, new official hazards, and 7-day / 24-hour pre-travel reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] disabled:opacity-50 text-[#14213D] border border-[#14213D] font-bold text-sm"
        >
          <CheckCheck className="w-4 h-4" aria-hidden="true" />
          Mark all read
        </button>
      </div>

      <div className="flex gap-2">
        {['all', 'unread', 'read'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-[4px] border text-xs font-extrabold uppercase tracking-wider ${
              filter === f
                ? 'bg-[#14213D] text-[#FFC629] border-[#14213D]'
                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1a2333]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-[4px] bg-rose-50 border border-rose-400 text-sm text-rose-900">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-6 text-sm">
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-6 text-sm text-[#4A5568] dark:text-slate-300 flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#1D5FBF]" aria-hidden="true" />
          <span>No notifications in this view.</span>
        </div>
      ) : (
        <div className="border-2 border-[#14213D] dark:border-slate-600 rounded-[4px] bg-white dark:bg-[#1a2333] divide-y divide-slate-300 dark:divide-slate-700">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 space-y-2 ${n.isRead ? 'opacity-75' : 'bg-[#FFFBEB]/50 dark:bg-amber-950/20'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RiskBadge level={n.severity} size="sm" />
                  {!n.isRead && (
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#1D5FBF] text-white text-[10px] font-extrabold uppercase">
                      Unread
                    </span>
                  )}
                </div>
                <span className="text-xs text-[#4A5568] dark:text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <h2 className="font-extrabold text-base">{n.title}</h2>
              <p className="text-sm text-[#4A5568] dark:text-slate-300">{n.message}</p>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="text-xs font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline"
                >
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
