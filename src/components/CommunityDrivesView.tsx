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
          <h1 className="text-2xl font-bold text-[#0F1C16] sm:text-3xl dark:text-[#EFF5F2]">
            Community Clean-Up Drives & Challenges
          </h1>
          <p className="mt-1 text-sm text-[#66786F] dark:text-[#8EA398]">
            Join verified Zambian township clean-up events and track collective neighbourhood recycling targets.
          </p>
        </div>

        <div>
          <label htmlFor="comm-province" className="mb-1 block text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
            Filter by Province
          </label>
          <select
            id="comm-province"
            value={provinceFilter}
            onChange={(e) => setProvinceFilter(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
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
          <h2 className="text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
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
                  className="ui-panel-interactive p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#66786F] dark:text-[#8EA398]">
                        <span>
                          {drive.township}, {drive.district} · {drive.province} Province
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          {drive.date} ({drive.time})
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                        {drive.title}
                      </h3>

                      <p className="mt-1 flex items-start gap-1.5 text-xs text-[#52635A] dark:text-[#98ADA2]">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0C7448] dark:text-[#2FB377]" />
                        <span>Meeting Point: {drive.meetingPoint}</span>
                      </p>

                      <p className="mt-1.5 text-xs text-[#66786F] dark:text-[#8EA398]">
                        Focus:{' '}
                        {drive.focusCategories
                          .map((c) => getWasteCategoryInfo(c).name.replace(' Waste', ''))
                          .join(' · ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleJoinDrive(drive.id, drive.title)}
                      className={`inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:w-auto cursor-pointer ${
                        joined
                          ? 'border border-[#0C7448] bg-[#E8F4EE] text-[#0C7448] dark:border-[#2FB377] dark:bg-[#13291F] dark:text-[#5CD09A]'
                          : 'ui-btn-primary'
                      }`}
                    >
                      {joined && <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{joined ? 'Joined Drive (+50 pts)' : 'Join Clean-Up Drive'}</span>
                    </button>
                  </div>

                  {/* Drive Progress Bar */}
                  <div className="mt-5 border-t border-[#EFF3F0] pt-4 dark:border-[#1C2B24]">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#33443C] dark:text-[#B4C4BC]">
                        <Users className="h-3.5 w-3.5 text-[#B85D17] dark:text-[#E58E49]" />
                        <span className="font-mono-tabular">{volunteerTotal} volunteers confirmed</span>
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#0C7448] dark:text-[#2FB377]">
                        {drive.collectedSoFarKg.toLocaleString()} / {drive.targetKg.toLocaleString()} kg ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFF3F0] dark:bg-[#16231E]">
                      <div
                        className="h-full rounded-full bg-[#0C7448] transition-all duration-300 dark:bg-[#2FB377]"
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
          <div className="ui-panel p-6 lg:sticky lg:top-24">
            <div className="flex items-center gap-2">
              <Recycle className="h-4 w-4 text-[#0C7448] dark:text-[#2FB377]" />
              <h2 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                Township Recovery Standings
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
              Verified diversion totals from completed recyclable pickups.
            </p>

            {townshipLeaderboard.length === 0 ? (
              <p className="mt-5 rounded-xl bg-[#EFF3F0] p-4 text-xs text-[#66786F] dark:bg-[#16231E] dark:text-[#8EA398]">
                Complete a recyclable pickup to record your township on the standings board.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#EFF3F0] dark:divide-[#1C2B24]">
                {townshipLeaderboard.map((row, idx) => {
                  const isUserTownship =
                    Boolean(userTownship) &&
                    row.township.toLowerCase() === userTownship.toLowerCase();
                  return (
                    <div key={`${row.township}-${row.district}`} className="flex items-center justify-between py-3 text-xs">
                      <div>
                        <p className="font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                          <span className="font-mono-tabular text-[#86978E] dark:text-[#667C71]">0{idx + 1}. </span>
                          {row.township}
                          {isUserTownship ? ' (Your Area)' : ''}
                        </p>
                        <p className="mt-0.5 text-[#66786F] dark:text-[#8EA398]">
                          {row.district} · {row.pickups} verified {row.pickups === 1 ? 'pickup' : 'pickups'}
                        </p>
                      </div>
                      <span className="font-mono-tabular font-bold text-[#0C7448] dark:text-[#2FB377]">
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
