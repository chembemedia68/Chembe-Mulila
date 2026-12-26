import React, { useState } from 'react';
import { LocateFixed, MapPin, Navigation, Truck, ZoomIn, ZoomOut } from 'lucide-react';
import { PickupStatus, RecyclingCentre } from '../types/iclean';

interface TrackingMapProps {
  mode: 'tracking';
  householdLabel: string;
  collectorName: string;
  vehicleReg: string;
  status: PickupStatus;
  etaMinutes: number;
  lat: number;
  lng: number;
}

interface CentresMapProps {
  mode: 'centres';
  centres: RecyclingCentre[];
  selectedCentreId: string | null;
  onSelectCentre: (id: string) => void;
}

interface PickerMapProps {
  mode: 'picker';
  lat: number;
  lng: number;
  locationLabel: string;
  onPickLocation: (lat: number, lng: number) => void;
}

type InteractiveMapProps = TrackingMapProps | CentresMapProps | PickerMapProps;

export const InteractiveMap: React.FC<InteractiveMapProps> = (props) => {
  const [zoom, setZoom] = useState(1);

  const handleZoomIn = () => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))));

  const progressRatio = (() => {
    if (props.mode !== 'tracking') return 0.5;
    switch (props.status) {
      case 'Pending':
      case 'Confirmed':
        return 0.12;
      case 'Assigned':
        return 0.28;
      case 'En Route':
        return 0.62;
      case 'Arrived':
      case 'Collecting':
      case 'Completed':
        return 0.94;
      default:
        return 0.2;
    }
  })();

  // Interpolate collector along route from (22, 74) to (74, 34)
  const truckX = 22 + (74 - 22) * progressRatio;
  const truckY = 74 + (34 - 74) * progressRatio;

  return (
    <div
      data-testid={`interactive-map-${props.mode}`}
      className="relative w-full overflow-hidden rounded-2xl border border-[#DFE6E1] bg-[#E8F1EB] shadow-sm dark:border-[#203129] dark:bg-[#0D1612]"
    >
      <div className="relative h-72 sm:h-80 w-full select-none overflow-hidden">
        <div
          className="h-full w-full transition-transform duration-200 ease-out"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full"
            aria-label="Zambia district interactive map"
          >
            {/* District land blocks */}
            <rect x="0" y="0" width="100" height="100" className="fill-[#E4EFE7] dark:fill-[#0F1B15]" />
            <path
              d="M0,18 L42,14 L65,24 L100,19 L100,45 L72,49 L40,42 L0,48 Z"
              className="fill-[#DCE9E0] dark:fill-[#14241C]"
            />
            <path
              d="M0,62 L35,58 L68,66 L100,60 L100,90 L55,94 L20,88 L0,92 Z"
              className="fill-[#D7E6DC] dark:fill-[#13211A]"
            />

            {/* Arterial Zambian roads (Great East, Independence, Cairo, Kafue Rd grid) */}
            <g className="stroke-white/90 dark:stroke-[#23382D]" strokeLinecap="round">
              <line x1="0" y1="30" x2="100" y2="26" strokeWidth="1.8" />
              <line x1="0" y1="56" x2="100" y2="52" strokeWidth="2.1" />
              <line x1="0" y1="80" x2="100" y2="78" strokeWidth="1.5" />
              <line x1="22" y1="0" x2="26" y2="100" strokeWidth="1.6" />
              <line x1="52" y1="0" x2="48" y2="100" strokeWidth="2.0" />
              <line x1="78" y1="0" x2="82" y2="100" strokeWidth="1.5" />
            </g>

            {/* Secondary street grid */}
            <g className="stroke-white/55 dark:stroke-[#1C2D24]" strokeWidth="0.7">
              <line x1="10" y1="12" x2="90" y2="12" />
              <line x1="10" y1="42" x2="90" y2="40" />
              <line x1="12" y1="68" x2="92" y2="68" />
              <line x1="36" y1="5" x2="36" y2="95" />
              <line x1="65" y1="5" x2="65" y2="95" />
            </g>

            {/* Tracking route polyline */}
            {props.mode === 'tracking' && (
              <g>
                <line
                  x1="22"
                  y1="74"
                  x2="74"
                  y2="34"
                  stroke="#0C7448"
                  strokeWidth="1.6"
                  strokeDasharray="2.5 1.8"
                />
                <circle cx="22" cy="74" r="2.2" fill="#66786F" />
                <circle cx="74" cy="34" r="3.6" fill="#B85D17" opacity="0.22" />
                <circle cx="74" cy="34" r="1.8" fill="#B85D17" />
              </g>
            )}
          </svg>

          {/* Road name labels */}
          <span className="pointer-events-none absolute left-4 top-[24%] text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Great East Rd
          </span>
          <span className="pointer-events-none absolute right-5 top-[50%] text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Independence Ave
          </span>

          {/* Tracking Markers */}
          {props.mode === 'tracking' && (
            <>
              <div
                style={{ left: '74%', top: '34%' }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-sm dark:border-[#2A3F34] dark:bg-[#16241D] dark:text-slate-100">
                  <MapPin className="h-3.5 w-3.5 text-[#C2651A]" />
                  <span className="max-w-[140px] truncate">{props.householdLabel}</span>
                </div>
              </div>

              <div
                style={{ left: `${truckX}%`, top: `${truckY}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
              >
                <div className="flex items-center gap-1.5 rounded-lg bg-[#0F7A4D] px-2.5 py-1.5 text-xs font-semibold text-white shadow-md">
                  <Truck className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">{props.vehicleReg}</span>
                </div>
              </div>
            </>
          )}

          {/* Recycling Centre Pins */}
          {props.mode === 'centres' &&
            props.centres.map((c) => {
              const isSelected = c.id === props.selectedCentreId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => props.onSelectCentre(c.id)}
                  style={{ left: `${c.mapX}%`, top: `${c.mapY}%` }}
                  aria-label={`Select ${c.name}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold shadow-sm transition-transform cursor-pointer ${
                    isSelected
                      ? 'z-20 scale-105 bg-[#0F7A4D] text-white ring-2 ring-white dark:ring-[#0B120F]'
                      : 'z-10 border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#16241D] dark:text-slate-100'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-[120px] truncate">{c.township}</span>
                </button>
              );
            })}

          {/* Interactive GPS Picker */}
          {props.mode === 'picker' && (
            <button
              type="button"
              onClick={() => {
                const jitterLat = Number((props.lat + (Math.random() - 0.5) * 0.006).toFixed(4));
                const jitterLng = Number((props.lng + (Math.random() - 0.5) * 0.006).toFixed(4));
                props.onPickLocation(jitterLat, jitterLng);
              }}
              style={{ left: '52%', top: '48%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-lg bg-[#0F7A4D] px-3 py-1.5 text-xs font-semibold text-white shadow-md cursor-pointer"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">{props.locationLabel}</span>
            </button>
          )}
        </div>

        {/* Map Controls */}
        <div className="absolute right-3 top-3 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#16241D]/95 dark:text-slate-200 cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out map"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#16241D]/95 dark:text-slate-200 cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom coordinate telemetry strip */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DFE6E1]/90 bg-white/95 px-3.5 py-2.5 text-xs text-[#33443C] shadow-sm backdrop-blur-md dark:border-[#203129] dark:bg-[#111B17]/95 dark:text-[#BFD0C7]">
          {props.mode === 'tracking' && (
            <>
              <div className="flex items-center gap-2 font-medium">
                <Navigation className="h-3.5 w-3.5 text-[#0F7A4D] dark:text-emerald-400" />
                <span>
                  {props.collectorName} · {props.status}
                </span>
              </div>
              <span className="font-mono-tabular text-slate-600 dark:text-slate-400">
                ETA {props.etaMinutes} min · {props.lat.toFixed(4)}, {props.lng.toFixed(4)}
              </span>
            </>
          )}
          {props.mode === 'centres' && (
            <>
              <span className="font-medium">
                Showing {props.centres.length} recycling {props.centres.length === 1 ? 'hub' : 'hubs'} in Zambia
              </span>
              <span className="text-slate-500 dark:text-slate-400">Tap any pin to inspect materials</span>
            </>
          )}
          {props.mode === 'picker' && (
            <>
              <span className="font-mono-tabular font-medium">
                GPS: {props.lat.toFixed(4)}, {props.lng.toFixed(4)}
              </span>
              <button
                type="button"
                onClick={() => {
                  const jitterLat = Number((-15.4167 + (Math.random() - 0.5) * 0.015).toFixed(4));
                  const jitterLng = Number((28.318 + (Math.random() - 0.5) * 0.015).toFixed(4));
                  props.onPickLocation(jitterLat, jitterLng);
                }}
                className="font-semibold text-[#0F7A4D] hover:underline dark:text-emerald-400 cursor-pointer"
              >
                Re-calibrate GPS
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
