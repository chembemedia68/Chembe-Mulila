import React, { useMemo, useState } from 'react';
import { Download, FileBadge2, FileText, Repeat } from 'lucide-react';
import { COLLECTORS, WASTE_CATEGORIES } from '../data/zambiaData';
import { PickupBooking, WasteCategoryId } from '../types/iclean';
import {
  computeEnvironmentalImpactSummary,
  filterBookingsHistory,
  formatZMW,
  getWasteCategoryInfo,
} from '../utils/wasteLogic';

interface HistoryViewProps {
  bookings: PickupBooking[];
  onRepeatBooking: (booking: PickupBooking) => void;
  onOpenReceipt: (booking: PickupBooking) => void;
  onTrackBooking: (bookingId: string) => void;
  onOpenImpactCertificate: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  bookings,
  onRepeatBooking,
  onOpenReceipt,
  onTrackBooking,
  onOpenImpactCertificate,
}) => {
  const [tab, setTab] = useState<'all' | 'upcoming' | 'completed' | 'cancelled' | 'missed'>('all');
  const [category, setCategory] = useState<WasteCategoryId | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(
    () =>
      filterBookingsHistory(bookings, {
        tab,
        category,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    [bookings, tab, category, dateFrom, dateTo]
  );

  const impact = useMemo(() => computeEnvironmentalImpactSummary(bookings), [bookings]);
  const totalCollectedWeight = impact.totalCollectedKg;
  const totalRecyclingWeight = impact.totalRecycledKg;

  const handleDownloadCsvReport = () => {
    const header = [
      'Reference',
      'Date',
      'Time',
      'Category',
      'WeightKg',
      'Status',
      'PaymentMethod',
      'TotalZMW',
      'EcoPoints',
    ].join(',');
    const rows = filtered.map((b) =>
      [
        b.reference,
        b.scheduledDate,
        b.scheduledTime,
        getWasteCategoryInfo(b.category).name,
        b.estimatedWeightKg,
        b.status,
        b.paymentMethod,
        b.finalFeeZMW,
        b.ecoPointsAwarded,
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iclean-zm-collection-report-2026.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Collection History
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review upcoming, completed, cancelled, and missed collections with downloadable reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenImpactCertificate}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#131E19] dark:text-slate-100 cursor-pointer"
          >
            <FileBadge2 className="h-4 w-4 text-[#C2651A]" />
            <span>Impact Certificate</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCsvReport}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Collection Report (CSV)</span>
          </button>
        </div>
      </div>

      {/* Weight Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Collected Weight</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold">{totalCollectedWeight} kg</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Recycling Weight</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F7A4D] dark:text-emerald-400">
            {totalRecyclingWeight} kg
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Bookings Logged</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold">{bookings.length}</p>
        </div>
      </section>

      {/* Tabs & Filters */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#0F1A15]">
          {(
            [
              { id: 'all', label: 'All Bookings' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'completed', label: 'Completed' },
              { id: 'cancelled', label: 'Cancelled' },
              { id: 'missed', label: 'Missed' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2C24] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="hist-cat" className="mb-1 block text-xs font-semibold">
              Filter by Waste Category
            </label>
            <select
              id="hist-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as WasteCategoryId | 'all')}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
            >
              <option value="all">All Waste Categories</option>
              {WASTE_CATEGORIES.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="hist-from" className="mb-1 block text-xs font-semibold">
              From Date
            </label>
            <input
              id="hist-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
            />
          </div>
          <div>
            <label htmlFor="hist-to" className="mb-1 block text-xs font-semibold">
              To Date
            </label>
            <input
              id="hist-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
            />
          </div>
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-sm font-semibold">No collection bookings match these filters</p>
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setCategory('all');
              setDateFrom('');
              setDateTo('');
            }}
            className="mt-3 min-h-[40px] rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white cursor-pointer"
          >
            Show All History
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const cat = getWasteCategoryInfo(b.category);
            const collector = COLLECTORS.find((c) => c.id === b.collectorId);
            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                        {b.reference}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {b.scheduledDate} ({b.scheduledTime})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          b.status === 'Completed'
                            ? 'text-[#0F7A4D] dark:text-emerald-400'
                            : b.status === 'Cancelled' || b.status === 'Failed'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[#C2651A]'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {cat.name} · {b.estimatedWeightKg} kg ({b.quantityLabel})
                    </h2>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {b.address}, {b.township}, {b.district}
                      {collector
                        ? ` · Collector: ${collector.name} (${collector.vehicleRegistration})`
                        : ''}
                    </p>
                    <p className="mt-1 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                      Payment: {formatZMW(b.finalFeeZMW)} via {b.paymentMethod} ({b.paymentStatus}) ·
                      Ref {b.paymentRef}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(b)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTrackBooking(b.id)}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onRepeatBooking(b)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F7A4D] px-3 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                    >
                      <Repeat className="h-3.5 w-3.5" />
                      <span>Repeat Booking</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
