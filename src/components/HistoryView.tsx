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
          <h1 className="text-2xl font-bold text-[#0F1C16] sm:text-3xl dark:text-[#EFF5F2]">
            Collection History
          </h1>
          <p className="mt-1 text-sm text-[#66786F] dark:text-[#8EA398]">
            Review upcoming, completed, cancelled, and missed collections with downloadable reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenImpactCertificate}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-[#DFE6E1] bg-white px-4 py-2 text-xs font-semibold text-[#0F1C16] hover:bg-[#EFF3F0] dark:border-[#203129] dark:bg-[#111B17] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] cursor-pointer"
          >
            <FileBadge2 className="h-4 w-4 text-[#B85D17] dark:text-[#E58E49]" />
            <span>Impact Certificate</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCsvReport}
            className="ui-btn-primary inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Report (CSV)</span>
          </button>
        </div>
      </div>

      {/* Weight Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="ui-panel p-5">
          <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Total Collected Weight</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {totalCollectedWeight} kg
          </p>
        </div>
        <div className="ui-panel p-5">
          <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Total Recycling Weight</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0C7448] dark:text-[#2FB377]">
            {totalRecyclingWeight} kg
          </p>
        </div>
        <div className="ui-panel p-5">
          <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Total Bookings Logged</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {bookings.length}
          </p>
        </div>
      </section>

      {/* Tabs & Filters */}
      <div className="ui-panel space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EFF3F0] p-1 dark:bg-[#0D1612]">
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
              className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-lg px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#0F1C16] shadow-sm dark:bg-[#192922] dark:text-[#EFF5F2]'
                  : 'text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-[#EFF5F2]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="hist-cat" className="mb-1 block text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
              Filter by Waste Category
            </label>
            <select
              id="hist-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as WasteCategoryId | 'all')}
              className="w-full min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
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
            <label htmlFor="hist-from" className="mb-1 block text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
              From Date
            </label>
            <input
              id="hist-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
            />
          </div>
          <div>
            <label htmlFor="hist-to" className="mb-1 block text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
              To Date
            </label>
            <input
              id="hist-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
            />
          </div>
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <div className="ui-panel p-10 text-center">
          <p className="text-sm font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
            {bookings.length === 0
              ? 'No collection bookings yet'
              : 'No collection bookings match these filters'}
          </p>
          <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
            {bookings.length === 0
              ? 'Book your first pickup to start building your recycling history.'
              : 'Try clearing the date range or waste category filter.'}
          </p>
          {bookings.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setCategory('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="ui-btn-primary mt-4 min-h-[40px] rounded-xl px-4 text-xs font-semibold cursor-pointer"
            >
              Show All History
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const cat = getWasteCategoryInfo(b.category);
            const collector = COLLECTORS.find((c) => c.id === b.collectorId);
            return (
              <div
                key={b.id}
                className="ui-panel-interactive p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#66786F] dark:text-[#8EA398]">
                      <span className="font-mono-tabular font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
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
                            ? 'text-[#0C7448] dark:text-[#2FB377]'
                            : b.status === 'Cancelled' || b.status === 'Failed'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[#B85D17] dark:text-[#E58E49]'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                      {cat.name} · {b.estimatedWeightKg} kg ({b.quantityLabel})
                    </h2>
                    <p className="mt-1 text-xs text-[#52635A] dark:text-[#98ADA2]">
                      {b.address}, {b.township}, {b.district}
                      {collector
                        ? ` · Collector: ${collector.name} (${collector.vehicleRegistration})`
                        : ''}
                    </p>
                    <p className="mt-1 font-mono-tabular text-xs text-[#66786F] dark:text-[#8EA398]">
                      Payment: {formatZMW(b.finalFeeZMW)} via {b.paymentMethod} ({b.paymentStatus}) ·
                      Ref {b.paymentRef}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(b)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFE6E1] px-3 text-xs font-semibold text-[#0F1C16] hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTrackBooking(b.id)}
                      className="min-h-[38px] rounded-xl border border-[#DFE6E1] px-3 text-xs font-semibold text-[#0F1C16] hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onRepeatBooking(b)}
                      className="ui-btn-primary inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
                    >
                      <Repeat className="h-3.5 w-3.5" />
                      <span>Repeat</span>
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
