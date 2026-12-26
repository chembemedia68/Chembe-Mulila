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
          <h1 className="text-2xl font-bold text-[#0F1C16] sm:text-3xl dark:text-[#EFF5F2]">
            Collector & Fleet Operations
          </h1>
          <p className="mt-1 text-sm text-[#66786F] dark:text-[#8EA398]">
            Manage national pickup dispatch queues, verify ZEMA handling compliance, and record weighbridge intake.
          </p>
        </div>

        <div>
          <label htmlFor="ops-collector-filter" className="mb-1 block text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
            Filter by Assigned Collector
          </label>
          <select
            id="ops-collector-filter"
            value={selectedCollectorId}
            onChange={(e) => setSelectedCollectorId(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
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
        <div className="ui-panel p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
            <span>Active Dispatch Queue</span>
            <Truck className="h-4 w-4 text-[#0C7448] dark:text-[#2FB377]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {activeQueue.length}
          </p>
          <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
            Scheduled pickups awaiting completion
          </p>
        </div>

        <div className="ui-panel p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
            <span>Weighbridge Verified</span>
            <Scale className="h-4 w-4 text-[#B85D17] dark:text-[#E58E49]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0C7448] dark:text-[#2FB377]">
            {completedToday.reduce(
              (sum, b) => sum + (b.verifiedWeightKg ?? b.estimatedWeightKg),
              0
            )}{' '}
            kg
          </p>
          <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
            Across {completedToday.length} completed dispatches
          </p>
        </div>

        <div className="ui-panel p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
            <span>Authorized Heavy / ZEMA Units</span>
            <ShieldCheck className="h-4 w-4 text-[#0C7448] dark:text-[#2FB377]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {COLLECTORS.filter((c) => c.authorizedTiers.includes('authorized_heavy')).length} /{' '}
            {COLLECTORS.length}
          </p>
          <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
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
        <h2 className="text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
          Active Dispatch & Weighbridge Queue
        </h2>

        {activeQueue.length === 0 ? (
          <div className="ui-panel p-12 text-center">
            <ClipboardCheck className="mx-auto h-9 w-9 text-[#9AAEA4] dark:text-[#4D6358]" />
            <p className="mt-3 text-sm font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
              All queued jobs for this filter are complete.
            </p>
            <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
              New bookings assigned to the fleet will appear here automatically.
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
                  className="ui-panel-interactive p-6"
                >
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#66786F] dark:text-[#8EA398]">
                        <span className="font-mono-tabular font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                          {booking.reference}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#B85D17] dark:text-[#E58E49]">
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

                      <h3 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                        {cat.name} · Est. {booking.estimatedWeightKg} kg ({booking.quantityLabel})
                      </h3>

                      <p className="text-xs text-[#52635A] dark:text-[#98ADA2]">
                        Pickup: {booking.address}, {booking.township}, {booking.district} · Window:{' '}
                        {booking.scheduledDate} ({booking.scheduledTime})
                      </p>

                      <p className="text-xs text-[#66786F] dark:text-[#8EA398]">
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
                          className="min-h-[42px] rounded-xl border border-[#DFE6E1] px-3.5 text-xs font-semibold text-[#0F1C16] hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Advance to {nextStatus}
                        </button>
                      )}

                      <div className="flex flex-wrap items-end gap-2">
                        <div>
                          <label
                            htmlFor={`wb-${booking.id}`}
                            className="mb-1 block text-[11px] font-semibold text-[#52635A] dark:text-[#98ADA2]"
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
                            className="w-28 min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3 font-mono-tabular text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleWeighbridgeSubmit(booking)}
                          className="ui-btn-primary min-h-[42px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Complete & Credit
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
