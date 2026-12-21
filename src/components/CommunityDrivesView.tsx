import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Recycle, Users } from 'lucide-react';
import { COMMUNITY_DRIVES, ZAMBIA_PROVINCES } from '../data/zambiaData';
import { PickupBooking } from '../types/iclean';
import { getWasteCategoryInfo } from '../utils/wasteLogic';

interface CommunityDrivesViewProps {
  joinedDriveIds: string[];
  userTownship: string;
  bookings?: PickupBooking[];
  onToggleJoinDrive: (driveId: string, driveTitle: string) => void;
}

export const CommunityDrivesView: React.FC<CommunityDrivesViewProps> = ({
  joinedDriveIds,
  userTownship,
  bookings = [],
  onToggleJoinDrive,
}) => {
  const [provinceFilter, setProvinceFilter] = useState('All');

  const drives = useMemo(() => {
    if (provinceFilter === 'All') return COMMUNITY_DRIVES;
    return COMMUNITY_DRIVES.filter((d) => d.province === provinceFilter);
  }, [provinceFilter]);

  const townshipLeaderboard = useMemo(() => {
    const map = new Map<string, { township: string; district: string; divertedKg: number; pickups: number }>();
    for (const b of bookings) {
      if (b.status !== 'Completed') continue;
      if (!getWasteCategoryInfo(b.category).recyclable) continue;
      const key = `${b.township.toLowerCase()}__${b.district.toLowerCase()}`;
      const existing = map.get(key) ?? {
        township: b.township || b.district,
        district: b.district,
        divertedKg: 0,
        pickups: 0,
      };
      existing.divertedKg += b.verifiedWeightKg ?? b.estimatedWeightKg;
      existing.pickups += 1;
      map.set(key, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.divertedKg - a.divertedKg);
  }, [bookings]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Community Clean-Up Drives & Challenges
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Join verified Zambian township clean-up events and track collective neighbourhood recycling targets.
          </p>
        </div>

        <div>
          <label htmlFor="comm-province" className="mb-1 block text-xs font-semibold">
            Filter by Province
          </label>
          <select
            id="comm-province"
            value={provinceFilter}
            onChange={(e) => setProvinceFilter(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
          >
            <option value="All">All Provinces</option>
            {ZAMBIA_PROVINCES.map((p) => (
              <option key={p.province} value={p.province}>
                {p.province}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Clean-up Events */}
        <section className="lg:col-span-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Upcoming Provincial Clean-Up Drives ({drives.length})
          </h2>

          <div className="space-y-4">
            {drives.map((drive) => {
              const joined = joinedDriveIds.includes(drive.id);
              const volunteerTotal = drive.volunteersCount + (joined ? 1 : 0);
              const pct = Math.min(
                100,
                Math.round((drive.collectedSoFarKg / drive.targetKg) * 100)
              );

              return (
                <div
                  key={drive.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {drive.township}, {drive.district} · {drive.province} Province
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          {drive.date} ({drive.time})
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                        {drive.title}
                      </h3>

                      <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F7A4D]" />
                        <span>Meeting Point: {drive.meetingPoint}</span>
                      </p>

                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Focus:{' '}
                        {drive.focusCategories
                          .map((c) => getWasteCategoryInfo(c).name.replace(' Waste', ''))
                          .join(' · ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleJoinDrive(drive.id, drive.title)}
                      className={`inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:w-auto cursor-pointer ${
                        joined
                          ? 'border border-[#0F7A4D] bg-[#EAF4EE] text-[#0F7A4D] dark:border-emerald-400 dark:bg-[#193226] dark:text-emerald-300'
                          : 'bg-[#0F7A4D] text-white hover:bg-[#0C643F]'
                      }`}
                    >
                      {joined && <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{joined ? 'Joined Drive (+50 pts)' : 'Join Clean-Up Drive'}</span>
                    </button>
                  </div>

                  {/* Drive Progress Bar */}
                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-[#22342B]">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                        <Users className="h-3.5 w-3.5 text-[#C2651A]" />
                        <span className="font-mono-tabular">{volunteerTotal} volunteers confirmed</span>
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#0F7A4D] dark:text-emerald-400">
                        {drive.collectedSoFarKg.toLocaleString()} / {drive.targetKg.toLocaleString()} kg ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0F1A15]">
                      <div
                        className="h-full rounded-full bg-[#0F7A4D] dark:bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Township Monthly Diversion Standings */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <Recycle className="h-4 w-4 text-[#0F7A4D]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Township Recovery Standings
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Verified diversion totals from completed recyclable pickups.
            </p>

            {townshipLeaderboard.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Complete a recyclable pickup to record your township on the standings board.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#22342B]">
                {townshipLeaderboard.map((row, idx) => {
                  const isUserTownship =
                    Boolean(userTownship) &&
                    row.township.toLowerCase() === userTownship.toLowerCase();
                  return (
                    <div key={`${row.township}-${row.district}`} className="flex items-center justify-between py-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          <span className="font-mono-tabular text-slate-400">0{idx + 1}. </span>
                          {row.township}
                          {isUserTownship ? ' (Your Area)' : ''}
                        </p>
                        <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {row.district} · {row.pickups} verified {row.pickups === 1 ? 'pickup' : 'pickups'}
                        </p>
                      </div>
                      <span className="font-mono-tabular font-bold text-[#0F7A4D] dark:text-emerald-400">
                        {row.divertedKg.toLocaleString()} kg
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
