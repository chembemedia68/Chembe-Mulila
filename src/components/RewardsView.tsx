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
        <h1 className="text-2xl font-bold text-[#0F1C16] sm:text-3xl dark:text-[#EFF5F2]">
          EcoPoints & Rewards Wallet
        </h1>
        <p className="mt-1 text-sm text-[#66786F] dark:text-[#8EA398]">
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
        <div className="ui-panel p-5">
          <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Current Points Balance</p>
          <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#0C7448] dark:text-[#2FB377]">
            {user.currentPointsBalance.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">Available to redeem</p>
        </div>

        <div className="ui-panel p-5">
          <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Total Points Earned</p>
          <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {user.totalPointsEarned.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
            Verified ledger +{ledgerTotals.totalEarned} / -{ledgerTotals.totalRedeemed}
          </p>
        </div>

        <div className="ui-panel p-5">
          <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Reward Level</p>
          <p className="mt-2 text-xl font-bold text-[#B85D17] dark:text-[#E58E49]">{level.levelName}</p>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EFF3F0] dark:bg-[#16231E]">
            <div
              className="h-full rounded-full bg-[#B85D17] transition-all duration-300 dark:bg-[#E58E49]"
              style={{ width: `${level.progressPercent}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[#66786F] dark:text-[#8EA398]">
            {level.nextLevelName
              ? `${level.pointsToNext} pts to ${level.nextLevelName}`
              : 'Top tier reached'}
          </p>
        </div>

        <div className="ui-panel p-5">
          <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Referral Rewards (+200 pts)</p>
          <p className="mt-2 font-mono-tabular text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            {user.referralCode}
          </p>
          <button
            type="button"
            onClick={handleCopyReferral}
            className="mt-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#DFE6E1] px-3 text-xs font-semibold text-[#0F1C16] hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] cursor-pointer"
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
          <h2 className="text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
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
                  className="ui-panel-interactive flex flex-col justify-between p-5"
                >
                  <div>
                    <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">
                      {item.partner} · {item.category}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#52635A] dark:text-[#98ADA2]">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#EFF3F0] pt-3.5 dark:border-[#1C2B24]">
                    <span className="font-mono-tabular text-sm font-bold text-[#B85D17] dark:text-[#E58E49]">
                      {item.pointsCost} pts
                    </span>
                    <button
                      type="button"
                      disabled={!previewCheck.allowed}
                      onClick={() => {
                        const res = onRedeemReward(item);
                        setRedeemFeedback({ ok: res.ok, msg: res.message });
                      }}
                      className="ui-btn-primary inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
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
          <div className="ui-panel p-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#0C7448] dark:text-[#2FB377]" />
              <h2 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                Points Calculator by Material
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="calc-mat" className="mb-1 block text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                  Material Type
                </label>
                <select
                  id="calc-mat"
                  value={calcCategory}
                  onChange={(e) => setCalcCategory(e.target.value as WasteCategoryId)}
                  className="w-full min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
                >
                  {WASTE_CATEGORIES.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.ecoPointsPerKg} pts/kg)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="calc-kg" className="mb-1 block text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                  Weight (kg)
                </label>
                <input
                  id="calc-kg"
                  type="number"
                  min={1}
                  value={calcKg}
                  onChange={(e) => setCalcKg(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-[#DFE6E1] bg-white px-3 font-mono-tabular text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#0D1612] dark:text-[#EFF5F2]"
                />
              </div>
              <div className="ui-inset p-4">
                <p className="text-xs font-medium text-[#66786F] dark:text-[#8EA398]">Estimated Reward</p>
                <p className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#0C7448] dark:text-[#2FB377]">
                  +{calcPoints} EcoPoints
                </p>
              </div>
            </div>
          </div>

          <div className="ui-panel p-6">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#B85D17] dark:text-[#E58E49]" />
              <h2 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                Recycling Achievements
              </h2>
            </div>
            <div className="mt-3 divide-y divide-[#EFF3F0] dark:divide-[#1C2B24]">
              {achievements.map((a) => (
                <div key={a.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">{a.title}</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        a.unlocked
                          ? 'text-[#0C7448] dark:text-[#2FB377]'
                          : 'text-[#86978E] dark:text-[#667C71]'
                      }`}
                    >
                      {a.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#66786F] dark:text-[#8EA398]">{a.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Redemption History & Transaction Audit Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="ui-panel lg:col-span-5 p-6">
          <h2 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
            Reward Redemption History
          </h2>
          {redemptions.length === 0 ? (
            <div className="py-10 text-center">
              <Gift className="mx-auto h-8 w-8 text-[#9AAEA4] dark:text-[#4D6358]" />
              <p className="mt-2.5 text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                No redeemed vouchers yet
              </p>
              <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
                Earn EcoPoints from verified recycling pickups to unlock rewards.
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[#EFF3F0] text-xs dark:divide-[#1C2B24]">
              {redemptions.map((r) => (
                <div key={r.id} className="py-3">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">{r.title}</span>
                    <span className="font-mono-tabular font-semibold text-[#B85D17] dark:text-[#E58E49]">
                      -{r.pointsSpent} pts
                    </span>
                  </div>
                  <p className="mt-1 font-mono-tabular text-[#66786F] dark:text-[#8EA398]">
                    Code: {r.voucherCode} · Expires {r.expiresAt} · {r.status}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ui-panel lg:col-span-7 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
              Points Transaction & Integrity Ledger
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#66786F] dark:text-[#8EA398]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0C7448] dark:text-[#2FB377]" />
              Verified Audit Active
            </span>
          </div>
          {transactions.length === 0 ? (
            <div className="py-10 text-center">
              <TrendingUp className="mx-auto h-8 w-8 text-[#9AAEA4] dark:text-[#4D6358]" />
              <p className="mt-2.5 text-xs font-semibold text-[#0F1C16] dark:text-[#EFF5F2]">
                Your EcoPoints ledger is empty
              </p>
              <p className="mt-1 text-xs text-[#66786F] dark:text-[#8EA398]">
                Earned points and voucher redemptions will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#DFE6E1] text-[#66786F] dark:border-[#203129] dark:text-[#8EA398]">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Date</th>
                    <th className="py-2 pr-3 font-semibold">Activity</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 text-right font-semibold">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3F0] dark:divide-[#1C2B24]">
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-[#F7FAF8] dark:hover:bg-[#15211C]"
                    >
                      <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap text-[#66786F] dark:text-[#8EA398]">
                        {tx.date}
                      </td>
                      <td className="py-2.5 pr-3 text-[#0F1C16] dark:text-[#EFF5F2]">{tx.description}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap text-[#52635A] dark:text-[#98ADA2]">
                        {tx.status}
                      </td>
                      <td
                        className={`py-2.5 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                          tx.points > 0
                            ? 'text-[#0C7448] dark:text-[#2FB377]'
                            : 'text-[#33443C] dark:text-[#B4C4BC]'
                        }`}
                      >
                        {tx.points > 0 ? `+${tx.points}` : tx.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
