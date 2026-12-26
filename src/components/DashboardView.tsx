import React from 'react';
import {
  Award,
  BookOpen,
  CalendarClock,
  ChevronRight,
  FileBadge2,
  Leaf,
  MapPin,
  Megaphone,
  Navigation,
  PlusCircle,
  Recycle,
  Scale,
  Truck,
} from 'lucide-react';
import {
  ASSETS,
  ENVIRONMENTAL_TIPS,
  I18N_STRINGS,
  SERVICE_ANNOUNCEMENTS,
} from '../data/zambiaData';
import { AppTab, PickupBooking, UserProfile } from '../types/iclean';
import {
  computeEnvironmentalImpactSummary,
  getRewardLevel,
  getWasteCategoryInfo,
} from '../utils/wasteLogic';
import { SignedImage } from './SignedImage';
import { WasteTrendChart } from './WasteTrendChart';

interface DashboardViewProps {
  user: UserProfile;
  bookings: PickupBooking[];
  onNavigate: (tab: AppTab) => void;
  onTrackBooking: (bookingId: string) => void;
  onOpenSortingGuide: () => void;
  onOpenImpactCertificate: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  bookings,
  onNavigate,
  onTrackBooking,
  onOpenSortingGuide,
  onOpenImpactCertificate,
}) => {
  const t = I18N_STRINGS[user.language] || I18N_STRINGS.en;
  const displayUserName = user.fullName || user.email.split('@')[0] || 'Account';
  const initials = displayUserName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const activeStatuses = ['Pending', 'Confirmed', 'Assigned', 'En Route', 'Arrived', 'Collecting'];
  const activeBookings = bookings.filter((b) => activeStatuses.includes(b.status));
  const completedBookings = bookings.filter((b) => b.status === 'Completed');

  const impact = computeEnvironmentalImpactSummary(bookings);
  const totalCollectedKg = impact.totalCollectedKg;
  const totalRecycledKg = impact.totalRecycledKg;

  const nextPickup = activeBookings[0] ?? null;
  const rewardLevel = getRewardLevel(user.totalPointsEarned);
  const co2SavedKg = impact.co2SavedKg;

  return (
    <div className="animate-ui-in space-y-7">
      {/* 2-Column Hero Split with Single Dominant Primary CTA */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="ui-panel lg:col-span-7 flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#66786F] dark:text-[#8EA398]">
              <MapPin className="h-3.5 w-3.5 text-[#0C7448] dark:text-[#2FB377]" />
              <span>
                {user.township ? `${user.township}, ` : ''}
                {user.district} District · {user.province} Province
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {user.gpsPermission ? 'GPS Enabled' : 'Manual Location'}
              </span>
            </div>

            <div className="mt-5 flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#DFE6E1] bg-[#E6F2EC] dark:border-[#2D4439] dark:bg-[#152B22]">
                {user.avatarUrl ? (
                  <SignedImage
                    src={user.avatarUrl}
                    alt={displayUserName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-base font-bold text-[#0C7448] dark:text-[#2FB377]">
                    {initials || 'U'}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0C7448] dark:text-[#2FB377]">
                  {t.welcomeBack}
                </p>
                <h1 className="truncate text-2xl font-bold tracking-tight text-[#0F1C16] sm:text-3xl dark:text-[#EFF5F2] [text-wrap:balance]">
                  {displayUserName}
                </h1>
              </div>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#42544B] dark:text-[#BFD0C7]">
              Your household recycling tier is{' '}
              <strong className="font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                {rewardLevel.levelName}
              </strong>
              . You have diverted{' '}
              <strong className="font-mono-tabular text-[#0F1C16] dark:text-[#EFF5F2]">
                {co2SavedKg} kg CO₂e
              </strong>{' '}
              from landfill across Zambia this season.
            </p>

            {/* Primary & Secondary Action Pair */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="ui-btn-primary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                <PlusCircle className="h-4 w-4 shrink-0" />
                <span>{t.bookPickup}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('centres')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DFE6E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F1C16] transition-colors hover:bg-[#EFF3F0] dark:border-[#203129] dark:bg-[#16231E] dark:text-[#EFF5F2] dark:hover:bg-[#1D2F27] whitespace-nowrap cursor-pointer"
              >
                <Recycle className="h-4 w-4 shrink-0 text-[#0C7448] dark:text-[#2FB377]" />
                <span>{t.findCentres}</span>
              </button>
            </div>
          </div>

          {/* Quiet Hairline Quick Links */}
          <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-1 border-t border-[#DFE6E1] pt-4 sm:grid-cols-4 dark:border-[#203129]">
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="group flex min-h-[40px] items-center gap-2 text-left text-xs font-medium text-[#42544B] transition-colors hover:text-[#0C7448] dark:text-[#BFD0C7] dark:hover:text-[#2FB377] whitespace-nowrap cursor-pointer"
            >
              <Navigation className="h-3.5 w-3.5 shrink-0 text-[#B85D17] dark:text-[#E58E49]" />
              <span className="truncate">{t.trackCollector}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rewards')}
              className="group flex min-h-[40px] items-center gap-2 text-left text-xs font-medium text-[#42544B] transition-colors hover:text-[#0C7448] dark:text-[#BFD0C7] dark:hover:text-[#2FB377] whitespace-nowrap cursor-pointer"
            >
              <Award className="h-3.5 w-3.5 shrink-0 text-[#B85D17] dark:text-[#E58E49]" />
              <span className="truncate">{t.myRewards}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSortingGuide}
              className="group flex min-h-[40px] items-center gap-2 text-left text-xs font-medium text-[#42544B] transition-colors hover:text-[#0C7448] dark:text-[#BFD0C7] dark:hover:text-[#2FB377] whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#0C7448] dark:text-[#2FB377]" />
              <span className="truncate">Sorting Guide</span>
            </button>
            <button
              type="button"
              onClick={onOpenImpactCertificate}
              className="group flex min-h-[40px] items-center gap-2 text-left text-xs font-medium text-[#42544B] transition-colors hover:text-[#0C7448] dark:text-[#BFD0C7] dark:hover:text-[#2FB377] whitespace-nowrap cursor-pointer"
            >
              <FileBadge2 className="h-3.5 w-3.5 shrink-0 text-[#B85D17] dark:text-[#E58E49]" />
              <span className="truncate">Certificate</span>
            </button>
          </div>
        </div>

        {/* Hero Visual Panel */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-[#DFE6E1] bg-[#0B1712] dark:border-[#203129]">
          <img
            src={ASSETS.heroLusaka}
            alt="iclean Zm smart collection fleet operating in Zambia"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06120D]/92 via-[#06120D]/42 to-transparent flex flex-col justify-end p-6 sm:p-7">
            <p className="text-xs font-semibold text-emerald-300">
              Environmental Impact Summary
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white tabular-nums">
              {totalRecycledKg} kg recycled
            </p>
            <p className="mt-1 text-xs text-slate-200/90 tabular-nums">
              {completedBookings.length} completed {completedBookings.length === 1 ? 'pickup' : 'pickups'} · {impact.treesSaved > 0 ? `Equivalent to saving ${impact.treesSaved} mature trees` : 'Complete a recycling pickup to start your impact tally'}
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="ui-panel p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
            <span>{t.totalCollected}</span>
            <Scale className="h-4 w-4 text-[#66786F] dark:text-[#8EA398]" />
          </div>
          <p className="mt-2.5 font-mono-tabular text-[1.75rem] leading-none font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {totalCollectedKg} <span className="text-sm font-medium text-[#66786F]">kg</span>
          </p>
          <p className="mt-2 text-xs text-[#66786F] dark:text-[#8EA398]">
            Across {completedBookings.length} verified dispatches
          </p>
        </div>

        <div className="ui-panel p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
            <span>{t.totalRecycled}</span>
            <Recycle className="h-4 w-4 text-[#0C7448] dark:text-[#2FB377]" />
          </div>
          <p className="mt-2.5 font-mono-tabular text-[1.75rem] leading-none font-bold text-[#0C7448] dark:text-[#2FB377]">
            {totalRecycledKg} <span className="text-sm font-medium opacity-75">kg</span>
          </p>
          <p className="mt-2 text-xs text-[#66786F] dark:text-[#8EA398]">
            {totalCollectedKg > 0
              ? `${Math.round((totalRecycledKg / totalCollectedKg) * 100)}% material recovery rate`
              : 'Ready for first recycling pickup'}
          </p>
        </div>

        <div className="ui-panel p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
            <span>{t.availablePoints}</span>
            <Award className="h-4 w-4 text-[#B85D17] dark:text-[#E58E49]" />
          </div>
          <p className="mt-2.5 font-mono-tabular text-[1.75rem] leading-none font-bold text-[#B85D17] dark:text-[#E58E49]">
            {user.currentPointsBalance.toLocaleString()} <span className="text-sm font-medium opacity-75">pts</span>
          </p>
          <p className="mt-2 text-xs text-[#66786F] dark:text-[#8EA398]">
            Tier: {rewardLevel.levelName}
          </p>
        </div>

        <div className="ui-panel p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
            <span>{t.upcomingSchedule}</span>
            <CalendarClock className="h-4 w-4 text-[#66786F] dark:text-[#8EA398]" />
          </div>
          <p className="mt-2.5 font-mono-tabular text-xl leading-tight font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {nextPickup ? nextPickup.scheduledDate : 'None scheduled'}
          </p>
          <p className="mt-2 truncate text-xs text-[#66786F] dark:text-[#8EA398]">
            {nextPickup
              ? `${nextPickup.scheduledTime} · ${nextPickup.status}`
              : 'Book a pickup to set your schedule'}
          </p>
        </div>
      </section>

      {/* D3 Monthly Waste Collected vs. Recycled Trend */}
      <WasteTrendChart bookings={bookings} />

      {/* Active Pickup Requests & Recent History */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="ui-panel lg:col-span-7 p-6">
          <div className="flex items-center justify-between border-b border-[#DFE6E1] pb-4 dark:border-[#203129]">
            <h2 className="text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
              {t.activeRequests} ({activeBookings.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="text-xs font-semibold text-[#0C7448] hover:underline dark:text-[#2FB377] whitespace-nowrap cursor-pointer"
            >
              Open Live Tracker
            </button>
          </div>

          {activeBookings.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF3F0] text-[#66786F] dark:bg-[#16231E] dark:text-[#8EA398]">
                <Truck className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                No active pickup requests right now
              </p>
              <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
                Schedule a household or commercial collection to track a collector here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="ui-btn-primary mt-4 min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Book Your Next Pickup
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFF3F0] dark:divide-[#1B2B23]">
              {activeBookings.map((b) => {
                const cat = getWasteCategoryInfo(b.category);
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#66786F] dark:text-[#8EA398]">
                        <span className="font-mono-tabular font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                          {b.reference}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0C7448] dark:text-[#2FB377]">
                          {b.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{b.frequency}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                        {cat.name} ({b.estimatedWeightKg} kg)
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#66786F] dark:text-[#8EA398]">
                        {b.address} · {b.scheduledDate} ({b.scheduledTime})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTrackBooking(b.id)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[#DFE6E1] px-3.5 py-2 text-xs font-semibold text-[#0F1C16] transition-colors hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] cursor-pointer"
                    >
                      <span>Track</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recent Collection History Preview */}
          <div className="mt-6 border-t border-[#DFE6E1] pt-5 dark:border-[#203129]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                Recent Collection History
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-white cursor-pointer"
              >
                View All History
              </button>
            </div>
            {bookings.length === 0 ? (
              <p className="mt-3 text-xs text-[#66786F] dark:text-[#8EA398]">
                Completed and past collections will appear here once you book your first pickup.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#EFF3F0] dark:divide-[#1B2B23]">
                {bookings.slice(0, 3).map((b) => (
                  <div
                    key={`hist-${b.id}`}
                    className="flex items-center justify-between py-2.5 text-xs text-[#42544B] dark:text-[#BFD0C7]"
                  >
                    <span className="truncate">
                      {getWasteCategoryInfo(b.category).name} · {b.scheduledDate}
                    </span>
                    <span className="font-mono-tabular shrink-0 font-medium">
                      {b.estimatedWeightKg} kg · {b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Environmental Tips & Service Announcements */}
        <div className="lg:col-span-5 space-y-6">
          <div className="ui-panel p-6">
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-[#0C7448] dark:text-[#2FB377]" />
              <h2 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                {t.ecoTips}
              </h2>
            </div>
            <div className="mt-4 divide-y divide-[#EFF3F0] dark:divide-[#1B2B23]">
              {ENVIRONMENTAL_TIPS.map((tip) => (
                <div key={tip.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                    {tip.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#66786F] dark:text-[#8EA398]">
                    {tip.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="ui-panel p-6">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#B85D17] dark:text-[#E58E49]" />
              <h2 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                Collection Service Announcements
              </h2>
            </div>
            <div className="mt-4 divide-y divide-[#EFF3F0] dark:divide-[#1B2B23]">
              {SERVICE_ANNOUNCEMENTS.map((ann) => (
                <div key={ann.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-mono-tabular text-[11px] text-[#66786F] dark:text-[#8EA398]">{ann.date}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                    {ann.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#66786F] dark:text-[#8EA398]">
                    {ann.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
