import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { RiskBadge } from '../components/RiskBadge.jsx';

const QUICK_DESTINATIONS = [
  { slug: 'tokyo-japan', label: 'Tokyo, Japan' },
  { slug: 'lisbon-portugal', label: 'Lisbon, Portugal' },
  { slug: 'reykjavik-iceland', label: 'Reykjavik, Iceland' },
  { slug: 'london-united-kingdom', label: 'London, United Kingdom' },
  { slug: 'bangkok-thailand', label: 'Bangkok, Thailand' },
  { slug: 'new-york-united-states', label: 'New York, United States' },
];

export function TripsPage() {
  const [searchParams] = useSearchParams();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    destinationSlug: searchParams.get('destination') || 'tokyo-japan',
    title: '',
    startDate: '',
    endDate: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/trips');
      setTrips(data.trips || []);
    } catch (err) {
      setError(err.message || 'Unable to load travel plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/trips/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: form.title,
            startDate: form.startDate,
            endDate: form.endDate,
            notes: form.notes,
          }),
        });
      } else {
        await apiFetch('/api/trips', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setEditingId(null);
      setForm((prev) => ({ ...prev, title: '', startDate: '', endDate: '', notes: '' }));
      await loadTrips();
    } catch (err) {
      setError(err.message || 'Could not save trip');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (trip) => {
    setEditingId(trip.id);
    setForm({
      destinationSlug: trip.destination.slug,
      title: trip.title,
      startDate: trip.startDate.slice(0, 10),
      endDate: trip.endDate.slice(0, 10),
      notes: trip.notes || '',
    });
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await apiFetch(`/api/trips/${id}`, { method: 'DELETE' });
      await loadTrips();
    } catch (err) {
      setError(err.message || 'Could not delete trip');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
        <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">Travel Plans</h1>
        <p className="text-sm text-[#4A5568] dark:text-slate-300">
          Save upcoming itineraries to evaluate forecast weather risk across your exact travel dates and trigger 7-day
          and 1-day pre-travel reminders.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[4px] bg-rose-50 dark:bg-rose-950/60 border border-rose-400 text-sm text-rose-900 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-4"
        >
          <div className="flex items-center gap-2 font-extrabold text-base">
            <CalendarPlus className="w-4 h-4 text-[#1D5FBF]" aria-hidden="true" />
            <h2>{editingId ? 'Edit Travel Plan' : 'Add Travel Plan'}</h2>
          </div>

          {!editingId && (
            <div>
              <label htmlFor="trip-dest" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                Destination
              </label>
              <select
                id="trip-dest"
                value={form.destinationSlug}
                onChange={(e) => setForm((p) => ({ ...p, destinationSlug: e.target.value }))}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              >
                {QUICK_DESTINATIONS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="trip-title" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Trip title
            </label>
            <input
              id="trip-title"
              type="text"
              required
              minLength={2}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Autumn Work Trip"
              className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="trip-start" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                Start date
              </label>
              <input
                id="trip-start"
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              />
            </div>
            <div>
              <label htmlFor="trip-end" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                End date
              </label>
              <input
                id="trip-end"
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="trip-notes" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Notes (optional)
            </label>
            <textarea
              id="trip-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Flight or hotel notes"
              className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-extrabold text-sm"
            >
              {saving ? 'Saving...' : editingId ? 'Update trip' : 'Save trip'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm((p) => ({ ...p, title: '', startDate: '', endDate: '', notes: '' }));
                }}
                className="px-3 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 text-sm font-bold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-4">
          {loading ? (
            <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-6 text-sm">
              Loading your travel plans and evaluating trip forecasts...
            </div>
          ) : trips.length === 0 ? (
            <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-6 text-sm text-[#4A5568] dark:text-slate-300">
              No saved travel plans yet. Add your first trip on the left to track risks for those dates.
            </div>
          ) : (
            <div className="divide-y divide-slate-300 dark:divide-slate-700 border-2 border-[#14213D] dark:border-slate-600 rounded-[4px] bg-white dark:bg-[#1a2333]">
              {trips.map((trip) => (
                <div key={trip.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/destinations/${trip.destination.slug}`}
                        className="text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400 hover:underline"
                      >
                        {trip.destination.name}, {trip.destination.countryName}
                      </Link>
                      <h3 className="text-lg font-extrabold text-[#14213D] dark:text-white">{trip.title}</h3>
                      <p className="text-xs font-semibold text-[#4A5568] dark:text-slate-400">
                        {new Date(trip.startDate).toLocaleDateString()} to{' '}
                        {new Date(trip.endDate).toLocaleDateString()}
                        {trip.risk.usedTripWindow ? ' · Forecast matched to travel dates' : ' · Current 7-day baseline'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <RiskBadge level={trip.risk.overallLevel} size="sm" />
                      {trip.risk.overallScore !== null && (
                        <span className="text-xs font-extrabold">{trip.risk.overallScore}/100</span>
                      )}
                    </div>
                  </div>

                  {trip.notes && (
                    <p className="text-sm text-[#4A5568] dark:text-slate-300">{trip.notes}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span>Weather: <strong>{trip.risk.weatherLevel}</strong></span>
                      <span>· Disasters: <strong>{trip.risk.disasterLevel}</strong></span>
                      <span>· Health: <strong>{trip.risk.healthLevel}</strong></span>
                      <span>· Political: <strong>{trip.risk.politicalLevel}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(trip)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-slate-300 dark:border-slate-600 text-xs font-bold hover:bg-[#EDF2F5] dark:hover:bg-[#232f44]"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(trip.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border border-rose-300 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
