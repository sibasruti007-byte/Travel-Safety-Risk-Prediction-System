import { useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { RiskBadge } from './RiskBadge.jsx';

function projectOffset(destLat, destLon, evLat, evLon, radiusKm = 400) {
  const latScaleKm = 111.32;
  const lonScaleKm = 111.32 * Math.max(0.2, Math.cos((destLat * Math.PI) / 180));
  const dxKm = (evLon - destLon) * lonScaleKm;
  const dyKm = (destLat - evLat) * latScaleKm;
  const maxHalf = 110;
  const x = 160 + (dxKm / radiusKm) * maxHalf;
  const y = 130 + (dyKm / radiusKm) * maxHalf;
  return {
    x: Math.min(295, Math.max(25, x)),
    y: Math.min(235, Math.max(25, y)),
  };
}

const SEVERITY_FILL = {
  LOW: '#059669',
  MODERATE: '#d97706',
  HIGH: '#e11d48',
  UNKNOWN: '#64748b',
};

export function RiskSectorMap({ destination, alerts = [] }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const mappedAlerts = alerts.filter(
    (a) =>
      a.latitude !== null &&
      a.latitude !== undefined &&
      a.longitude !== null &&
      a.longitude !== undefined
  );
  const activeEvent = mappedAlerts[selectedIdx] || null;

  const osmUrl = `https://www.openstreetmap.org/?mlat=${destination.latitude}&mlon=${destination.longitude}#map=8/${destination.latitude}/${destination.longitude}`;

  return (
    <div className="rounded-[4px] border-2 border-[#14213D] dark:border-slate-600 bg-white dark:bg-[#1a2333] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#1D5FBF] dark:text-blue-400" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[#14213D] dark:text-white">
            Hazard Monitoring Sector (350 km)
          </h2>
        </div>
        <a
          href={osmUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1D5FBF] dark:text-blue-400 hover:underline"
        >
          <span>OpenStreetMap</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>

      <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-[#F7F9F8] dark:bg-[#111827] overflow-hidden">
        <svg
          viewBox="0 0 320 260"
          className="w-full h-56 sm:h-64 block"
          role="img"
          aria-label={`350 km hazard monitoring sector centered on ${destination.name}`}
        >
          <line x1="160" y1="12" x2="160" y2="248" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="16" y1="130" x2="304" y2="130" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />

          <circle cx="160" cy="130" r="96" fill="none" stroke="#1D5FBF" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="160" cy="130" r="48" fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 3" />

          <text x="160" y="22" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4A5568">
            N · 350 km
          </text>
          <text x="160" y="252" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4A5568">
            S
          </text>
          <text x="294" y="126" textAnchor="end" fontSize="10" fontWeight="700" fill="#4A5568">
            E
          </text>
          <text x="26" y="126" textAnchor="start" fontSize="10" fontWeight="700" fill="#4A5568">
            W
          </text>

          <rect x="153" y="123" width="14" height="14" rx="2" fill="#FFC629" stroke="#14213D" strokeWidth="2" />
          <text x="160" y="152" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1D5FBF">
            {destination.name} ({destination.isoCode})
          </text>

          {mappedAlerts.map((ev, idx) => {
            const { x, y } = projectOffset(
              destination.latitude,
              destination.longitude,
              ev.latitude,
              ev.longitude
            );
            const isSelected = idx === selectedIdx;
            return (
              <g
                key={ev.externalId || idx}
                onClick={() => setSelectedIdx(idx)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 7 : 5}
                  fill={SEVERITY_FILL[ev.severity] || SEVERITY_FILL.UNKNOWN}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {activeEvent ? (
        <div className="rounded-[4px] border border-slate-300 dark:border-slate-700 bg-[#F7F9F8] dark:bg-[#111827] p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <RiskBadge level={activeEvent.severity} size="sm" />
            <span className="font-bold text-[#4A5568] dark:text-slate-400">
              {mappedAlerts.length} geo-located event(s)
            </span>
          </div>
          <div className="font-bold text-sm text-[#14213D] dark:text-white">{activeEvent.title}</div>
          <div className="text-[#4A5568] dark:text-slate-300">
            Coordinates: {activeEvent.latitude.toFixed(2)}, {activeEvent.longitude.toFixed(2)}
          </div>
        </div>
      ) : (
        <p className="text-xs text-[#4A5568] dark:text-slate-300">
          No geo-located disaster or earthquake alerts plotted within the 350 km sector ({destination.latitude.toFixed(2)},{' '}
          {destination.longitude.toFixed(2)}).
        </p>
      )}
    </div>
  );
}
