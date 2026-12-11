import { Link, useParams, useSearchParams } from 'react-router-dom';
import { RiskBadge } from '../components/RiskBadge.jsx';

export function DestinationStatusPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const title = slug
    ? slug
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(', ')
    : query
      ? `Search: ${query}`
      : 'Destination Search';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="rounded-[4px] bg-white dark:bg-[#1a2333] border-2 border-[#14213D] dark:border-slate-600 p-6 sm:p-8 space-y-4">
        <div className="border-l-4 border-[#FFC629] pl-3 space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#1D5FBF] dark:text-blue-400">
            Destination Risk Status
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#14213D] dark:text-white">{title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <RiskBadge level="UNKNOWN" labelOverride="Not available yet" />
          <span className="text-sm text-[#4A5568] dark:text-slate-300">
            Live weather, disaster, health, and government advisory feeds are not connected yet for this destination.
          </span>
        </div>

        <div className="pt-2">
          <Link
            to="/"
            className="inline-block px-4 py-2 rounded-[4px] bg-[#FFC629] hover:bg-[#eab31c] text-[#14213D] border border-[#14213D] font-bold text-sm"
          >
            Back to departure board
          </Link>
        </div>
      </div>
    </div>
  );
}
