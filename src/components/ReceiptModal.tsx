import React from 'react';
import { Download, Printer, X } from 'lucide-react';
import { PickupBooking } from '../types/iclean';
import { formatZMW, getWasteCategoryInfo } from '../utils/wasteLogic';

interface ReceiptModalProps {
  booking: PickupBooking | null;
  customerName: string;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  booking,
  customerName,
  onClose,
}) => {
  if (!booking) return null;
  const cat = getWasteCategoryInfo(booking.category);

  const handleDownloadReceipt = () => {
    const receiptText = [
      '============================================',
      '           iCLEAN ZM OFFICIAL RECEIPT       ',
      '     Zambian Smart Waste Management 2026    ',
      '============================================',
      `Booking Reference : ${booking.reference}`,
      `Payment Reference : ${booking.paymentRef}`,
      `Customer          : ${customerName}`,
      `Service Type      : ${booking.serviceType} (${booking.frequency})`,
      `Waste Category    : ${cat.name}`,
      `Quantity / Weight : ${booking.quantityLabel} (~${booking.estimatedWeightKg} kg)`,
      `Collection Point  : ${booking.address}, ${booking.township}, ${booking.district}`,
      `Scheduled Window  : ${booking.scheduledDate} · ${booking.scheduledTime}`,
      '--------------------------------------------',
      `Base Service Fee  : ${formatZMW(booking.estimatedFeeZMW)}`,
      `Discount Applied  : -${formatZMW(booking.discountZMW)}`,
      `Total Charged     : ${formatZMW(booking.finalFeeZMW)}`,
      `Payment Method    : ${booking.paymentMethod} (${booking.paymentStatus})`,
      `EcoPoints Earned  : +${booking.ecoPointsAwarded} pts`,
      '--------------------------------------------',
      '© 2026 iclean Zm · Built by Chembe Mulila',
      '============================================',
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iclean-zm-receipt-${booking.reference}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#22342B] dark:bg-[#131E19]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-[#22342B]">
          <div>
            <p className="text-xs font-medium text-[#0F7A4D] dark:text-emerald-400">
              iclean Zm Digital Receipt & Tax Invoice
            </p>
            <h2
              id="receipt-modal-title"
              className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              {booking.reference}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#1C2C24] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500 dark:text-slate-400">Customer</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">{customerName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500 dark:text-slate-400">Waste Category</dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {cat.name} · {booking.estimatedWeightKg} kg
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500 dark:text-slate-400">Location</dt>
            <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
              {booking.address}, {booking.district}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500 dark:text-slate-400">Scheduled Window</dt>
            <dd className="font-mono-tabular text-slate-900 dark:text-slate-100">
              {booking.scheduledDate} · {booking.scheduledTime}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500 dark:text-slate-400">Payment Reference</dt>
            <dd className="font-mono-tabular text-slate-900 dark:text-slate-100">
              {booking.paymentRef} ({booking.paymentMethod})
            </dd>
          </div>
          <div className="border-t border-slate-200 pt-3 dark:border-[#22342B]">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Base Fee</dt>
              <dd className="font-mono-tabular text-slate-900 dark:text-slate-100">
                {formatZMW(booking.estimatedFeeZMW)}
              </dd>
            </div>
            <div className="mt-1 flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Discounts</dt>
              <dd className="font-mono-tabular text-[#0F7A4D] dark:text-emerald-400">
                -{formatZMW(booking.discountZMW)}
              </dd>
            </div>
            <div className="mt-2 flex justify-between gap-4 text-base font-bold">
              <dt className="text-slate-900 dark:text-slate-100">Total Amount</dt>
              <dd className="font-mono-tabular text-slate-900 dark:text-slate-100">
                {formatZMW(booking.finalFeeZMW)}
              </dd>
            </div>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-200 dark:hover:bg-[#1C2C24] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
};
