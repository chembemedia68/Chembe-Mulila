import React, { useEffect, useState } from 'react';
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
import { supabase } from '../supabaseClient.js';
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
  const [authDisplayName, setAuthDisplayName] = useState<string | null>(null);
  const [notesCount, setNotesCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const loadUserAndNotesCount = async () => {
      const { data: userData } = await supabase.auth.getUser();
      const authUser = userData?.user;
      if (!active || !authUser) return;

      const metaName =
        typeof authUser.user_metadata?.full_name === 'string' &&
        authUser.user_metadata.full_name.trim()
          ? authUser.user_metadata.full_name.trim()
          : authUser.email?.split('@')[0] || authUser.email || null;
      if (metaName) {
        setAuthDisplayName(metaName);
      }

      const fetchCount = async () => {
        const { count, error } = await supabase
          .from('notes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', authUser.id);
        if (!active || error) return;
        setNotesCount(count ?? 0);
      };

      await fetchCount();

      channel = supabase
        .channel(`dashboard-notes-${authUser.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notes',
            filter: `user_id=eq.${authUser.id}`,
          },
          () => {
            void fetchCount();
          }
        )
        .subscribe();
    };

    void loadUserAndNotesCount();

    return () => {
      active = false;
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, []);

  const displayUserName = authDisplayName || user.fullName;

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
    <div className="space-y-8">
      {/* 2-Column Hero Split with Balanced Alignment */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-[#22342B] dark:bg-[#131E19]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-[#0F7A4D] dark:text-emerald-400" />
              <span>
                {user.township}, {user.district} District · {user.province} Province
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {user.gpsPermission ? 'GPS -15.4212, 28.3298' : 'Manual Location'}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-[#2A3F34]">
                <SignedImage
                  src={user.avatarUrl}
                  alt={displayUserName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400">
                  {t.welcomeBack}
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white [text-wrap:balance]">
                  {displayUserName}
                </h1>
                {notesCount !== null && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Notes: <span className="font-mono-tabular font-semibold">{notesCount}</span>
                  </p>
                )}
              </div>
            </div>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Your household recycling tier is{' '}
              <strong className="font-semibold text-slate-900 dark:text-white">
                {rewardLevel.levelName}
              </strong>
              . You have diverted{' '}
              <strong className="font-mono-tabular text-slate-900 dark:text-white">
                {co2SavedKg} kg CO₂e
              </strong>{' '}
              from landfill across Zambia this season.
            </p>
          </div>

          {/* Quick Action Shortcuts */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F7A4D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0C643F] whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span>{t.bookPickup}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('centres')}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#192821] dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <Recycle className="h-4 w-4 shrink-0 text-[#0F7A4D] dark:text-emerald-400" />
              <span>{t.findCentres}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#192821] dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <Navigation className="h-4 w-4 shrink-0 text-[#C2651A]" />
              <span>{t.trackCollector}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rewards')}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#192821] dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <Award className="h-4 w-4 shrink-0 text-[#C2651A]" />
              <span>{t.myRewards}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSortingGuide}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#192821] dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[#0F7A4D] dark:text-emerald-400" />
              <span>Waste Sorting Guide</span>
            </button>
            <button
              type="button"
              onClick={onOpenImpactCertificate}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#192821] dark:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <FileBadge2 className="h-4 w-4 shrink-0 text-[#C2651A]" />
              <span>Impact Certificate</span>
            </button>
          </div>
        </div>

        {/* Hero Visual Panel */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-[#22342B]">
          <img
            src={ASSETS.heroLusaka}
            alt="iclean Zm smart collection fleet operating in Zambia"
            referrerPolicy="no-referrer"
            className="h-60 w-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/10 flex flex-col justify-end p-6">
            <p className="text-xs font-semibold text-emerald-200">
              Environmental Impact Summary
            </p>
            <p className="mt-1 text-lg font-bold text-white">
              {totalRecycledKg} kg Recycled · {completedBookings.length} Pickups Completed
            </p>
            <p className="mt-1 text-xs text-slate-100">
              Equivalent to saving {Math.max(1, impact.treesSaved)} mature indigenous trees in Zambia.
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.totalCollected}</span>
            <Scale className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            {totalCollectedKg} kg
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {completedBookings.length} verified dispatches
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.totalRecycled}</span>
            <Recycle className="h-4 w-4 text-[#0F7A4D]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F7A4D] dark:text-emerald-400">
            {totalRecycledKg} kg
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {totalCollectedKg > 0
              ? `${Math.round((totalRecycledKg / totalCollectedKg) * 100)}% material recovery rate`
              : 'Ready for first recycling pickup'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.availablePoints}</span>
            <Award className="h-4 w-4 text-[#C2651A]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#C2651A] dark:text-amber-400">
            {user.currentPointsBalance.toLocaleString()} pts
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tier: {rewardLevel.levelName}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.upcomingSchedule}</span>
            <CalendarClock className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
            {nextPickup ? nextPickup.scheduledDate : 'None scheduled'}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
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
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-[#22342B]">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t.activeRequests} ({activeBookings.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="text-xs font-semibold text-[#0F7A4D] hover:underline dark:text-emerald-400 cursor-pointer"
            >
              Open Live Tracker
            </button>
          </div>

          {activeBookings.length === 0 ? (
            <div className="py-10 text-center">
              <Truck className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                No active pickup requests right now.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="mt-4 min-h-[44px] rounded-xl bg-[#0F7A4D] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Book Your Next Pickup
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#22342B]">
              {activeBookings.map((b) => {
                const cat = getWasteCategoryInfo(b.category);
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                          {b.reference}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0F7A4D] dark:text-emerald-400">
                          {b.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{b.frequency}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {cat.name} ({b.estimatedWeightKg} kg)
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {b.address} · {b.scheduledDate} ({b.scheduledTime})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTrackBooking(b.id)}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-100 dark:hover:bg-[#1C2C24] cursor-pointer"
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
          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-[#22342B]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Collection History
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                View All History
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {bookings.slice(0, 3).map((b) => (
                <div
                  key={`hist-${b.id}`}
                  className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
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
          </div>
        </div>

        {/* Environmental Tips & Service Announcements */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-[#0F7A4D]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t.ecoTips}
              </h2>
            </div>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-[#22342B]">
              {ENVIRONMENTAL_TIPS.map((tip) => (
                <div key={tip.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {tip.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {tip.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#C2651A]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Collection Service Announcements
              </h2>
            </div>
            <div className="mt-4 space-y-4">
              {SERVICE_ANNOUNCEMENTS.map((ann) => (
                <div key={ann.id}>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ann.date}</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {ann.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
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
