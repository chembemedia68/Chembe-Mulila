import { WASTE_CATEGORIES } from '../data/zambiaData';
import {
  BookingFrequency,
  CollectorHandlingTier,
  EcoPointsTransaction,
  PickupBooking,
  PickupStatus,
  RecyclingCentre,
  ServiceType,
  WasteCategoryId,
  WasteSortingGuideItem,
} from '../types/iclean';

export interface BookingEstimateResult {
  baseFeeZMW: number;
  frequencyDiscountZMW: number;
  promoDiscountZMW: number;
  totalDiscountZMW: number;
  finalFeeZMW: number;
  estimatedEcoPoints: number;
  handlingTier: CollectorHandlingTier;
  requiresAuthorizedCollector: boolean;
  isRegulatedHazardous: boolean;
  promoApplied: string | null;
}

const PROMO_CODES: Record<string, { rate: number; maxDiscountZMW: number }> = {
  ICLEAN20: { rate: 0.2, maxDiscountZMW: 45 },
  LUSAKA10: { rate: 0.1, maxDiscountZMW: 30 },
  ECOWEEK: { rate: 0.15, maxDiscountZMW: 35 },
};

export function getWasteCategoryInfo(categoryId: WasteCategoryId) {
  return (
    WASTE_CATEGORIES.find((c) => c.id === categoryId) ?? WASTE_CATEGORIES[0]
  );
}

export function calculateBookingEstimate(params: {
  category: WasteCategoryId;
  estimatedWeightKg: number;
  frequency: BookingFrequency;
  serviceType: ServiceType;
  promoCode?: string;
}): BookingEstimateResult {
  const cat = getWasteCategoryInfo(params.category);
  const weight = Math.max(1, Math.min(5000, Number(params.estimatedWeightKg) || 1));

  // Minimum dispatch callout fee ZMW 25 + weight-based rate
  const serviceMultiplier = params.serviceType === 'Commercial' ? 1.25 : 1.0;
  const rawBase = Math.round((25 + weight * cat.baseFeePerKgZMW) * serviceMultiplier);

  // Recurring collection efficiency discount
  let frequencyDiscountRate = 0;
  if (params.frequency === 'Weekly') frequencyDiscountRate = 0.1;
  if (params.frequency === 'Monthly') frequencyDiscountRate = 0.05;
  const frequencyDiscountZMW = Math.round(rawBase * frequencyDiscountRate);

  const afterFreq = rawBase - frequencyDiscountZMW;

  const cleanPromo = (params.promoCode || '').trim().toUpperCase();
  const promoRule = cleanPromo ? PROMO_CODES[cleanPromo] : undefined;
  let promoDiscountZMW = 0;
  if (promoRule) {
    promoDiscountZMW = Math.min(
      promoRule.maxDiscountZMW,
      Math.round(afterFreq * promoRule.rate)
    );
  }

  const totalDiscountZMW = frequencyDiscountZMW + promoDiscountZMW;
  const finalFeeZMW = Math.max(15, rawBase - totalDiscountZMW);
  const estimatedEcoPoints = Math.round(weight * cat.ecoPointsPerKg);

  return {
    baseFeeZMW: rawBase,
    frequencyDiscountZMW,
    promoDiscountZMW,
    totalDiscountZMW,
    finalFeeZMW,
    estimatedEcoPoints,
    handlingTier: cat.handlingTier,
    requiresAuthorizedCollector:
      cat.handlingTier === 'authorized_heavy' ||
      cat.handlingTier === 'regulated_hazardous',
    isRegulatedHazardous: cat.handlingTier === 'regulated_hazardous',
    promoApplied: promoRule ? cleanPromo : null,
  };
}

export function validateBookingInput(input: {
  estimatedWeightKg: number;
  address: string;
  scheduledDate: string;
  scheduledTime: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!Number.isFinite(input.estimatedWeightKg) || input.estimatedWeightKg <= 0) {
    errors.weight = 'Enter a valid estimated weight above 0 kg.';
  } else if (input.estimatedWeightKg > 5000) {
    errors.weight = 'Weight exceeds 5,000 kg single-dispatch limit.';
  }
  if (!input.address.trim() || input.address.trim().length < 5) {
    errors.address = 'Provide a street or plot address (minimum 5 characters).';
  }
  if (!input.scheduledDate) {
    errors.date = 'Select a preferred collection date.';
  }
  if (!input.scheduledTime) {
    errors.time = 'Select a preferred collection time slot.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateZambianPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  // Matches +26097xxxxxxx, +26077xxxxxxx, 097xxxxxxx, 096xxxxxxx, 095xxxxxxx, 076xxxxxxx, 077xxxxxxx
  return /^(\+260|0)(9[567]|7[567])\d{7}$/.test(cleaned);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateAuthCredentials(params: {
  mode: 'phone' | 'email';
  identifier: string;
  password: string;
  isRegister?: boolean;
}): { valid: boolean; error?: string } {
  if (params.mode === 'phone') {
    if (!validateZambianPhone(params.identifier)) {
      return {
        valid: false,
        error: 'Enter a valid Zambian mobile number (e.g. +260 977 123 456 or 0977123456).',
      };
    }
  } else {
    if (!validateEmail(params.identifier)) {
      return { valid: false, error: 'Enter a valid email address.' };
    }
  }
  if (params.isRegister && params.password.length < 6) {
    return {
      valid: false,
      error: 'Password must be at least 6 characters long.',
    };
  }
  if (!params.isRegister && !params.password) {
    return { valid: false, error: 'Enter your password to continue.' };
  }
  return { valid: true };
}

export function getRewardLevel(totalPointsEarned: number): {
  levelName: string;
  nextLevelName: string | null;
  progressPercent: number;
  pointsToNext: number;
} {
  if (totalPointsEarned >= 5000) {
    return {
      levelName: 'Copper Guardian',
      nextLevelName: null,
      progressPercent: 100,
      pointsToNext: 0,
    };
  }
  if (totalPointsEarned >= 2000) {
    return {
      levelName: 'Zambezi Steward',
      nextLevelName: 'Copper Guardian',
      progressPercent: Math.round(((totalPointsEarned - 2000) / 3000) * 100),
      pointsToNext: 5000 - totalPointsEarned,
    };
  }
  if (totalPointsEarned >= 500) {
    return {
      levelName: 'Savanna Recycler',
      nextLevelName: 'Zambezi Steward',
      progressPercent: Math.round(((totalPointsEarned - 500) / 1500) * 100),
      pointsToNext: 2000 - totalPointsEarned,
    };
  }
  return {
    levelName: 'Green Seed',
    nextLevelName: 'Savanna Recycler',
    progressPercent: Math.round((totalPointsEarned / 500) * 100),
    pointsToNext: 500 - totalPointsEarned,
  };
}

export function evaluateRedemption(params: {
  currentBalance: number;
  pointsCost: number;
  recentRedemptionsCountLastHour: number;
}): { allowed: boolean; reason?: string; newBalance: number } {
  if (params.pointsCost <= 0) {
    return { allowed: false, reason: 'Invalid reward cost.', newBalance: params.currentBalance };
  }
  if (params.recentRedemptionsCountLastHour >= 5) {
    return {
      allowed: false,
      reason: 'EcoPoints fraud guard: maximum 5 redemptions per hour reached. Pending admin verification.',
      newBalance: params.currentBalance,
    };
  }
  if (params.currentBalance < params.pointsCost) {
    return {
      allowed: false,
      reason: `Need ${params.pointsCost - params.currentBalance} more EcoPoints to redeem.`,
      newBalance: params.currentBalance,
    };
  }
  return {
    allowed: true,
    newBalance: params.currentBalance - params.pointsCost,
  };
}

export function filterRecyclingCentres(
  centres: RecyclingCentre[],
  filters: {
    province?: string;
    district?: string;
    township?: string;
    material?: WasteCategoryId | 'all';
    query?: string;
  }
): RecyclingCentre[] {
  const q = (filters.query || '').trim().toLowerCase();
  return centres.filter((c) => {
    if (filters.province && filters.province !== 'All' && c.province !== filters.province) {
      return false;
    }
    if (filters.district && filters.district !== 'All' && c.district !== filters.district) {
      return false;
    }
    if (filters.township && filters.township !== 'All' && c.township !== filters.township) {
      return false;
    }
    if (
      filters.material &&
      filters.material !== 'all' &&
      !c.acceptedMaterials.includes(filters.material)
    ) {
      return false;
    }
    if (q) {
      const haystack = `${c.name} ${c.province} ${c.district} ${c.township} ${c.address}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterBookingsHistory(
  bookings: PickupBooking[],
  filters: {
    tab: 'all' | 'upcoming' | 'completed' | 'cancelled' | 'missed';
    category: WasteCategoryId | 'all';
    dateFrom?: string;
    dateTo?: string;
  }
): PickupBooking[] {
  return bookings.filter((b) => {
    if (filters.tab === 'upcoming') {
      const active: PickupStatus[] = [
        'Pending',
        'Confirmed',
        'Assigned',
        'En Route',
        'Arrived',
        'Collecting',
      ];
      if (!active.includes(b.status)) return false;
    } else if (filters.tab === 'completed' && b.status !== 'Completed') {
      return false;
    } else if (filters.tab === 'cancelled' && b.status !== 'Cancelled') {
      return false;
    } else if (filters.tab === 'missed' && b.status !== 'Failed') {
      return false;
    }

    if (filters.category !== 'all' && b.category !== filters.category) {
      return false;
    }
    if (filters.dateFrom && b.scheduledDate < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && b.scheduledDate > filters.dateTo) {
      return false;
    }
    return true;
  });
}

export function formatZMW(amount: number): string {
  return `ZMW ${amount.toLocaleString('en-ZM', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function generateRefCode(prefix: string): string {
  const randomPart = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-2026-${randomPart}`;
}

export function calculateLedgerTotals(txs: EcoPointsTransaction[]): {
  totalEarned: number;
  totalRedeemed: number;
  totalReversed: number;
} {
  return txs.reduce(
    (acc, tx) => {
      if (tx.status === 'Reversed') {
        acc.totalReversed += Math.abs(tx.points);
        return acc;
      }
      if (tx.points > 0) acc.totalEarned += tx.points;
      if (tx.points < 0) acc.totalRedeemed += Math.abs(tx.points);
      return acc;
    },
    { totalEarned: 0, totalRedeemed: 0, totalReversed: 0 }
  );
}

export interface MonthlyWasteTrendPoint {
  monthKey: string;
  monthLabel: string;
  collectedKg: number;
  recycledKg: number;
  recoveryRatePct: number;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function buildLastSixMonths(referenceDate?: Date): { monthKey: string; monthLabel: string }[] {
  const anchor = referenceDate ?? new Date();
  const months: { monthKey: string; monthLabel: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    months.push({
      monthKey: `${yyyy}-${mm}`,
      monthLabel: MONTH_NAMES[d.getMonth()],
    });
  }
  return months;
}

export function aggregateMonthlyWasteTrend(
  bookings: PickupBooking[],
  referenceDate?: Date
): MonthlyWasteTrendPoint[] {
  const windowMonths = buildLastSixMonths(referenceDate);
  const buckets = new Map<string, { collectedKg: number; recycledKg: number }>();

  for (const m of windowMonths) {
    buckets.set(m.monthKey, { collectedKg: 0, recycledKg: 0 });
  }

  for (const booking of bookings) {
    if (booking.status !== 'Completed') continue;
    const monthKey = booking.scheduledDate.slice(0, 7);
    const existing = buckets.get(monthKey);
    if (!existing) continue;

    const isRecyclable = getWasteCategoryInfo(booking.category).recyclable;
    const weight = booking.verifiedWeightKg ?? booking.estimatedWeightKg;
    existing.collectedKg += weight;
    if (isRecyclable) {
      existing.recycledKg += weight;
    }
  }

  return windowMonths.map((m) => {
    const totals = buckets.get(m.monthKey) ?? { collectedKg: 0, recycledKg: 0 };
    const rate =
      totals.collectedKg > 0
        ? Math.min(100, Math.round((totals.recycledKg / totals.collectedKg) * 100))
        : 0;
    return {
      monthKey: m.monthKey,
      monthLabel: m.monthLabel,
      collectedKg: totals.collectedKg,
      recycledKg: totals.recycledKg,
      recoveryRatePct: rate,
    };
  });
}

export function searchWasteSortingGuide(
  items: WasteSortingGuideItem[],
  params: {
    query: string;
    filter: 'all' | 'recyclable' | 'special' | 'non_recyclable';
  }
): WasteSortingGuideItem[] {
  const q = params.query.trim().toLowerCase();
  return items.filter((item) => {
    if (params.filter === 'recyclable' && !item.recyclable) return false;
    if (params.filter === 'non_recyclable' && item.recyclable) return false;
    if (
      params.filter === 'special' &&
      item.handlingTier !== 'authorized_heavy' &&
      item.handlingTier !== 'regulated_hazardous'
    ) {
      return false;
    }

    if (q) {
      const cat = getWasteCategoryInfo(item.categoryId);
      const haystack = `${item.itemName} ${item.keywords.join(' ')} ${cat.name} ${item.prepTip}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export interface MaterialStreamBreakdown {
  categoryId: WasteCategoryId;
  categoryName: string;
  weightKg: number;
  sharePct: number;
  recyclable: boolean;
}

export interface EnvironmentalImpactSummary {
  completedPickupsCount: number;
  totalCollectedKg: number;
  totalRecycledKg: number;
  diversionRatePct: number;
  co2SavedKg: number;
  treesSaved: number;
  topStreams: MaterialStreamBreakdown[];
}

export function computeEnvironmentalImpactSummary(
  bookings: PickupBooking[]
): EnvironmentalImpactSummary {
  const completed = bookings.filter((b) => b.status === 'Completed');
  let totalCollectedKg = 0;
  let totalRecycledKg = 0;
  const streamMap = new Map<WasteCategoryId, number>();

  for (const b of completed) {
    const w = b.verifiedWeightKg ?? b.estimatedWeightKg;
    const cat = getWasteCategoryInfo(b.category);
    totalCollectedKg += w;
    if (cat.recyclable) {
      totalRecycledKg += w;
    }
    streamMap.set(b.category, (streamMap.get(b.category) ?? 0) + w);
  }

  const diversionRatePct =
    totalCollectedKg > 0
      ? Math.min(100, Math.round((totalRecycledKg / totalCollectedKg) * 100))
      : 0;
  const co2SavedKg = Math.round(totalRecycledKg * 1.85);
  const treesSaved = totalRecycledKg > 0 ? Math.max(1, Math.round(totalRecycledKg / 12)) : 0;

  const topStreams: MaterialStreamBreakdown[] = Array.from(streamMap.entries())
    .map(([categoryId, weightKg]) => {
      const info = getWasteCategoryInfo(categoryId);
      return {
        categoryId,
        categoryName: info.name,
        weightKg,
        sharePct: totalCollectedKg > 0 ? Math.round((weightKg / totalCollectedKg) * 100) : 0,
        recyclable: info.recyclable,
      };
    })
    .sort((a, b) => b.weightKg - a.weightKg);

  return {
    completedPickupsCount: completed.length,
    totalCollectedKg,
    totalRecycledKg,
    diversionRatePct,
    co2SavedKg,
    treesSaved,
    topStreams,
  };
}

export function calculateDropOffPoints(
  category: WasteCategoryId,
  weightKg: number
): number {
  const cat = getWasteCategoryInfo(category);
  const safeWeight = Math.max(1, Math.min(5000, Number(weightKg) || 1));
  return Math.round(safeWeight * cat.ecoPointsPerKg);
}

export function calculateWeighbridgeSettlement(params: {
  category: WasteCategoryId;
  actualWeightKg: number;
  existingEstimatedPoints: number;
}): {
  valid: boolean;
  error?: string;
  verifiedWeightKg: number;
  finalEcoPoints: number;
  pointsDelta: number;
} {
  if (!Number.isFinite(params.actualWeightKg) || params.actualWeightKg <= 0) {
    return {
      valid: false,
      error: 'Enter verified weighbridge weight above 0 kg.',
      verifiedWeightKg: 0,
      finalEcoPoints: 0,
      pointsDelta: 0,
    };
  }
  if (params.actualWeightKg > 5000) {
    return {
      valid: false,
      error: 'Verified weight cannot exceed 5,000 kg per dispatch.',
      verifiedWeightKg: 0,
      finalEcoPoints: 0,
      pointsDelta: 0,
    };
  }

  const cat = getWasteCategoryInfo(params.category);
  const verifiedWeightKg = Math.round(params.actualWeightKg * 10) / 10;
  const finalEcoPoints = Math.round(verifiedWeightKg * cat.ecoPointsPerKg);
  return {
    valid: true,
    verifiedWeightKg,
    finalEcoPoints,
    pointsDelta: finalEcoPoints - params.existingEstimatedPoints,
  };
}

