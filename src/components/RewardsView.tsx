import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Copy,
  Gift,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { REWARDS_CATALOGUE, WASTE_CATEGORIES } from '../data/zambiaData';
import {
  EcoPointsTransaction,
  PickupBooking,
  RewardItem,
  RewardRedemption,
  UserProfile,
  WasteCategoryId,
} from '../types/iclean';
import {
  calculateLedgerTotals,
  computeEnvironmentalImpactSummary,
  evaluateRedemption,
  getRewardLevel,
  getWasteCategoryInfo,
} from '../utils/wasteLogic';

interface RewardsViewProps {
  user: UserProfile;
  bookings?: PickupBooking[];
  transactions: EcoPointsTransaction[];
  redemptions: RewardRedemption[];
  onRedeemReward: (item: RewardItem) => { ok: boolean; message: string };
}

export const RewardsView: React.FC<RewardsViewProps> = ({
  user,
  bookings = [],
  transactions,
  redemptions,
  onRedeemReward,
}) => {
  const [calcCategory, setCalcCategory] = useState<WasteCategoryId>('plastic');
  const [calcKg, setCalcKg] = useState(10);
  const [redeemFeedback, setRedeemFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const level = getRewardLevel(user.totalPointsEarned);
  const ledgerTotals = calculateLedgerTotals(transactions);
  const calcCatInfo = getWasteCategoryInfo(calcCategory);
  const calcPoints = Math.round(Math.max(0, calcKg) * calcCatInfo.ecoPointsPerKg);

  const expiringSoon = redemptions.filter((r) => r.status === 'Expiring Soon');

  const impact = computeEnvironmentalImpactSummary(bookings);
  const hasEwastePickup = bookings.some(
    (b) => b.category === 'electronic' && b.status === 'Completed'
  );

  const achievements = [
    {
      id: 'ach-1',
      title: 'First 50 kg Recycled',
      desc: 'Diverted 50+ kg of sorted household recyclables.',
      unlocked: impact.totalRecycledKg >= 50,
    },
    {
      id: 'ach-2',
      title: 'Zero-Contamination Streak',
      desc: '3 consecutive pickups verified without rejected bags.',
      unlocked: impact.completedPickupsCount >= 3,
    },
    {
      id: 'ach-3',
      title: 'E-Waste Safe Steward',
      desc: 'Dispatched electronics via ZEMA-certified collector.',
      unlocked: hasEwastePickup,
    },
    {
      id: 'ach-4',
      title: 'Copper Guardian (5,000 pts)',
      desc: 'Reach 5,000 lifetime EcoPoints across Zambia.',
      unlocked: user.totalPointsEarned >= 5000,
    },
  ];

  const handleCopyReferral = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(user.referralCode).catch(() => {});
    }
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          EcoPoints & Rewards Wallet
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Earn points from verified recycling pickups and redeem for airtime, groceries, and fee discounts.
        </p>
      </div>

      {/* Expiry Notification */}
      {expiringSoon.length > 0 && (
        <div
          role="note"
          className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Reward Expiry Alert: <strong>{expiringSoon[0].title}</strong> ({expiringSoon[0].voucherCode}) expires on {expiringSoon[0].expiresAt}.
          </span>
        </div>
      )}

      {/* Wallet & Tier Overview */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Current Points Balance</p>
          <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#0F7A4D] dark:text-emerald-400">
            {user.currentPointsBalance.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">Available to redeem</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Points Earned</p>
          <p className="mt-2 font-mono-tabular text-3xl font-bold text-slate-900 dark:text-white">
            {user.totalPointsEarned.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Verified ledger +{ledgerTotals.totalEarned} / -{ledgerTotals.totalRedeemed}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Reward Level</p>
          <p className="mt-2 text-xl font-bold text-[#C2651A]">{level.levelName}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0F1A15]">
            <div
              className="h-full bg-[#C2651A]"
              style={{ width: `${level.progressPercent}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {level.nextLevelName
              ? `${level.pointsToNext} pts to ${level.nextLevelName}`
              : 'Top tier reached'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Referral Rewards (+200 pts)</p>
          <p className="mt-2 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
            {user.referralCode}
          </p>
          <button
            type="button"
            onClick={handleCopyReferral}
            className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{copiedRef ? 'Copied Code' : 'Copy Referral Code'}</span>
          </button>
        </div>
      </section>

      {redeemFeedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            redeemFeedback.ok
              ? 'border-[#0F7A4D]/30 bg-[#EAF4EE] text-[#0F7A4D] dark:bg-[#162C22] dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{redeemFeedback.msg}</span>
        </div>
      )}

      {/* Rewards Catalogue + Material Calculator */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="lg:col-span-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Rewards Catalogue
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {REWARDS_CATALOGUE.map((item) => {
              const previewCheck = evaluateRedemption({
                currentBalance: user.currentPointsBalance,
                pointsCost: item.pointsCost,
                recentRedemptionsCountLastHour: 0,
              });
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#131E19]"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.partner} · {item.category}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-[#22342B]">
                    <span className="font-mono-tabular text-sm font-bold text-[#C2651A]">
                      {item.pointsCost} pts
                    </span>
                    <button
                      type="button"
                      disabled={!previewCheck.allowed}
                      onClick={() => {
                        const res = onRedeemReward(item);
                        setRedeemFeedback({ ok: res.ok, msg: res.message });
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white hover:bg-[#0C643F] disabled:opacity-45 cursor-pointer"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      <span>Redeem</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Material Points Calculator + Achievements */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#0F7A4D]" />
              <h2 className="text-base font-bold">Points Calculator by Material</h2>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="calc-mat" className="mb-1 block text-xs font-semibold">
                  Material Type
                </label>
                <select
                  id="calc-mat"
                  value={calcCategory}
                  onChange={(e) => setCalcCategory(e.target.value as WasteCategoryId)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  {WASTE_CATEGORIES.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.ecoPointsPerKg} pts/kg)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="calc-kg" className="mb-1 block text-xs font-semibold">
                  Weight (kg)
                </label>
                <input
                  id="calc-kg"
                  type="number"
                  min={1}
                  value={calcKg}
                  onChange={(e) => setCalcKg(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 font-mono-tabular text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
              <div className="rounded-xl bg-[#EAF4EE] p-3.5 dark:bg-[#162C22]">
                <p className="text-xs text-slate-600 dark:text-slate-300">Estimated Reward</p>
                <p className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#0F7A4D] dark:text-emerald-400">
                  +{calcPoints} EcoPoints
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#C2651A]" />
              <h2 className="text-base font-bold">Recycling Achievements</h2>
            </div>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-[#22342B]">
              {achievements.map((a) => (
                <div key={a.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">{a.title}</span>
                    <span
                      className={
                        a.unlocked
                          ? 'font-semibold text-[#0F7A4D] dark:text-emerald-400'
                          : 'text-slate-400'
                      }
                    >
                      {a.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">{a.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Redemption History & Transaction Audit Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
          <h2 className="text-base font-bold">Reward Redemption History</h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-[#22342B]">
            {redemptions.map((r) => (
              <div key={r.id} className="py-3">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{r.title}</span>
                  <span className="font-mono-tabular font-semibold text-[#C2651A]">
                    -{r.pointsSpent} pts
                  </span>
                </div>
                <p className="mt-1 font-mono-tabular text-slate-500 dark:text-slate-400">
                  Code: {r.voucherCode} · Expires {r.expiresAt} · {r.status}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Points Transaction & Integrity Ledger</h2>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0F7A4D]" />
              Fraud Guard & Admin Audit Active
            </span>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-[#22342B]">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Activity</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#22342B]">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap">{tx.date}</td>
                    <td className="py-2.5 pr-3">{tx.description}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{tx.status}</td>
                    <td
                      className={`py-2.5 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                        tx.points > 0
                          ? 'text-[#0F7A4D] dark:text-emerald-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {tx.points > 0 ? `+${tx.points}` : tx.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
