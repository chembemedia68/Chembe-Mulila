import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flag,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
  Truck,
} from 'lucide-react';
import { RECYCLING_CENTRES, WASTE_CATEGORIES, ZAMBIA_PROVINCES } from '../data/zambiaData';
import { DropOffReservation, WasteCategoryId } from '../types/iclean';
import {
  calculateDropOffPoints,
  filterRecyclingCentres,
  generateRefCode,
  getWasteCategoryInfo,
} from '../utils/wasteLogic';
import { generateUuid } from '../utils/supabaseDb';
import { InteractiveMap } from './InteractiveMap';

interface RecyclingCentresViewProps {
  favouriteIds: string[];
  centreRatings: Record<string, number>;
  dropOffReservations: DropOffReservation[];
  onToggleFavourite: (id: string) => void;
  onRateCentre: (id: string, rating: number) => void;
  onBookWithCategory: (category: WasteCategoryId) => void;
  onCreateDropOffReservation: (res: DropOffReservation) => void;
  onCheckInDropOff: (reservationId: string) => void;
  onCancelDropOff: (reservationId: string) => void;
}

export const RecyclingCentresView: React.FC<RecyclingCentresViewProps> = ({
  favouriteIds,
  centreRatings,
  dropOffReservations,
  onToggleFavourite,
  onRateCentre,
  onBookWithCategory,
  onCreateDropOffReservation,
  onCheckInDropOff,
  onCancelDropOff,
}) => {
  const [provinceFilter, setProvinceFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [townshipFilter, setTownshipFilter] = useState('All');
  const [materialFilter, setMaterialFilter] = useState<WasteCategoryId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedCentreId, setSelectedCentreId] = useState<string>(RECYCLING_CENTRES[0].id);

  const [directionsId, setDirectionsId] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [reportText, setReportText] = useState('');
  const [reportConfirmation, setReportConfirmation] = useState<string | null>(null);

  const [reserveOpenId, setReserveOpenId] = useState<string | null>(null);
  const [dropCategory, setDropCategory] = useState<WasteCategoryId>('plastic');
  const [dropWeightKg, setDropWeightKg] = useState<number>(12);
  const [dropDate, setDropDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dropWindow, setDropWindow] = useState('09:00 - 11:00');
  const [dropFeedback, setDropFeedback] = useState<string | null>(null);

  const filteredCentres = useMemo(
    () =>
      filterRecyclingCentres(RECYCLING_CENTRES, {
        province: provinceFilter,
        district: districtFilter,
        township: townshipFilter,
        material: materialFilter,
        query,
      }),
    [provinceFilter, districtFilter, townshipFilter, materialFilter, query]
  );

  const activeCentre =
    filteredCentres.find((c) => c.id === selectedCentreId) ?? filteredCentres[0] ?? null;

  const districtOptions = useMemo(() => {
    if (provinceFilter === 'All') {
      return Array.from(new Set(RECYCLING_CENTRES.map((c) => c.district)));
    }
    const found = ZAMBIA_PROVINCES.find((p) => p.province === provinceFilter);
    return found ? found.districts.map((d) => d.name) : [];
  }, [provinceFilter]);

  const townshipOptions = useMemo(() => {
    return Array.from(
      new Set(
        RECYCLING_CENTRES.filter(
          (c) =>
            (provinceFilter === 'All' || c.province === provinceFilter) &&
            (districtFilter === 'All' || c.district === districtFilter)
        ).map((c) => c.township)
      )
    );
  }, [provinceFilter, districtFilter]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          Recycling Centre Locator
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Search verified Zambian recycling hubs by province, district, township, or material.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-[#22342B] dark:bg-[#131E19]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search centre or road..."
            aria-label="Search recycling centres"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
          />
        </div>

        <select
          aria-label="Filter by province"
          value={provinceFilter}
          onChange={(e) => {
            setProvinceFilter(e.target.value);
            setDistrictFilter('All');
            setTownshipFilter('All');
          }}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
        >
          <option value="All">All Provinces</option>
          {ZAMBIA_PROVINCES.map((p) => (
            <option key={p.province} value={p.province}>
              {p.province}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by district"
          value={districtFilter}
          onChange={(e) => {
            setDistrictFilter(e.target.value);
            setTownshipFilter('All');
          }}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
        >
          <option value="All">All Districts</option>
          {districtOptions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by township"
          value={townshipFilter}
          onChange={(e) => setTownshipFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
        >
          <option value="All">All Townships</option>
          {townshipOptions.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by material type"
          value={materialFilter}
          onChange={(e) => setMaterialFilter(e.target.value as WasteCategoryId | 'all')}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
        >
          <option value="all">All Material Types</option>
          {WASTE_CATEGORIES.filter((w) => w.recyclable).map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      {/* Interactive Map + Active Centre Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <InteractiveMap
            mode="centres"
            centres={filteredCentres}
            selectedCentreId={activeCentre?.id ?? null}
            onSelectCentre={(id) => setSelectedCentreId(id)}
          />
        </div>

        <div className="lg:col-span-5">
          {activeCentre ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
              <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-[#22342B]">
                <img
                  src={activeCentre.photoUrl}
                  alt={activeCentre.name}
                  referrerPolicy="no-referrer"
                  className="h-44 w-full object-cover"
                />
              </div>

              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {activeCentre.township}, {activeCentre.district}
                    </span>
                    {activeCentre.verified && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0F7A4D] dark:text-emerald-400">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verified Hub
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {activeCentre.name}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavourite(activeCentre.id)}
                  aria-label={`Save ${activeCentre.name} to favourites`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-[#2A3F34] cursor-pointer"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      favouriteIds.includes(activeCentre.id)
                        ? 'fill-red-500 text-red-500'
                        : 'text-slate-400'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{activeCentre.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{activeCentre.operatingHours}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="font-mono-tabular">
                    {activeCentre.phone} · {activeCentre.email}
                  </span>
                </p>
              </div>

              <div className="mt-4 border-t border-slate-200 pt-3 dark:border-[#22342B]">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Accepted Materials
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {activeCentre.acceptedMaterials
                    .map((m) => getWasteCategoryInfo(m).name)
                    .join(' · ')}
                </p>

                <p className="mt-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Drop-Off Services
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {activeCentre.dropOffServices.join(' · ')}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-[#22342B]">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onRateCentre(activeCentre.id, s)}
                      aria-label={`Rate ${activeCentre.name} ${s} stars`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C2C24] cursor-pointer"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          s <= (centreRatings[activeCentre.id] ?? Math.round(activeCentre.rating))
                            ? 'fill-[#C2651A] text-[#C2651A]'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1 font-mono-tabular text-xs text-slate-500">
                    {activeCentre.rating} ({activeCentre.reviewCount})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setReportId(reportId === activeCentre.id ? null : activeCentre.id)
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Report incorrect info</span>
                </button>
              </div>

              {reportId === activeCentre.id && (
                <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2A3F34] dark:bg-[#0F1A15]">
                  <input
                    type="text"
                    value={reportText}
                    onChange={(e) => setReportText(e.target.value)}
                    placeholder="Specify wrong hours, phone, or accepted materials..."
                    className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-[#2A3F34] dark:bg-[#131E19]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!reportText.trim()) return;
                      setReportConfirmation(`Thank you—update request logged for ${activeCentre.name}.`);
                      setReportText('');
                      setReportId(null);
                    }}
                    className="min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white dark:bg-emerald-600 cursor-pointer"
                  >
                    Submit Correction
                  </button>
                </div>
              )}

              {reportConfirmation && (
                <p className="mt-2 text-xs font-medium text-[#0F7A4D] dark:text-emerald-400">
                  {reportConfirmation}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setDirectionsId(directionsId === activeCentre.id ? null : activeCentre.id)
                  }
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] dark:hover:bg-[#1C2C24] whitespace-nowrap cursor-pointer"
                >
                  <Navigation className="h-4 w-4 text-[#0F7A4D]" />
                  <span>Directions</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const firstMat = activeCentre.acceptedMaterials[0] ?? 'plastic';
                    setDropCategory(firstMat);
                    setReserveOpenId(reserveOpenId === activeCentre.id ? null : activeCentre.id);
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0F7A4D] bg-[#EAF4EE] px-3 text-xs font-semibold text-[#0F7A4D] hover:bg-[#DCEFE4] dark:border-emerald-400 dark:bg-[#193226] dark:text-emerald-300 whitespace-nowrap cursor-pointer"
                >
                  <CalendarClock className="h-4 w-4" />
                  <span>Reserve Drop-Off</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onBookWithCategory(activeCentre.acceptedMaterials[0] ?? 'plastic')
                  }
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F7A4D] px-3 text-xs font-semibold text-white hover:bg-[#0C643F] whitespace-nowrap sm:w-auto sm:flex-1 cursor-pointer"
                >
                  <Truck className="h-4 w-4" />
                  <span>Book Pickup</span>
                </button>
              </div>

              {reserveOpenId === activeCentre.id && (
                <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2A3F34] dark:bg-[#0F1A15]">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Reserve Weighbridge Drop-Off Slot · {activeCentre.name}
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="drop-mat" className="mb-1 block text-[11px] font-semibold">
                        Material Stream
                      </label>
                      <select
                        id="drop-mat"
                        value={dropCategory}
                        onChange={(e) => setDropCategory(e.target.value as WasteCategoryId)}
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-[#2A3F34] dark:bg-[#131E19]"
                      >
                        {activeCentre.acceptedMaterials.map((matId) => (
                          <option key={matId} value={matId}>
                            {getWasteCategoryInfo(matId).name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="drop-kg" className="mb-1 block text-[11px] font-semibold">
                        Estimated Weight (kg)
                      </label>
                      <input
                        id="drop-kg"
                        type="number"
                        min={1}
                        max={2000}
                        value={dropWeightKg}
                        onChange={(e) => setDropWeightKg(Number(e.target.value))}
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 font-mono-tabular text-xs dark:border-[#2A3F34] dark:bg-[#131E19]"
                      />
                    </div>
                    <div>
                      <label htmlFor="drop-date" className="mb-1 block text-[11px] font-semibold">
                        Arrival Date
                      </label>
                      <input
                        id="drop-date"
                        type="date"
                        value={dropDate}
                        onChange={(e) => setDropDate(e.target.value)}
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-[#2A3F34] dark:bg-[#131E19]"
                      />
                    </div>
                    <div>
                      <label htmlFor="drop-win" className="mb-1 block text-[11px] font-semibold">
                        Time Window
                      </label>
                      <select
                        id="drop-win"
                        value={dropWindow}
                        onChange={(e) => setDropWindow(e.target.value)}
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-[#2A3F34] dark:bg-[#131E19]"
                      >
                        <option value="08:00 - 10:00">08:00 - 10:00</option>
                        <option value="10:00 - 12:00">10:00 - 12:00</option>
                        <option value="14:00 - 16:00">14:00 - 16:00</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-mono-tabular text-xs font-semibold text-[#C2651A]">
                      Est. Credit: +{calculateDropOffPoints(dropCategory, dropWeightKg)} EcoPoints
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const safeKg = Math.max(1, Number(dropWeightKg) || 1);
                        const ref = generateRefCode('DROP');
                        onCreateDropOffReservation({
                          id: generateUuid(),
                          reference: ref,
                          centreId: activeCentre.id,
                          centreName: activeCentre.name,
                          category: dropCategory,
                          estimatedWeightKg: safeKg,
                          scheduledDate: dropDate,
                          timeWindow: dropWindow,
                          estimatedPoints: calculateDropOffPoints(dropCategory, safeKg),
                          status: 'Reserved',
                          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
                        });
                        setDropFeedback(
                          `Drop-off slot ${ref} reserved at ${activeCentre.name}.`
                        );
                        setReserveOpenId(null);
                      }}
                      className="min-h-[38px] rounded-lg bg-[#0F7A4D] px-4 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                    >
                      Confirm Drop-Off Slot
                    </button>
                  </div>
                </div>
              )}

              {directionsId === activeCentre.id && (
                <div className="mt-3 rounded-xl bg-[#EAF4EE] p-3 text-xs text-[#0F7A4D] dark:bg-[#193226] dark:text-emerald-300">
                  <p className="font-semibold">Route Guidance to {activeCentre.name}</p>
                  <p className="mt-1 font-mono-tabular">
                    GPS Destination: {activeCentre.lat.toFixed(4)}, {activeCentre.lng.toFixed(4)} ·
                    Head via {activeCentre.address}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-[#22342B] dark:bg-[#131E19]">
              <p className="text-sm font-semibold">No centres match your filters</p>
              <button
                type="button"
                onClick={() => {
                  setProvinceFilter('All');
                  setDistrictFilter('All');
                  setTownshipFilter('All');
                  setMaterialFilter('all');
                  setQuery('');
                }}
                className="mt-3 min-h-[40px] rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Directory Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredCentres.map((centre) => {
          const isFav = favouriteIds.includes(centre.id);
          return (
            <div
              key={centre.id}
              className={`rounded-2xl border p-5 transition-colors ${
                centre.id === activeCentre?.id
                  ? 'border-[#0F7A4D] bg-white dark:border-emerald-400 dark:bg-[#131E19]'
                  : 'border-slate-200 bg-white dark:border-[#22342B] dark:bg-[#131E19]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {centre.province} · {centre.district} · {centre.township}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {centre.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFavourite(centre.id)}
                  aria-label={`Favourite ${centre.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#1C2C24] cursor-pointer"
                >
                  <Heart
                    className={`h-4 w-4 ${isFav ? 'fill-red-500 text-red-500' : 'text-slate-400'}`}
                  />
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {centre.operatingHours}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Accepts:{' '}
                {centre.acceptedMaterials
                  .slice(0, 4)
                  .map((m) => getWasteCategoryInfo(m).name.replace(' Waste', ''))
                  .join(', ')}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#22342B]">
                <span className="font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {centre.rating}★ · {centre.verified ? 'Verified' : 'Partner'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCentreId(centre.id)}
                  className="text-xs font-semibold text-[#0F7A4D] hover:underline dark:text-emerald-400 cursor-pointer"
                >
                  Inspect Hub
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* My Drop-Off Slot Reservations */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              My Scheduled Drop-Off Slots ({dropOffReservations.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Present your weighbridge reference at the recycling centre gate for instant EcoPoints credit.
            </p>
          </div>
          {dropFeedback && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400"
            >
              <CheckCircle2 className="h-4 w-4" />
              {dropFeedback}
            </span>
          )}
        </div>

        {dropOffReservations.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            No drop-off reservations yet. Select a recycling hub above and click Reserve Drop-Off.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-[#22342B]">
            {dropOffReservations.map((res) => (
              <div
                key={res.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {res.reference} · {res.status} · +{res.estimatedPoints} pts
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                    {res.centreName} — {getWasteCategoryInfo(res.category).name} ({res.estimatedWeightKg} kg)
                  </p>
                  <p className="mt-0.5 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    {res.scheduledDate} · {res.timeWindow}
                  </p>
                </div>

                {res.status === 'Reserved' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onCheckInDropOff(res.id);
                        setDropFeedback(
                          `Checked in ${res.reference} at weighbridge (+${res.estimatedPoints} EcoPoints credited).`
                        );
                      }}
                      className="min-h-[38px] rounded-xl bg-[#0F7A4D] px-3.5 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                    >
                      Check In Drop-Off
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelDropOff(res.id)}
                      className="min-h-[38px] rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
