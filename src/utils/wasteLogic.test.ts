import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookingEstimate,
  evaluateRedemption,
  filterBookingsHistory,
  filterRecyclingCentres,
  getRewardLevel,
  validateAuthCredentials,
  validateBookingInput,
  validateZambianPhone,
} from './wasteLogic';
import { RECYCLING_CENTRES } from '../data/zambiaData';
import { PickupBooking } from '../types/iclean';

test('calculateBookingEstimate computes ZMW pricing, promo discounts, and EcoPoints', () => {
  const std = calculateBookingEstimate({
    category: 'plastic',
    estimatedWeightKg: 10,
    frequency: 'One-time',
    serviceType: 'Residential',
  });
  // base = 25 + 10*3.5 = 60
  assert.equal(std.baseFeeZMW, 60);
  assert.equal(std.finalFeeZMW, 60);
  assert.equal(std.estimatedEcoPoints, 250);
  assert.equal(std.requiresAuthorizedCollector, false);

  const promoWeekly = calculateBookingEstimate({
    category: 'plastic',
    estimatedWeightKg: 10,
    frequency: 'Weekly',
    serviceType: 'Residential',
    promoCode: 'ICLEAN20',
  });
  // base 60, weekly 10% = 6 => 54, promo 20% of 54 = 11 => 43
  assert.equal(promoWeekly.frequencyDiscountZMW, 6);
  assert.equal(promoWeekly.promoDiscountZMW, 11);
  assert.equal(promoWeekly.finalFeeZMW, 43);
  assert.equal(promoWeekly.promoApplied, 'ICLEAN20');
});

test('electronic, construction, and hazardous waste enforce collector authorization tiers', () => {
  const ewaste = calculateBookingEstimate({
    category: 'electronic',
    estimatedWeightKg: 5,
    frequency: 'One-time',
    serviceType: 'Residential',
  });
  assert.equal(ewaste.handlingTier, 'authorized_heavy');
  assert.equal(ewaste.requiresAuthorizedCollector, true);
  assert.equal(ewaste.isRegulatedHazardous, false);

  const construction = calculateBookingEstimate({
    category: 'construction',
    estimatedWeightKg: 50,
    frequency: 'One-time',
    serviceType: 'Commercial',
  });
  assert.equal(construction.handlingTier, 'authorized_heavy');
  assert.equal(construction.requiresAuthorizedCollector, true);

  const hazardous = calculateBookingEstimate({
    category: 'hazardous_medical',
    estimatedWeightKg: 5,
    frequency: 'One-time',
    serviceType: 'Commercial',
  });
  assert.equal(hazardous.handlingTier, 'regulated_hazardous');
  assert.equal(hazardous.isRegulatedHazardous, true);
});

test('validateBookingInput rejects invalid weight or short addresses', () => {
  const invalid = validateBookingInput({
    estimatedWeightKg: 0,
    address: 'Ab',
    scheduledDate: '',
    scheduledTime: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.weight);
  assert.ok(invalid.errors.address);
  assert.ok(invalid.errors.date);

  const valid = validateBookingInput({
    estimatedWeightKg: 12,
    address: 'Plot 214 Independence Ave, Lusaka',
    scheduledDate: '2026-11-25',
    scheduledTime: '08:00 - 10:00',
  });
  assert.equal(valid.valid, true);
});

test('Zambian phone and auth credentials validation works accurately', () => {
  assert.equal(validateZambianPhone('+260 977 412 890'), true);
  assert.equal(validateZambianPhone('0966123456'), true);
  assert.equal(validateZambianPhone('0771234567'), true);
  assert.equal(validateZambianPhone('12345'), false);

  const badEmail = validateAuthCredentials({
    mode: 'email',
    identifier: 'not-an-email',
    password: 'password123',
    isRegister: true,
  });
  assert.equal(badEmail.valid, false);

  const goodPhone = validateAuthCredentials({
    mode: 'phone',
    identifier: '+260977112233',
    password: 'secret12',
    isRegister: true,
  });
  assert.equal(goodPhone.valid, true);
});

test('evaluateRedemption enforces balance and anti-fraud velocity limits', () => {
  const ok = evaluateRedemption({
    currentBalance: 1000,
    pointsCost: 300,
    recentRedemptionsCountLastHour: 1,
  });
  assert.equal(ok.allowed, true);
  assert.equal(ok.newBalance, 700);

  const lowBalance = evaluateRedemption({
    currentBalance: 200,
    pointsCost: 300,
    recentRedemptionsCountLastHour: 0,
  });
  assert.equal(lowBalance.allowed, false);

  const fraudFlag = evaluateRedemption({
    currentBalance: 5000,
    pointsCost: 250,
    recentRedemptionsCountLastHour: 5,
  });
  assert.equal(fraudFlag.allowed, false);
  assert.match(fraudFlag.reason || '', /fraud guard/i);
});

test('getRewardLevel returns accurate progression tiers', () => {
  assert.equal(getRewardLevel(150).levelName, 'Green Seed');
  assert.equal(getRewardLevel(950).levelName, 'Savanna Recycler');
  assert.equal(getRewardLevel(2500).levelName, 'Zambezi Steward');
  assert.equal(getRewardLevel(5200).levelName, 'Copper Guardian');
});

test('filterRecyclingCentres filters by province and material type', () => {
  const lusakaPlastic = filterRecyclingCentres(RECYCLING_CENTRES, {
    province: 'Lusaka',
    material: 'plastic',
  });
  assert.equal(lusakaPlastic.length, 2);

  const copperbeltEwaste = filterRecyclingCentres(RECYCLING_CENTRES, {
    province: 'Copperbelt',
    material: 'electronic',
  });
  assert.equal(copperbeltEwaste.length, 1);
  assert.equal(copperbeltEwaste[0].district, 'Kitwe');
});

test('filterBookingsHistory filters by tab and waste category', () => {
  const sampleBookings: PickupBooking[] = [
    {
      id: '1',
      reference: 'ICZ-1',
      category: 'plastic',
      quantityLabel: '3 bags',
      estimatedWeightKg: 10,
      photoUrls: [],
      province: 'Lusaka',
      district: 'Lusaka',
      township: 'Kabulonga',
      address: 'Plot 1',
      landmark: 'Mall',
      lat: -15.4,
      lng: 28.3,
      scheduledDate: '2026-11-24',
      scheduledTime: '09:00',
      frequency: 'One-time',
      serviceType: 'Residential',
      instructions: '',
      status: 'En Route',
      estimatedFeeZMW: 60,
      discountZMW: 0,
      finalFeeZMW: 60,
      paymentMethod: 'Airtel Money',
      paymentStatus: 'Paid',
      paymentRef: 'PAY-1',
      ecoPointsAwarded: 250,
      createdAt: '2026-11-22',
    },
    {
      id: '2',
      reference: 'ICZ-2',
      category: 'glass',
      quantityLabel: '2 crates',
      estimatedWeightKg: 15,
      photoUrls: [],
      province: 'Lusaka',
      district: 'Lusaka',
      township: 'Roma',
      address: 'Plot 2',
      landmark: 'Gate',
      lat: -15.4,
      lng: 28.3,
      scheduledDate: '2026-11-10',
      scheduledTime: '14:00',
      frequency: 'One-time',
      serviceType: 'Residential',
      instructions: '',
      status: 'Completed',
      estimatedFeeZMW: 85,
      discountZMW: 0,
      finalFeeZMW: 85,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      paymentRef: 'PAY-2',
      ecoPointsAwarded: 330,
      createdAt: '2026-11-10',
    },
  ];

  const upcoming = filterBookingsHistory(sampleBookings, {
    tab: 'upcoming',
    category: 'all',
  });
  assert.equal(upcoming.length, 1);
  assert.equal(upcoming[0].reference, 'ICZ-1');

  const completedGlass = filterBookingsHistory(sampleBookings, {
    tab: 'completed',
    category: 'glass',
  });
  assert.equal(completedGlass.length, 1);
  assert.equal(completedGlass[0].reference, 'ICZ-2');
});

import { aggregateMonthlyWasteTrend } from './wasteLogic';

test('aggregateMonthlyWasteTrend adds completed recyclable and non-recyclable bookings accurately', () => {
  const sample: PickupBooking[] = [
    {
      id: 'm1',
      reference: 'ICZ-M1',
      category: 'plastic',
      quantityLabel: '3 bags',
      estimatedWeightKg: 20,
      photoUrls: [],
      province: 'Lusaka',
      district: 'Lusaka',
      township: 'Kabulonga',
      address: 'Plot 1',
      landmark: 'Mall',
      lat: -15.4,
      lng: 28.3,
      scheduledDate: '2026-11-16',
      scheduledTime: '09:00',
      frequency: 'One-time',
      serviceType: 'Residential',
      instructions: '',
      status: 'Completed',
      estimatedFeeZMW: 95,
      discountZMW: 0,
      finalFeeZMW: 95,
      paymentMethod: 'Airtel Money',
      paymentStatus: 'Paid',
      paymentRef: 'PAY-M1',
      ecoPointsAwarded: 500,
      createdAt: '2026-11-16',
    },
    {
      id: 'm2',
      reference: 'ICZ-M2',
      category: 'general_household',
      quantityLabel: '2 bins',
      estimatedWeightKg: 10,
      photoUrls: [],
      province: 'Lusaka',
      district: 'Lusaka',
      township: 'Kabulonga',
      address: 'Plot 1',
      landmark: 'Mall',
      lat: -15.4,
      lng: 28.3,
      scheduledDate: '2026-11-18',
      scheduledTime: '11:00',
      frequency: 'One-time',
      serviceType: 'Residential',
      instructions: '',
      status: 'Completed',
      estimatedFeeZMW: 80,
      discountZMW: 0,
      finalFeeZMW: 80,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      paymentRef: 'PAY-M2',
      ecoPointsAwarded: 50,
      createdAt: '2026-11-18',
    },
    {
      id: 'm3',
      reference: 'ICZ-M3',
      category: 'plastic',
      quantityLabel: '1 bag',
      estimatedWeightKg: 50,
      photoUrls: [],
      province: 'Lusaka',
      district: 'Lusaka',
      township: 'Kabulonga',
      address: 'Plot 1',
      landmark: 'Mall',
      lat: -15.4,
      lng: 28.3,
      scheduledDate: '2026-11-23',
      scheduledTime: '09:00',
      frequency: 'One-time',
      serviceType: 'Residential',
      instructions: '',
      status: 'En Route',
      estimatedFeeZMW: 200,
      discountZMW: 0,
      finalFeeZMW: 200,
      paymentMethod: 'Cash',
      paymentStatus: 'Pending',
      paymentRef: 'PAY-M3',
      ecoPointsAwarded: 1250,
      createdAt: '2026-11-23',
    },
  ];

  const series = aggregateMonthlyWasteTrend(sample, new Date('2026-11-22T00:00:00Z'));
  assert.equal(series.length, 6);
  const nov = series.find((p) => p.monthKey === '2026-11');
  assert.ok(nov);
  // Real zero-baseline Nov: 20 plastic (recyclable) + 10 general (not recyclable), ignores En Route m3
  assert.equal(nov.collectedKg, 30);
  assert.equal(nov.recycledKg, 20);
  assert.equal(nov.recoveryRatePct, 67);
});

import {
  calculateDropOffPoints,
  calculateWeighbridgeSettlement,
  computeEnvironmentalImpactSummary,
  searchWasteSortingGuide,
} from './wasteLogic';
import { WASTE_SORTING_GUIDE } from '../data/zambiaData';

test('searchWasteSortingGuide filters by keyword and handling/recyclable flags', () => {
  const batteryMatches = searchWasteSortingGuide(WASTE_SORTING_GUIDE, {
    query: 'battery',
    filter: 'all',
  });
  assert.equal(batteryMatches.length, 1);
  assert.equal(batteryMatches[0].categoryId, 'electronic');

  const specialOnly = searchWasteSortingGuide(WASTE_SORTING_GUIDE, {
    query: '',
    filter: 'special',
  });
  assert.ok(specialOnly.length >= 3);
  assert.ok(
    specialOnly.every(
      (i) =>
        i.handlingTier === 'authorized_heavy' ||
        i.handlingTier === 'regulated_hazardous'
    )
  );

  const nonRecyclable = searchWasteSortingGuide(WASTE_SORTING_GUIDE, {
    query: '',
    filter: 'non_recyclable',
  });
  assert.ok(nonRecyclable.every((i) => !i.recyclable));
});

test('computeEnvironmentalImpactSummary computes diversion metrics and top material streams', () => {
  const sample: PickupBooking[] = [
    {
      id: 'i1',
      reference: 'ICZ-I1',
      category: 'cardboard',
      quantityLabel: '6 bundles',
      estimatedWeightKg: 24,
      photoUrls: [],
      province: 'Lusaka',
      district: 'Lusaka',
      township: 'Kabulonga',
      address: 'Plot 1',
      landmark: 'Mall',
      lat: -15.4,
      lng: 28.3,
      scheduledDate: '2026-11-16',
      scheduledTime: '10:00',
      frequency: 'One-time',
      serviceType: 'Residential',
      instructions: '',
      status: 'Completed',
      estimatedFeeZMW: 92,
      discountZMW: 0,
      finalFeeZMW: 92,
      paymentMethod: 'Airtel Money',
      paymentStatus: 'Paid',
      paymentRef: 'PAY-I1',
      ecoPointsAwarded: 480,
      createdAt: '2026-11-16',
    },
    {
      id: 'i2',
      reference: 'ICZ-I2',
      category: 'general_household',
      quantityLabel: '1 bin',
      estimatedWeightKg: 16,
      photoUrls: [],
      province: 'Lusaka',
      district: 'Lusaka',
      township: 'Kabulonga',
      address: 'Plot 1',
      landmark: 'Mall',
      lat: -15.4,
      lng: 28.3,
      scheduledDate: '2026-11-17',
      scheduledTime: '10:00',
      frequency: 'One-time',
      serviceType: 'Residential',
      instructions: '',
      status: 'Completed',
      estimatedFeeZMW: 113,
      discountZMW: 0,
      finalFeeZMW: 113,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      paymentRef: 'PAY-I2',
      ecoPointsAwarded: 80,
      createdAt: '2026-11-17',
    },
  ];

  const impact = computeEnvironmentalImpactSummary(sample);
  assert.equal(impact.completedPickupsCount, 2);
  assert.equal(impact.totalCollectedKg, 40);
  assert.equal(impact.totalRecycledKg, 24);
  assert.equal(impact.diversionRatePct, 60);
  assert.equal(impact.co2SavedKg, Math.round(24 * 1.85));
  assert.equal(impact.topStreams[0].categoryId, 'cardboard');
  assert.equal(impact.topStreams[0].sharePct, 60);
});

test('calculateWeighbridgeSettlement and calculateDropOffPoints validate and calculate points', () => {
  assert.equal(calculateDropOffPoints('metal', 10), 350);

  const bad = calculateWeighbridgeSettlement({
    category: 'plastic',
    actualWeightKg: 0,
    existingEstimatedPoints: 450,
  });
  assert.equal(bad.valid, false);

  const settled = calculateWeighbridgeSettlement({
    category: 'plastic',
    actualWeightKg: 22,
    existingEstimatedPoints: 450,
  });
  assert.equal(settled.valid, true);
  assert.equal(settled.finalEcoPoints, 550);
  assert.equal(settled.pointsDelta, 100);
});


