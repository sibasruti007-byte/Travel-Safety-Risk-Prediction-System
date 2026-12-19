import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Phone, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api/client.js';

const HUBS = [
  { slug: 'tokyo-japan', label: 'Tokyo, Japan' },
  { slug: 'lisbon-portugal', label: 'Lisbon, Portugal' },
  { slug: 'reykjavik-iceland', label: 'Reykjavik, Iceland' },
  { slug: 'london-united-kingdom', label: 'London, United Kingdom' },
  { slug: 'bangkok-thailand', label: 'Bangkok, Thailand' },
  { slug: 'new-york-united-states', label: 'New York, United States' },
];

export function SafetyGuidePage() {
  const [slug, setSlug] = useState('tokyo-japan');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch(`/api/destinations/${encodeURIComponent(slug)}/safety`)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => {
        if (active) setDetail(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
        <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">
          Safety Checklists &amp; Emergency Contacts
        </h1>
        <p className="text-sm text-[#4A5568] dark:text-slate-300">
          Verified local emergency dispatch numbers, embassy guidance, and pre-departure checklists from official
          government sources.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {HUBS.map((h) => (
          <button
            key={h.slug}
            type="button"
            onClick={() => setSlug(h.slug)}
            className={`px-3.5 py-2 rounded-[4px] border text-xs font-extrabold ${
              slug === h.slug
                ? 'bg-[#FFC629] text-[#14213D] border-[#14213D]'
                : 'bg-white dark:bg-[#1a2333] border-slate-300 dark:border-slate-600'
            }`}
          >
            {h.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-6 text-sm">
          Loading verified destination contacts...
        </div>
      ) : detail ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-4">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <Phone className="w-4 h-4 text-[#1D5FBF]" aria-hidden="true" />
              <h2>
                {detail.destination.name}, {detail.destination.countryName}
              </h2>
            </div>

            {detail.safety?.emergencyContacts?.contacts?.length > 0 && (
              <ul className="space-y-2 text-sm">
                {detail.safety.emergencyContacts.contacts.map((c) => (
                  <li
                    key={c.label}
                    className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2"
                  >
                    <span>{c.label}</span>
                    <strong className="font-mono text-base">{c.number}</strong>
                  </li>
                ))}
              </ul>
            )}

            {detail.safety?.stateDeptCountryInfo?.safetyNotes && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300 leading-relaxed">
                <strong>US State Dept Safety Brief:</strong> {detail.safety.stateDeptCountryInfo.safetyNotes}
              </p>
            )}

            {detail.safety?.stateDeptCountryInfo?.embassyInfo && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300 leading-relaxed">
                <strong>Embassy &amp; Consulates:</strong> {detail.safety.stateDeptCountryInfo.embassyInfo}
              </p>
            )}

            {detail.safety?.emergencyContacts?.sourceUrl && (
              <a
                href={detail.safety.emergencyContacts.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline"
              >
                <span>{detail.safety.emergencyContacts.sourceName}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-4">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <ShieldCheck className="w-4 h-4 text-[#1D5FBF]" aria-hidden="true" />
              <h2>Pre-Departure Checklist</h2>
            </div>

            <ul className="list-disc pl-5 space-y-2 text-sm text-[#14213D] dark:text-slate-200">
              {(detail.safety?.safetyChecklist || []).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>

            {detail.safety?.stateDeptCountryInfo?.healthNotes && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300 leading-relaxed">
                <strong>Health &amp; Medical Brief:</strong> {detail.safety.stateDeptCountryInfo.healthNotes}
              </p>
            )}

            {detail.safety?.stateDeptCountryInfo?.entryExit && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300 leading-relaxed">
                <strong>Entry &amp; Exit Rules:</strong> {detail.safety.stateDeptCountryInfo.entryExit}
              </p>
            )}

            {detail.safety?.stateDeptCountryInfo?.localLaws && (
              <p className="text-xs text-[#4A5568] dark:text-slate-300 leading-relaxed">
                <strong>Local Laws &amp; Circumstances:</strong> {detail.safety.stateDeptCountryInfo.localLaws}
              </p>
            )}

            <Link
              to={`/destinations/${detail.destination.slug}`}
              className="inline-block px-4 py-2 rounded-[4px] bg-[#FFC629] text-[#14213D] border border-[#14213D] font-bold text-xs"
            >
              Open full risk dashboard
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-[4px] border border-slate-300 p-6 text-sm">
          Unable to load destination safety details right now.
        </div>
      )}
    </div>
  );
}
