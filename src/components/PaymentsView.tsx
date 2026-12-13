import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  RefreshCw,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { PaymentMethod, PaymentRecord, PickupBooking } from '../types/iclean';
import { formatZMW } from '../utils/wasteLogic';

interface PaymentsViewProps {
  payments: PaymentRecord[];
  bookings: PickupBooking[];
  onRetryPayment: (paymentId: string, method: PaymentMethod) => void;
  onRequestRefund: (paymentId: string) => void;
  onSubmitDispute: (paymentId: string, note: string) => void;
  onOpenReceipt: (booking: PickupBooking) => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  payments,
  bookings,
  onRetryPayment,
  onRequestRefund,
  onSubmitDispute,
  onOpenReceipt,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('Airtel Money');
  const [promoCheckInput, setPromoCheckInput] = useState('');
  const [promoResult, setPromoResult] = useState<string | null>(null);
  const [disputeTargetId, setDisputeTargetId] = useState<string | null>(null);
  const [disputeText, setDisputeText] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const totalPaid = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amountZMW, 0);
  const totalSaved = payments.reduce((sum, p) => sum + p.discountZMW, 0);

  const handleCheckPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoCheckInput.trim().toUpperCase();
    if (code === 'ICLEAN20') {
      setPromoResult('ICLEAN20 is active: 20% off your next booking (up to ZMW 45).');
    } else if (code === 'LUSAKA10') {
      setPromoResult('LUSAKA10 is active: 10% off residential pickups in Lusaka.');
    } else if (code === 'ECOWEEK') {
      setPromoResult('ECOWEEK is active: 15% off weekly recyclable schedules.');
    } else {
      setPromoResult('Promo code not recognized. Active codes: ICLEAN20, LUSAKA10, ECOWEEK.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          Payments & Wallet
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Pay via Airtel Money, MTN MoMo, or Cash; track references, download invoices, and manage refunds.
        </p>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Settled Payments</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
            {formatZMW(totalPaid)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across {payments.length} transaction records</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Collection Fee Discounts Saved</p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#0F7A4D] dark:text-emerald-400">
            {formatZMW(totalSaved)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Recurring & promo savings</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Supported Payment Channels</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(['Airtel Money', 'MTN MoMo', 'Cash'] as PaymentMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMethod(m)}
                className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                  selectedMethod === m
                    ? 'border-[#0F7A4D] bg-[#EAF4EE] text-[#0F7A4D] dark:bg-[#193226] dark:text-emerald-300'
                    : 'border-slate-200 text-slate-600 dark:border-[#2A3F34] dark:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </section>

      {actionFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#0F7A4D]/30 bg-[#EAF4EE] px-4 py-3 text-sm font-medium text-[#0F7A4D] dark:bg-[#162C22] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Promo Code Verifier */}
      <form
        onSubmit={handleCheckPromo}
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]"
      >
        <div className="min-w-[220px] flex-1">
          <label htmlFor="pay-promo" className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
            <Tag className="h-3.5 w-3.5 text-[#0F7A4D]" />
            <span>Verify Promo Code</span>
          </label>
          <input
            id="pay-promo"
            type="text"
            value={promoCheckInput}
            onChange={(e) => setPromoCheckInput(e.target.value)}
            placeholder="ICLEAN20, LUSAKA10, or ECOWEEK"
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 font-mono-tabular text-xs uppercase dark:border-[#2A3F34] dark:bg-[#0F1A15]"
          />
        </div>
        <button
          type="submit"
          className="min-h-[44px] rounded-xl bg-[#0F7A4D] px-5 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
        >
          Validate Promo
        </button>
        {promoResult && (
          <p className="w-full text-xs font-medium text-slate-700 dark:text-slate-300">
            {promoResult}
          </p>
        )}
      </form>

      {/* Transaction Ledger */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-[#22342B]">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#0F7A4D]" />
            <h2 className="text-lg font-bold">Secure Payment History & Digital Invoices</h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F7A4D]" />
            Verified Transaction Records
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-[#22342B]">
              <tr>
                <th className="py-2.5 pr-3">Payment Ref</th>
                <th className="py-2.5 pr-3">Booking Ref</th>
                <th className="py-2.5 pr-3">Date</th>
                <th className="py-2.5 pr-3">Method</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 pr-3 text-right">Amount</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#22342B]">
              {payments.map((p) => {
                const relatedBooking = bookings.find((b) => b.reference === p.bookingRef);
                return (
                  <tr key={p.id}>
                    <td className="py-3 pr-3 font-mono-tabular font-semibold whitespace-nowrap">
                      {p.reference}
                    </td>
                    <td className="py-3 pr-3 font-mono-tabular whitespace-nowrap">
                      {p.bookingRef}
                    </td>
                    <td className="py-3 pr-3 font-mono-tabular whitespace-nowrap">{p.date}</td>
                    <td className="py-3 pr-3 whitespace-nowrap">{p.method}</td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          p.status === 'Paid'
                            ? 'text-[#0F7A4D] dark:text-emerald-400'
                            : p.status === 'Failed' || p.status === 'Disputed'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-[#C2651A]'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                      {formatZMW(p.amountZMW)}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {relatedBooking && (
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(relatedBooking)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Invoice</span>
                          </button>
                        )}
                        {p.status === 'Failed' && (
                          <button
                            type="button"
                            onClick={() => {
                              onRetryPayment(p.id, selectedMethod);
                              setActionFeedback(
                                `Payment ${p.reference} settled successfully via ${selectedMethod}.`
                              );
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#0F7A4D] px-2.5 font-semibold text-white cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Retry</span>
                          </button>
                        )}
                        {p.status === 'Paid' && !p.refundRequested && (
                          <button
                            type="button"
                            onClick={() => {
                              onRequestRefund(p.id);
                              setActionFeedback(`Refund request submitted for ${p.reference}.`);
                            }}
                            className="min-h-[34px] rounded-lg border border-slate-200 px-2.5 font-medium hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
                          >
                            Refund
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setDisputeTargetId(disputeTargetId === p.id ? null : p.id)
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium text-slate-600 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-300 cursor-pointer"
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                          <span>Dispute</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {disputeTargetId && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2A3F34] dark:bg-[#0F1A15]">
            <p className="text-xs font-semibold">Report Payment Dispute</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="text"
                value={disputeText}
                onChange={(e) => setDisputeText(e.target.value)}
                placeholder="Explain mobile money deduction or billing discrepancy..."
                className="min-w-[240px] flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#131E19]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!disputeText.trim()) return;
                  onSubmitDispute(disputeTargetId, disputeText.trim());
                  setActionFeedback('Payment dispute logged with iclean Zm billing team.');
                  setDisputeText('');
                  setDisputeTargetId(null);
                }}
                className="min-h-[40px] rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white dark:bg-emerald-600 cursor-pointer"
              >
                Submit Dispute
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
