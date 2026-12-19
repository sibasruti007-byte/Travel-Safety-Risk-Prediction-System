import { useState } from 'react';
import { Flag } from 'lucide-react';
import { apiFetch } from '../api/client.js';

export function ReportIssuePage() {
  const [destinationSlug, setDestinationSlug] = useState('tokyo-japan');
  const [category, setCategory] = useState('WEATHER');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          destinationSlug: destinationSlug || undefined,
          category: category || undefined,
          subject,
          description,
        }),
      });
      setSuccess('Your report has been logged for admin review. Thank you for helping keep SafeWay accurate.');
      setSubject('');
      setDescription('');
    } catch (err) {
      setError(err.message || 'Unable to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border-2 border-[#14213D] dark:border-slate-600 p-6 sm:p-8 space-y-6">
        <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
          <h1 className="text-2xl font-extrabold text-[#14213D] dark:text-white">Report an Issue</h1>
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            Report an outdated advisory, incorrect emergency number, or local hazard requiring admin review.
          </p>
        </div>

        {success && (
          <div className="p-3 rounded-[4px] bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400 text-sm">
            {success}
          </div>
        )}
        {error && (
          <div role="alert" className="p-3 rounded-[4px] bg-rose-50 dark:bg-rose-950/60 border border-rose-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="report-dest" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                Destination
              </label>
              <select
                id="report-dest"
                value={destinationSlug}
                onChange={(e) => setDestinationSlug(e.target.value)}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              >
                <option value="tokyo-japan">Tokyo, Japan</option>
                <option value="lisbon-portugal">Lisbon, Portugal</option>
                <option value="reykjavik-iceland">Reykjavik, Iceland</option>
                <option value="london-united-kingdom">London, UK</option>
                <option value="bangkok-thailand">Bangkok, Thailand</option>
                <option value="new-york-united-states">New York, USA</option>
                <option value="">Other / General</option>
              </select>
            </div>
            <div>
              <label htmlFor="report-cat" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                id="report-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
              >
                <option value="WEATHER">Weather</option>
                <option value="DISASTER">Disasters</option>
                <option value="HEALTH">Health</option>
                <option value="POLITICAL">Political / Safety</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="report-subject" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Subject
            </label>
            <input
              id="report-subject"
              type="text"
              required
              minLength={4}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of the discrepancy or hazard"
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
            />
          </div>

          <div>
            <label htmlFor="report-desc" className="block text-xs font-extrabold uppercase tracking-wider mb-1">
              Details &amp; Official Reference
            </label>
            <textarea
              id="report-desc"
              rows={4}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what is inaccurate or changed and include any official source URL."
              className="w-full px-3.5 py-2.5 rounded-[4px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#111827] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-extrabold text-sm"
          >
            <Flag className="w-4 h-4" aria-hidden="true" />
            {submitting ? 'Submitting...' : 'Submit report'}
          </button>
        </form>
      </div>
    </div>
  );
}
