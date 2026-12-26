import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  PhoneCall,
  Star,
  Truck,
} from 'lucide-react';
import { ASSETS, COLLECTORS, PICKUP_STATUS_FLOW } from '../data/zambiaData';
import { PickupBooking, PickupStatus } from '../types/iclean';
import { getWasteCategoryInfo } from '../utils/wasteLogic';
import { InteractiveMap } from './InteractiveMap';

interface TrackingViewProps {
  bookings: PickupBooking[];
  selectedBookingId: string | null;
  onSelectBooking: (id: string) => void;
  onUpdateBookingStatus: (id: string, status: PickupStatus) => void;
  onConfirmCompletion: (id: string, rating: number, review: string) => void;
  onReportIssue: (id: string, issueText: string, markFailed: boolean) => void;
}

export const TrackingView: React.FC<TrackingViewProps> = ({
  bookings,
  selectedBookingId,
  onSelectBooking,
  onUpdateBookingStatus,
  onConfirmCompletion,
  onReportIssue,
}) => {
  const activeOrRecent = bookings;
  const activeBooking =
    activeOrRecent.find((b) => b.id === selectedBookingId) ?? activeOrRecent[0];

  const collector =
    COLLECTORS.find((c) => c.id === activeBooking?.collectorId) ?? COLLECTORS[0];

  const [contactOpen, setContactOpen] = useState<'call' | 'message' | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [sentMessageNotice, setSentMessageNotice] = useState<string | null>(null);

  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [issueText, setIssueText] = useState('');
  const [issueType, setIssueType] = useState<'missed' | 'problem'>('missed');
  const [issueSuccess, setIssueSuccess] = useState<string | null>(null);

  if (!activeBooking) {
    return (
      <div className="ui-panel mx-auto max-w-xl p-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F4EE] text-[#0C7448] dark:bg-[#13291F] dark:text-[#2FB377]">
          <Truck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
          No Pickup Requests to Track
        </h1>
        <p className="mt-1.5 text-sm text-[#66786F] dark:text-[#8EA398]">
          Once you schedule a collection, live collector location, ETA, and weighbridge status will appear here.
        </p>
      </div>
    );
  }

  const cat = getWasteCategoryInfo(activeBooking.category);
  const currentStepIdx = PICKUP_STATUS_FLOW.indexOf(activeBooking.status);

  const handleAdvanceStatus = () => {
    if (currentStepIdx >= 0 && currentStepIdx < PICKUP_STATUS_FLOW.length - 1) {
      onUpdateBookingStatus(activeBooking.id, PICKUP_STATUS_FLOW[currentStepIdx + 1]);
    }
  };

  const completedPickups = bookings.filter((b) => b.status === 'Completed');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Real-Time Pickup Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live collector GPS location, ETA, verified vehicle registration, and completion evidence.
          </p>
        </div>

        <div className="min-w-[240px]">
          <label htmlFor="track-booking-select" className="sr-only">
            Select booking to track
          </label>
          <select
            id="track-booking-select"
            value={activeBooking.id}
            onChange={(e) => onSelectBooking(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium dark:border-[#2A3F34] dark:bg-[#131E19]"
          >
            {activeOrRecent.map((b) => (
              <option key={b.id} value={b.id}>
                {b.reference} · {b.status} ({getWasteCategoryInfo(b.category).name})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Arrival Banner */}
      {activeBooking.status === 'Arrived' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0F7A4D]/40 bg-[#EAF4EE] px-5 py-4 text-sm text-[#0F7A4D] dark:border-emerald-700/40 dark:bg-[#162C22] dark:text-emerald-300"
        >
          <span className="font-semibold">
            Arrival Notification: Collector {collector.name} ({collector.vehicleRegistration}) has arrived at {activeBooking.address}.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Live Map & 9-State Timeline */}
        <div className="lg:col-span-7 space-y-6">
          <InteractiveMap
            mode="tracking"
            householdLabel={activeBooking.township}
            collectorName={collector.name}
            vehicleReg={collector.vehicleRegistration}
            status={activeBooking.status}
            etaMinutes={
              activeBooking.status === 'Arrived' || activeBooking.status === 'Collecting'
                ? 0
                : activeBooking.status === 'Completed'
                ? 0
                : collector.etaMinutes
            }
            lat={activeBooking.lat}
            lng={activeBooking.lng}
          />

          {/* Pickup Progress Timeline */}
          <div className="ui-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
                  Booking {activeBooking.reference} · {cat.name}
                </p>
                <h2 className="text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                  Current Status: {activeBooking.status}
                </h2>
              </div>
              {currentStepIdx >= 0 && currentStepIdx < PICKUP_STATUS_FLOW.length - 1 && (
                <button
                  type="button"
                  onClick={handleAdvanceStatus}
                  className="min-h-[38px] whitespace-nowrap shrink-0 rounded-xl border border-[#DFE6E1] px-3.5 text-xs font-semibold text-[#0F1C16] hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] cursor-pointer"
                >
                  Advance to {PICKUP_STATUS_FLOW[currentStepIdx + 1]}
                </button>
              )}
            </div>

            {/* Clean connected step indicator (replaces boxy grid cards) */}
            <div className="mt-5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFF3F0] dark:bg-[#16231E]">
                <div
                  className="h-full rounded-full bg-[#0C7448] transition-all duration-300 dark:bg-[#2FB377]"
                  style={{
                    width: `${
                      currentStepIdx >= 0
                        ? Math.max(8, Math.round(((currentStepIdx + 1) / PICKUP_STATUS_FLOW.length) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
              <ol className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-4">
                {PICKUP_STATUS_FLOW.map((step, idx) => {
                  const done = currentStepIdx >= idx;
                  const current = activeBooking.status === step;
                  return (
                    <li key={step} className="flex items-center gap-2 text-xs">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono-tabular text-[10px] font-bold ${
                          current
                            ? 'bg-[#0C7448] text-white dark:bg-[#2FB377] dark:text-[#07120D]'
                            : done
                            ? 'bg-[#E8F4EE] text-[#0C7448] dark:bg-[#13291F] dark:text-[#5CD09A]'
                            : 'bg-[#EFF3F0] text-[#86978E] dark:bg-[#16231E] dark:text-[#667C71]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span
                        className={`whitespace-nowrap ${
                          current
                            ? 'font-bold text-[#0C7448] dark:text-[#5CD09A]'
                            : done
                            ? 'font-medium text-[#0F1C16] dark:text-[#EFF5F2]'
                            : 'text-[#86978E] dark:text-[#667C71]'
                        }`}
                      >
                        {step}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {(activeBooking.status === 'Cancelled' || activeBooking.status === 'Failed') && (
              <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                Pickup Status: {activeBooking.status}.{' '}
                {activeBooking.issueReported || 'Please reschedule or contact support.'}
              </p>
            )}
          </div>

          {/* Collection Evidence & Completion Confirmation */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Collection Evidence & Completion Sign-Off
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#22342B]">
                <img
                  src={activeBooking.evidencePhotoUrl || ASSETS.recyclingCentre}
                  alt="Verified waste collection evidence"
                  referrerPolicy="no-referrer"
                  className="h-44 w-full object-cover"
                />
                <p className="bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-[#0F1A15] dark:text-slate-400">
                  Weighbridge & pickup verification photo ({activeBooking.estimatedWeightKg} kg)
                </p>
              </div>

              <div className="flex flex-col justify-between space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Rate Completed Collection
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3F34] cursor-pointer"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            star <= (activeBooking.customerRating ?? rating)
                              ? 'fill-[#C2651A] text-[#C2651A]'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Optional feedback on collector punctuality..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />

                <button
                  type="button"
                  onClick={() => onConfirmCompletion(activeBooking.id, rating, review)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {activeBooking.status === 'Completed'
                      ? 'Update Collection Rating'
                      : 'Confirm Collection Completion'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Collector Details, Approved Contact & Issue Reporting */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <p className="text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400">
              Assigned Authorized Collector
            </p>
            <div className="mt-4 flex items-center gap-4">
              <img
                src={collector.photoUrl}
                alt={collector.name}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-full border border-slate-200 object-cover dark:border-[#2A3F34]"
              />
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {collector.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {collector.rating}★ rating · {collector.completedJobs} verified pickups
                </p>
              </div>
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 text-sm dark:border-[#22342B]">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Vehicle Registration</dt>
                <dd className="font-mono-tabular font-semibold">{collector.vehicleRegistration}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Vehicle Type</dt>
                <dd className="text-right font-medium">{collector.vehicleType}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Estimated Arrival</dt>
                <dd className="font-mono-tabular font-semibold text-[#0F7A4D] dark:text-emerald-400">
                  {activeBooking.status === 'Completed'
                    ? 'Delivered'
                    : `${collector.etaMinutes} mins`}
                </dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setContactOpen(contactOpen === 'call' ? null : 'call')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
              >
                <PhoneCall className="h-4 w-4" />
                <span>Call Collector</span>
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(contactOpen === 'message' ? null : 'message')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-100 cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Message</span>
              </button>
            </div>

            {contactOpen === 'call' && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]">
                <p className="font-semibold">Approved Masked Voice Channel</p>
                <p className="mt-1 font-mono-tabular text-slate-600 dark:text-slate-300">
                  Bridge Line: {collector.phone}
                </p>
                <a
                  href={`tel:${collector.phone.replace(/\s+/g, '')}`}
                  className="mt-2 inline-block font-semibold text-[#0F7A4D] underline dark:text-emerald-400"
                >
                  Dial Verified Collector Now
                </a>
              </div>
            )}

            {contactOpen === 'message' && (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Send gate directions to collector..."
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#131E19]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!messageInput.trim()) return;
                    setSentMessageNotice(`Sent to ${collector.name}: "${messageInput}"`);
                    setMessageInput('');
                  }}
                  className="min-h-[38px] rounded-lg bg-[#0F7A4D] px-3 font-semibold text-white cursor-pointer"
                >
                  Send via Approved Channel
                </button>
                {sentMessageNotice && (
                  <p className="text-[#0F7A4D] dark:text-emerald-400">{sentMessageNotice}</p>
                )}
              </div>
            )}
          </div>

          {/* Report Missed Collection or Collector Problem */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Report Missed Pickup or Problem
              </h3>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setIssueType('missed')}
                className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                  issueType === 'missed'
                    ? 'bg-red-600 text-white'
                    : 'border border-slate-200 text-slate-600 dark:border-[#2A3F34] dark:text-slate-300'
                }`}
              >
                Missed Collection
              </button>
              <button
                type="button"
                onClick={() => setIssueType('problem')}
                className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${
                  issueType === 'problem'
                    ? 'bg-red-600 text-white'
                    : 'border border-slate-200 text-slate-600 dark:border-[#2A3F34] dark:text-slate-300'
                }`}
              >
                Collector Issue
              </button>
            </div>
            <textarea
              rows={2}
              value={issueText}
              onChange={(e) => setIssueText(e.target.value)}
              placeholder="Describe missed window or collector concern..."
              className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
            />
            <button
              type="button"
              onClick={() => {
                if (!issueText.trim()) return;
                onReportIssue(activeBooking.id, issueText.trim(), issueType === 'missed');
                setIssueSuccess('Incident logged with iclean Zm dispatch desk.');
                setIssueText('');
              }}
              className="mt-3 min-h-[42px] w-full rounded-xl border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 cursor-pointer"
            >
              Submit Incident Report
            </button>
            {issueSuccess && (
              <p className="mt-2 text-xs font-medium text-[#0F7A4D] dark:text-emerald-400">
                {issueSuccess}
              </p>
            )}
          </div>

          {/* Completed Pickup History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h3 className="text-sm font-bold">Completed Pickup History ({completedPickups.length})</h3>
            <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-[#22342B]">
              {completedPickups.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-mono-tabular font-semibold">{b.reference}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {getWasteCategoryInfo(b.category).name} · {b.scheduledDate}
                    </p>
                  </div>
                  <span className="font-mono-tabular font-semibold text-[#0F7A4D] dark:text-emerald-400">
                    +{b.ecoPointsAwarded} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
