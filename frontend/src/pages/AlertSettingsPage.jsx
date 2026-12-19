import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BellRing, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { RiskBadge } from '../components/RiskBadge.jsx';

const CATEGORIES = ['WEATHER', 'DISASTER', 'HEALTH', 'POLITICAL'];
const DESTINATIONS = [
  { slug: 'tokyo-japan', label: 'Tokyo, Japan' },
  { slug: 'lisbon-portugal', label: 'Lisbon, Portugal' },
  { slug: 'reykjavik-iceland', label: 'Reykjavik, Iceland' },
  { slug: 'london-united-kingdom', label: 'London, United Kingdom' },
  { slug: 'bangkok-thailand', label: 'Bangkok, Thailand' },
  { slug: 'new-york-united-states', label: 'New York, United States' },
];

export function AlertSettingsPage() {
  const [searchParams] = useSearchParams();
  const [subscriptions, setSubscriptions] = useState([]);
  const [slug, setSlug] = useState(searchParams.get('destination') || 'tokyo-japan');
  const [categories, setCategories] = useState(['WEATHER', 'DISASTER', 'HEALTH', 'POLITICAL']);
  const [minSeverity, setMinSeverity] = useState('MODERATE');
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [inAppEnabled, setInAppEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/subscriptions');
      setSubscriptions(data.subscriptions || []);
    } catch (err) {
      setError(err.message || 'Unable to load alert subscriptions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const toggleCategory = (cat) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (categories.length === 0) {
      setError('Select at least one risk category.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch(`/api/subscriptions/${encodeURIComponent(slug)}`, {
        method: 'PUT',
        body: JSON.stringify({
          categories,
          minSeverity,
          emailEnabled,
          inAppEnabled,
          active: true,
        }),
      });
      setMessage('Alert preferences saved.');
      await loadSubscriptions();
    } catch (err) {
      setError(err.message || 'Failed to save alert preferences');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/api/subscriptions/${id}`, { method: 'DELETE' });
      await loadSubscriptions();
    } catch (err) {
      setError(err.message || 'Failed to remove subscription');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
        <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">Alert Settings</h1>
        <p className="text-sm text-[#4A5568] dark:text-slate-300">
          Subscribe to destination alerts by hazard category, severity threshold, and delivery channel.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-[4px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 text-sm">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/60 border border-rose-400 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8 items-start">
        <form
          onSubmit={handleSave}
          className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-4"
        >
          <div className="flex items-center gap-2 font-extrabold text-base">
            <BellRing className="w-4 h-4 text-[#1D5FBF]" aria-hidden="true" />
            <h2>Configure Subscription</h2>
          </div>

          <div>
            <label htmlFor="sub-dest" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Destination
            </label>
            <select
              id="sub-dest"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
            >
              {DESTINATIONS.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-extrabold uppercase tracking-wider">Categories</legend>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <label
                  key={cat}
                  className="flex items-center gap-2 px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={categories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="sub-severity" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Minimum severity
            </label>
            <select
              id="sub-severity"
              value={minSeverity}
              onChange={(e) => setMinSeverity(e.target.value)}
              className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
            >
              <option value="LOW">Low and above</option>
              <option value="MODERATE">Moderate and High</option>
              <option value="HIGH">High only</option>
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={inAppEnabled}
                onChange={(e) => setInAppEnabled(e.target.checked)}
              />
              <span>In-app notifications centre</span>
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
              />
              <span>Email alerts (Brevo HTTP API)</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-extrabold text-sm"
          >
            {saving ? 'Saving...' : 'Save alert subscription'}
          </button>
        </form>

        <div className="space-y-4">
          {loading ? (
            <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-6 text-sm">
              Loading subscriptions...
            </div>
          ) : subscriptions.length === 0 ? (
            <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-6 text-sm text-[#4A5568] dark:text-slate-300">
              No active destination alert subscriptions yet.
            </div>
          ) : (
            <div className="border-2 border-[#14213D] dark:border-slate-600 rounded-[4px] bg-white dark:bg-[#1a2333] divide-y divide-slate-300 dark:divide-slate-700">
              {subscriptions.map((sub) => (
                <div key={sub.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-extrabold text-base">
                      {sub.destination.name}, {sub.destination.countryName}
                    </div>
                    <div className="text-xs text-[#4A5568] dark:text-slate-300">
                      Categories: <strong>{sub.categories.join(', ')}</strong> · Channels:{' '}
                      {[sub.inAppEnabled && 'In-app', sub.emailEnabled && 'Email'].filter(Boolean).join(' + ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge level={sub.minSeverity} size="sm" />
                    <button
                      type="button"
                      onClick={() => handleDelete(sub.id)}
                      aria-label={`Remove subscription for ${sub.destination.name}`}
                      className="p-2 rounded-[4px] border border-rose-300 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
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
