import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Scale,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { COLLECTORS } from '../data/zambiaData';
import { PickupBooking, PickupStatus } from '../types/iclean';
import {
  calculateWeighbridgeSettlement,
  formatZMW,
  getWasteCategoryInfo,
} from '../utils/wasteLogic';

interface CollectorOpsViewProps {
  bookings: PickupBooking[];
  onAdvanceStatus: (bookingId: string, nextStatus: PickupStatus) => void;
  onCompleteWeighbridge: (params: {
    bookingId: string;
    verifiedWeightKg: number;
    finalEcoPoints: number;
  }) => void;
}

const NEXT_STATUS_MAP: Partial<Record<PickupStatus, PickupStatus>> = {
  Pending: 'Confirmed',
  Confirmed: 'Assigned',
  Assigned: 'En Route',
  'En Route': 'Arrived',
  Arrived: 'Collecting',
};

export const CollectorOpsView: React.FC<CollectorOpsViewProps> = ({
  bookings,
  onAdvanceStatus,
  onCompleteWeighbridge,
}) => {
  const [selectedCollectorId, setSelectedCollectorId] = useState<string>('all');
  const [weightInputs, setWeightInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeQueue = useMemo(() => {
    const activeStatuses: PickupStatus[] = [
      'Pending',
      'Confirmed',
      'Assigned',
      'En Route',
      'Arrived',
      'Collecting',
    ];
    return bookings.filter((b) => {
      if (!activeStatuses.includes(b.status)) return false;
      if (selectedCollectorId !== 'all' && b.collectorId !== selectedCollectorId) {
        return false;
      }
      return true;
    });
  }, [bookings, selectedCollectorId]);

  const completedToday = useMemo(
    () => bookings.filter((b) => b.status === 'Completed'),
    [bookings]
  );

  const handleWeighbridgeSubmit = (booking: PickupBooking) => {
    const rawVal = weightInputs[booking.id] ?? String(booking.estimatedWeightKg);
    const numericWeight = Number(rawVal);
    const settlement = calculateWeighbridgeSettlement({
      category: booking.category,
      actualWeightKg: numericWeight,
      existingEstimatedPoints: booking.ecoPointsAwarded,
    });

    if (!settlement.valid) {
      setErrorMsg(settlement.error ?? 'Invalid weighbridge entry.');
      setFeedback(null);
      return;
    }

    setErrorMsg(null);
    onCompleteWeighbridge({
      bookingId: booking.id,
      verifiedWeightKg: settlement.verifiedWeightKg,
      finalEcoPoints: settlement.finalEcoPoints,
    });
    setFeedback(
      `Weighbridge logged for ${booking.reference}: ${settlement.verifiedWeightKg} kg verified (+${settlement.finalEcoPoints} EcoPoints credited).`
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Collector & Fleet Operations
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage national pickup dispatch queues, verify ZEMA handling compliance, and record weighbridge intake.
          </p>
        </div>

        <div>
          <label htmlFor="ops-collector-filter" className="mb-1 block text-xs font-semibold">
            Filter by Assigned Collector
          </label>
          <select
            id="ops-collector-filter"
            value={selectedCollectorId}
            onChange={(e) => setSelectedCollectorId(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
          >
            <option value="all">All Active Fleet Collectors</option>
            {COLLECTORS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.vehicleRegistration})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Fleet KPI Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Dispatch Queue</span>
            <Truck className="h-4 w-4 text-[#0F7A4D]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            {activeQueue.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Scheduled pickups awaiting completion
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Weighbridge Verified</span>
            <Scale className="h-4 w-4 text-[#C2651A]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F7A4D] dark:text-emerald-400">
            {completedToday.reduce(
              (sum, b) => sum + (b.verifiedWeightKg ?? b.estimatedWeightKg),
              0
            )}{' '}
            kg
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {completedToday.length} completed dispatches
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Authorized Heavy / ZEMA Units</span>
            <ShieldCheck className="h-4 w-4 text-[#0F7A4D]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            {COLLECTORS.filter((c) => c.authorizedTiers.includes('authorized_heavy')).length} /{' '}
            {COLLECTORS.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Licensed for E-Waste & heavy haulage
          </p>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#0F7A4D]/30 bg-[#EAF4EE] px-4 py-3 text-sm font-medium text-[#0F7A4D] dark:bg-[#162C22] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          {errorMsg}
        </div>
      )}

      {/* Active Dispatch Queue with Live Weighbridge Intake */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Active Dispatch & Weighbridge Queue
        </h2>

        {activeQueue.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-[#22342B] dark:bg-[#131E19]">
            <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
              All queued jobs for this filter are complete.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeQueue.map((booking) => {
              const cat = getWasteCategoryInfo(booking.category);
              const collector =
                COLLECTORS.find((c) => c.id === booking.collectorId) ?? COLLECTORS[0];
              const nextStatus = NEXT_STATUS_MAP[booking.status];
              const inputWeightStr =
                weightInputs[booking.id] ?? String(booking.estimatedWeightKg);
              const previewPoints = Math.round(
                Math.max(0, Number(inputWeightStr) || 0) * cat.ecoPointsPerKg
              );

              return (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]"
                >
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                          {booking.reference}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#C2651A]">
                          {booking.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Tier:{' '}
                          {cat.handlingTier === 'standard'
                            ? 'Standard Fleet'
                            : 'ZEMA Authorized Heavy'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{formatZMW(booking.finalFeeZMW)}</span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {cat.name} · Est. {booking.estimatedWeightKg} kg ({booking.quantityLabel})
                      </h3>

                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Pickup: {booking.address}, {booking.township}, {booking.district} · Window:{' '}
                        {booking.scheduledDate} ({booking.scheduledTime})
                      </p>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Assigned: {collector.name} ({collector.vehicleRegistration})
                      </p>
                    </div>

                    {/* Dispatch Controls & Weighbridge Settlement */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      {nextStatus && (
                        <button
                          type="button"
                          onClick={() => {
                            onAdvanceStatus(booking.id, nextStatus);
                            setFeedback(
                              `Updated ${booking.reference} status to "${nextStatus}".`
                            );
                          }}
                          className="min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-100 dark:hover:bg-[#1C2C24] whitespace-nowrap cursor-pointer"
                        >
                          Advance to {nextStatus}
                        </button>
                      )}

                      <div className="flex flex-wrap items-end gap-2">
                        <div>
                          <label
                            htmlFor={`wb-${booking.id}`}
                            className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                          >
                            Verified Weight (kg) · +{previewPoints} pts
                          </label>
                          <input
                            id={`wb-${booking.id}`}
                            type="number"
                            min={1}
                            max={5000}
                            step={0.5}
                            value={inputWeightStr}
                            onChange={(e) =>
                              setWeightInputs((prev) => ({
                                ...prev,
                                [booking.id]: e.target.value,
                              }))
                            }
                            className="w-28 min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 font-mono-tabular text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleWeighbridgeSubmit(booking)}
                          className="min-h-[42px] rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white hover:bg-[#0C643F] whitespace-nowrap cursor-pointer"
                        >
                          Complete & Credit Weighbridge
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
