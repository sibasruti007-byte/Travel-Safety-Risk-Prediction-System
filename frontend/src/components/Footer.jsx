import { AlertTriangle } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1B] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100 text-xs sm:text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Advisory Disclaimer:</strong> Risk scores and alerts are advisory summaries compiled from public
            sources using transparent rule-based scoring and weather forecasts. Always confirm current entry and safety
            conditions with official national authorities and embassies before traveling.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span>SafeWay — Travel Safety Risk Prediction System</span>
          <span>Data provenance: Open-Meteo, GDACS, USGS, US State Dept, WHO DON</span>
        </div>
      </div>
    </footer>
  );
}
