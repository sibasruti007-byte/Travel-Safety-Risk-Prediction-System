import { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { RiskBadge } from '../components/RiskBadge.jsx';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function AdminPage() {
  const [kpis, setKpis] = useState(null);
  const [feeds, setFeeds] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [overrides, setOverrides] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const [alertForm, setAlertForm] = useState({
    destinationId: '',
    category: 'POLITICAL',
    severity: 'MODERATE',
    title: '',
    summary: '',
  });

  const [overrideForm, setOverrideForm] = useState({
    destinationId: '',
    category: '',
    overrideLevel: 'MODERATE',
    reason: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, feedsRes, destRes, ovRes, repRes] = await Promise.all([
        apiFetch('/api/admin/analytics'),
        apiFetch('/api/admin/feeds'),
        apiFetch('/api/admin/destinations'),
        apiFetch('/api/admin/overrides'),
        apiFetch('/api/admin/reports'),
      ]);
      setKpis(analyticsRes.kpis);
      setFeeds(feedsRes.logs || []);
      const destList = destRes.destinations || [];
      setDestinations(destList);
      setOverrides(ovRes.overrides || []);
      setReports(repRes.reports || []);
      if (destList.length > 0) {
        setAlertForm((p) => ({ ...p, destinationId: p.destinationId || destList[0].id }));
        setOverrideForm((p) => ({ ...p, destinationId: p.destinationId || destList[0].id }));
      }
    } catch (err) {
      setError(err.message || 'Unable to load admin console');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSyncNow = async () => {
    setSyncing(true);
    setStatusMsg('');
    try {
      const res = await apiFetch('/api/admin/feeds/sync', { method: 'POST' });
      setStatusMsg(
        `Sync complete: ${res.destinationsSynced} destination(s) checked, ${res.notificationsCreated} notification(s) sent.`
      );
      await loadAll();
    } catch (err) {
      setError(err.message || 'Manual sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/admin/alerts', {
        method: 'POST',
        body: JSON.stringify(alertForm),
      });
      setAlertForm((p) => ({ ...p, title: '', summary: '' }));
      setStatusMsg('Manual alert created.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to create alert');
    }
  };

  const handleCreateOverride = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/admin/overrides', {
        method: 'POST',
        body: JSON.stringify({
          ...overrideForm,
          category: overrideForm.category || null,
        }),
      });
      setOverrideForm((p) => ({ ...p, reason: '' }));
      setStatusMsg('Severity override logged.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to log severity override');
    }
  };

  const deactivateOverride = async (id) => {
    await apiFetch(`/api/admin/overrides/${id}/deactivate`, { method: 'PATCH' });
    await loadAll();
  };

  const updateReportStatus = async (id, status) => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            Admin Operations
          </div>
          <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">
            Feed Health, Overrides &amp; Analytics
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-extrabold text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {syncing ? 'Syncing feeds...' : 'Run feed sync'}
          </button>
          <a
            href={`${API_BASE}/api/admin/export/csv`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1a2333] font-bold text-sm hover:bg-[#EDF2F5] dark:hover:bg-[#232f44]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export Agency CSV
          </a>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-[4px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 text-sm">
          {statusMsg}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/60 border border-rose-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-[4px] border border-slate-300 bg-white dark:bg-[#1a2333] p-6 text-sm">
          Loading admin telemetry...
        </div>
      ) : (
        <>
          {kpis && (
            <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase text-[#4A5568] dark:text-slate-400">
                  Destinations Monitored
                </div>
                <div className="text-2xl font-extrabold mt-1">{kpis.destinationsMonitored}</div>
              </div>
              <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase text-[#4A5568] dark:text-slate-400">
                  Delivery Success
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {kpis.alertDeliverySuccessRate !== null ? `${kpis.alertDeliverySuccessRate}%` : 'N/A'}
                </div>
              </div>
              <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase text-[#4A5568] dark:text-slate-400">
                  Active Subscriptions
                </div>
                <div className="text-2xl font-extrabold mt-1">{kpis.activeSubscriptions}</div>
              </div>
              <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase text-[#4A5568] dark:text-slate-400">
                  Engagement (Read)
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {kpis.engagementRate !== null ? `${kpis.engagementRate}%` : 'N/A'}
                </div>
              </div>
              <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-4">
                <div className="text-xs font-extrabold uppercase text-[#4A5568] dark:text-slate-400">
                  Risk Accuracy
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {kpis.riskAccuracyRate !== null ? `${kpis.riskAccuracyRate}%` : 'No reviews'}
                </div>
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateAlert}
              className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 space-y-3"
            >
              <h2 className="text-lg font-extrabold">Issue Manual Alert</h2>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={alertForm.destinationId}
                  onChange={(e) => setAlertForm((p) => ({ ...p, destinationId: e.target.value }))}
                  className="px-2.5 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-xs"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={alertForm.category}
                  onChange={(e) => setAlertForm((p) => ({ ...p, category: e.target.value }))}
                  className="px-2.5 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-xs"
                >
                  <option value="POLITICAL">POLITICAL</option>
                  <option value="WEATHER">WEATHER</option>
                  <option value="DISASTER">DISASTER</option>
                  <option value="HEALTH">HEALTH</option>
                </select>
                <select
                  value={alertForm.severity}
                  onChange={(e) => setAlertForm((p) => ({ ...p, severity: e.target.value }))}
                  className="px-2.5 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-xs"
                >
                  <option value="LOW">LOW</option>
                  <option value="MODERATE">MODERATE</option>
                  <option value="HIGH">HIGH</option>
                </select>
              </div>
              <input
                type="text"
                required
                minLength={4}
                placeholder="Alert title"
                value={alertForm.title}
                onChange={(e) => setAlertForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              />
              <textarea
                rows={2}
                required
                minLength={10}
                placeholder="Verified summary and source note"
                value={alertForm.summary}
                onChange={(e) => setAlertForm((p) => ({ ...p, summary: e.target.value }))}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] font-extrabold text-xs"
              >
                Publish manual alert
              </button>
            </form>

            <form
              onSubmit={handleCreateOverride}
              className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 space-y-3"
            >
              <h2 className="text-lg font-extrabold">Log Severity Override</h2>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={overrideForm.destinationId}
                  onChange={(e) => setOverrideForm((p) => ({ ...p, destinationId: e.target.value }))}
                  className="px-2.5 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-xs"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={overrideForm.category}
                  onChange={(e) => setOverrideForm((p) => ({ ...p, category: e.target.value }))}
                  className="px-2.5 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-xs"
                >
                  <option value="">OVERALL</option>
                  <option value="POLITICAL">POLITICAL</option>
                  <option value="WEATHER">WEATHER</option>
                  <option value="DISASTER">DISASTER</option>
                  <option value="HEALTH">HEALTH</option>
                </select>
                <select
                  value={overrideForm.overrideLevel}
                  onChange={(e) => setOverrideForm((p) => ({ ...p, overrideLevel: e.target.value }))}
                  className="px-2.5 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-xs"
                >
                  <option value="LOW">LOW</option>
                  <option value="MODERATE">MODERATE</option>
                  <option value="HIGH">HIGH</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                minLength={5}
                placeholder="Mandatory audit reason for severity override"
                value={overrideForm.reason}
                onChange={(e) => setOverrideForm((p) => ({ ...p, reason: e.target.value }))}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-[4px] bg-[#14213D] text-[#FFC629] font-extrabold text-xs"
              >
                Apply override with reason
              </button>
            </form>
          </div>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 space-y-3">
              <h2 className="text-lg font-extrabold">Feed Health Log ({feeds.length})</h2>
              {feeds.length === 0 ? (
                <p className="text-xs text-[#4A5568]">No sync runs recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700 text-xs max-h-72 overflow-y-auto">
                  {feeds.map((f) => (
                    <div key={f.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <strong>{f.source}</strong> · {f.status} ({f.recordsFetched} records, {f.durationMs}ms)
                        {f.errorMessage && <div className="text-rose-600">{f.errorMessage}</div>}
                      </div>
                      <span className="text-[#4A5568] shrink-0">
                        {new Date(f.syncedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 space-y-3">
              <h2 className="text-lg font-extrabold">Override Reason Log ({overrides.length})</h2>
              {overrides.length === 0 ? (
                <p className="text-xs text-[#4A5568]">No severity overrides logged.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700 text-xs max-h-72 overflow-y-auto">
                  {overrides.map((ov) => (
                    <div key={ov.id} className="py-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">
                          {ov.destination?.name} · {ov.category || 'OVERALL'}
                        </span>
                        <RiskBadge level={ov.overrideLevel} size="sm" />
                      </div>
                      <p className="text-[#4A5568] dark:text-slate-300">{ov.reason}</p>
                      {ov.active && (
                        <button
                          type="button"
                          onClick={() => deactivateOverride(ov.id)}
                          className="text-rose-700 font-bold hover:underline"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 space-y-3">
            <h2 className="text-lg font-extrabold">User Reports ({reports.length})</h2>
            {reports.length === 0 ? (
              <p className="text-xs text-[#4A5568]">No user reports submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-700 text-sm">
                {reports.map((r) => (
                  <div key={r.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-bold">
                        {r.subject}{' '}
                        <span className="text-xs font-normal text-[#4A5568]">
                          ({r.destination?.name || 'General'} · {r.status})
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5568] dark:text-slate-300">{r.description}</p>
                    </div>
                    <div className="flex gap-1.5">
                      {['IN_REVIEW', 'RESOLVED', 'DISMISSED'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateReportStatus(r.id, st)}
                          className="px-2 py-1 rounded-[4px] border border-slate-300 dark:border-slate-600 text-[11px] font-bold hover:bg-[#EDF2F5] dark:hover:bg-[#232f44]"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
