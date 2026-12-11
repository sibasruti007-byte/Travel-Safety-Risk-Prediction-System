import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t-2 border-[#14213D] dark:border-slate-700 bg-white dark:bg-[#111827] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#4A5568] dark:text-slate-400">
        <div className="space-y-1">
          <p className="font-bold text-[#14213D] dark:text-white uppercase tracking-wide">
            SafeWay Travel Risk Advisory
          </p>
          <p>Sources: Open-Meteo, GDACS, USGS Earthquakes, US Department of State, WHO Disease Outbreak News.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-semibold text-[#14213D] dark:text-slate-200">
          <Link to="/search" className="hover:text-[#1D5FBF] dark:hover:text-blue-400">
            Destination search
          </Link>
          <Link to="/login" className="hover:text-[#1D5FBF] dark:hover:text-blue-400">
            Login
          </Link>
          <Link to="/register" className="hover:text-[#1D5FBF] dark:hover:text-blue-400">
            Register
          </Link>
        </div>
      </div>
    </footer>
  );
}
