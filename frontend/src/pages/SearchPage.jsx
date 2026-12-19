import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiFetch } from '../api/client.js';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');
    apiFetch(`/api/destinations/search?q=${encodeURIComponent(q.trim())}`)
      .then((data) => {
        if (active) setResults(data.results || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Search failed');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length >= 2) {
      setSearchParams({ q: trimmed });
    }
  };

  const openDestination = (item) => {
    const params = new URLSearchParams({
      name: item.name,
      country: item.countryName,
      iso: item.isoCode || '',
      lat: String(item.latitude),
      lon: String(item.longitude),
    });
    if (item.admin1) params.set('admin1', item.admin1);
    if (item.timezone) params.set('tz', item.timezone);
    navigate(`/destinations/${item.slug}?${params.toString()}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
        <h1 className="text-3xl font-extrabold text-[#14213D] dark:text-white">Search destinations</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#4A5568] dark:text-slate-300">
            Look up any country, state, or city to inspect live weather, disasters, health notices, and government advisories.
          </p>
          <Link to="/explore" className="text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400 hover:underline">
            Browse all 250 countries, states &amp; cities
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <label htmlFor="page-search-input" className="sr-only">
          Destination name
        </label>
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#4A5568] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="page-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city or country (e.g. Paris, Bangkok, Lima)"
            className="w-full h-12 pl-10 pr-4 rounded-[4px] border-2 border-[#14213D] dark:border-slate-500 bg-white dark:bg-[#1a2333] text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#1D5FBF]"
          />
        </div>
        <button
          type="submit"
          className="h-12 px-6 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border-2 border-[#14213D] font-extrabold text-sm uppercase tracking-wide"
        >
          Check risks
        </button>
      </form>

      {error && (
        <div role="alert" className="p-3 rounded-[4px] border border-rose-400 bg-rose-50 text-rose-900 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm font-semibold text-[#4A5568] dark:text-slate-300">Searching destinations...</p>
      ) : results.length > 0 ? (
        <div className="border border-slate-300 dark:border-slate-700 rounded-[4px] bg-white dark:bg-[#1a2333] divide-y divide-slate-200 dark:divide-slate-700">
          {results.map((item) => (
            <button
              key={`${item.slug}-${item.latitude}`}
              type="button"
              onClick={() => openDestination(item)}
              className="w-full px-4 py-3.5 text-left hover:bg-[#EDF2F5] dark:hover:bg-[#232f44] flex items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 font-bold text-base text-[#14213D] dark:text-white">
                  <span>
                    {item.name}
                    {item.admin1 && item.admin1.toLowerCase() !== item.name.toLowerCase()
                      ? `, ${item.admin1}`
                      : ''}
                    {item.countryName && item.countryName.toLowerCase() !== item.name.toLowerCase()
                      ? `, ${item.countryName}`
                      : ''}
                  </span>
                  {item.kind && (
                    <span className="px-1.5 py-0.5 rounded-[4px] border border-slate-300 dark:border-slate-600 text-[10px] font-extrabold uppercase tracking-wider">
                      {item.kind}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#4A5568] dark:text-slate-400">
                  {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                </div>
              </div>
              <span className="px-2 py-1 rounded-[4px] bg-[#14213D] text-[#FFC629] text-xs font-extrabold">
                {item.isoCode || 'OPEN'}
              </span>
            </button>
          ))}
        </div>
      ) : query.trim().length >= 2 ? (
        <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1a2333] p-5 text-sm text-[#4A5568] dark:text-slate-300">
          No matching destinations found for &ldquo;{query}&rdquo;. Try another city or country name, or{' '}
          <Link to="/" className="font-bold text-[#1D5FBF] underline">
            return to the departures board
          </Link>
          .
        </div>
      ) : null}
    </div>
  );
}
