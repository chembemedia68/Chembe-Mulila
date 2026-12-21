import React, { useMemo } from 'react';
import { Award, Download, Leaf, Printer, ShieldCheck, X } from 'lucide-react';
import { PickupBooking, UserProfile } from '../types/iclean';
import { computeEnvironmentalImpactSummary } from '../utils/wasteLogic';

interface ImpactCertificateModalProps {
  open: boolean;
  user: UserProfile;
  bookings: PickupBooking[];
  onClose: () => void;
}

export const ImpactCertificateModal: React.FC<ImpactCertificateModalProps> = ({
  open,
  user,
  bookings,
  onClose,
}) => {
  const impact = useMemo(() => computeEnvironmentalImpactSummary(bookings), [bookings]);

  if (!open) return null;

  const todayIso = new Date().toISOString().slice(0, 10);
  const displayName = user.fullName || user.email.split('@')[0] || 'Account Holder';
  const certRef = `ZEMA-ICZ-2026-${(user.id || 'USER').slice(-4).toUpperCase()}-${impact.totalRecycledKg}`;

  const handleDownloadCertificate = () => {
    const streamLines =
      impact.topStreams.length > 0
        ? impact.topStreams
            .map(
              (s) =>
                `  - ${s.categoryName.padEnd(28, ' ')} ${String(s.weightKg).padStart(4, ' ')} kg (${s.sharePct}%)`
            )
            .join('\n')
        : '  - No completed dispatches logged yet.';

    const body = [
      '================================================================',
      '        iCLEAN ZM ENVIRONMENTAL IMPACT CERTIFICATE (2026)       ',
      '        Zambian Smart Waste & Circular Recovery Dossier         ',
      '================================================================',
      `Certificate Ref   : ${certRef}`,
      `Account Holder    : ${displayName}`,
      `Jurisdiction      : ${user.township ? `${user.township}, ` : ''}${user.district} District, ${user.province} Province`,
      `Issue Date        : ${todayIso}`,
      '----------------------------------------------------------------',
      `Completed Pickups : ${impact.completedPickupsCount}`,
      `Total Collected   : ${impact.totalCollectedKg} kg`,
      `Total Recycled    : ${impact.totalRecycledKg} kg`,
      `Diversion Rate    : ${impact.diversionRatePct}%`,
      `Est. CO2e Avoided : ${impact.co2SavedKg} kg CO2e`,
      `Trees Equivalent  : ${impact.treesSaved} indigenous trees`,
      '----------------------------------------------------------------',
      'Recovered Material Breakdown:',
      streamLines,
      '----------------------------------------------------------------',
      'Verified under iclean Zm ZEMA-aligned recovery ledger.',
      '© 2026 iclean Zm · Built by Chembe Mulila · All Rights Reserved',
      '================================================================',
    ].join('\n');

    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iclean-zm-impact-certificate-${certRef}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="impact-cert-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#22342B] dark:bg-[#131E19]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#22342B]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>ZEMA-Aligned Circular Impact Dossier</span>
            </div>
            <h2
              id="impact-cert-title"
              className="mt-1 text-xl font-bold text-slate-900 dark:text-white"
            >
              2026 Environmental Impact Certificate
            </h2>
            <p className="mt-0.5 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              Ref: {certRef} · Issued {todayIso}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close impact certificate"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1C2C24] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Account Holder Header */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-[#22342B]">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Certified Household / Entity</p>
            <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
              {displayName}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {user.township ? `${user.township}, ` : ''}{user.district} District · {user.province} Province
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400">
            <Award className="h-4 w-4" />
            <span>{user.totalPointsEarned.toLocaleString()} Lifetime EcoPoints</span>
          </div>
        </div>

        {/* 4 Key Impact Figures */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#22342B]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Collected</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900 dark:text-white">
              {impact.totalCollectedKg} kg
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#22342B]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Recycled</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-[#0F7A4D] dark:text-emerald-400">
              {impact.totalRecycledKg} kg
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#22342B]">
            <p className="text-xs text-slate-500 dark:text-slate-400">Diversion Rate</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900 dark:text-white">
              {impact.diversionRatePct}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-[#22342B]">
            <p className="text-xs text-slate-500 dark:text-slate-400">CO₂e Saved</p>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-[#C2651A] dark:text-amber-400">
              {impact.co2SavedKg} kg
            </p>
          </div>
        </div>

        {/* Stream Breakdown */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 dark:text-white">
              Verified Material Stream Breakdown ({impact.completedPickupsCount} completed pickups)
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Leaf className="h-3.5 w-3.5 text-[#0F7A4D]" />
              {impact.treesSaved} trees equivalent
            </span>
          </div>

          {impact.topStreams.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Complete your first waste pickup to populate verified material stream totals.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {impact.topStreams.map((stream) => (
                <div key={stream.categoryId}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {stream.categoryName} · {stream.recyclable ? 'Recovered' : 'Disposed'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                      {stream.weightKg} kg ({stream.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0F1A15]">
                    <div
                      className={`h-full rounded-full ${
                        stream.recyclable ? 'bg-[#0F7A4D] dark:bg-emerald-500' : 'bg-slate-400'
                      }`}
                      style={{ width: `${stream.sharePct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Signatory & Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-[#22342B]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Authorized by iclean Zm Circular Ledger · Built by Chembe Mulila
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-200 dark:hover:bg-[#1C2C24] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCertificate}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Download Certificate</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
