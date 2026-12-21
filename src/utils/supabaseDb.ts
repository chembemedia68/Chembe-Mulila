import type { User as AuthUser } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient.js';
import {
  AppNotification,
  DropOffReservation,
  DumpingReport,
  EcoPointsTransaction,
  LanguageCode,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PickupBooking,
  PickupStatus,
  RewardRedemption,
  SavedAddress,
  UserProfile,
  WasteCategoryId,
} from '../types/iclean';

export interface LoadedUserData {
  user: UserProfile;
  darkMode: boolean;
  onboardingCompleted: boolean;
  bookings: PickupBooking[];
  payments: PaymentRecord[];
  pointsTransactions: EcoPointsTransaction[];
  redemptions: RewardRedemption[];
  dumpingReports: DumpingReport[];
  notifications: AppNotification[];
  favouriteCentreIds: string[];
  centreRatings: Record<string, number>;
  dropOffReservations: DropOffReservation[];
  joinedDriveIds: string[];
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function buildReferralCode(userId: string): string {
  const suffix = userId.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `ICZ-${suffix}`;
}

function formatRelativeTime(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return isoDate;
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return isoDate.slice(0, 10);
}

function mapProfileRow(
  row: Record<string, unknown>,
  savedAddresses: SavedAddress[],
  fallbackEmail: string
): UserProfile {
  return {
    id: String(row.id),
    fullName: String(row.full_name || ''),
    phone: String(row.phone || ''),
    email: String(row.email || fallbackEmail || ''),
    avatarUrl: String(row.avatar_url || ''),
    province: String(row.province || 'Lusaka'),
    district: String(row.district || 'Lusaka'),
    township: String(row.township || ''),
    language: (row.language as LanguageCode) || 'en',
    biometricEnabled: Boolean(row.biometric_enabled),
    rememberSession: row.remember_session !== false,
    gpsPermission: row.gps_permission !== false,
    notificationsEnabled: row.notifications_enabled !== false,
    notifySms: row.notify_sms !== false,
    notifyEmail: row.notify_email !== false,
    notifyPromos: Boolean(row.notify_promos),
    shareLocationWithCollector: row.share_location_with_collector !== false,
    accountStatus: row.account_status === 'deactivated' ? 'deactivated' : 'active',
    referralCode: String(row.referral_code || buildReferralCode(String(row.id))),
    totalPointsEarned: Number(row.total_points_earned ?? 0),
    currentPointsBalance: Number(row.current_points_balance ?? 0),
    savedAddresses,
  };
}

function mapAddressRow(row: Record<string, unknown>): SavedAddress {
  return {
    id: String(row.id),
    label: String(row.label || ''),
    province: String(row.province || 'Lusaka'),
    district: String(row.district || 'Lusaka'),
    township: String(row.township || ''),
    streetAddress: String(row.street_address || ''),
    landmark: String(row.landmark || ''),
    lat: Number(row.lat ?? -15.4167),
    lng: Number(row.lng ?? 28.2833),
    isDefault: Boolean(row.is_default),
  };
}

function mapBookingRow(row: Record<string, unknown>): PickupBooking {
  return {
    id: String(row.id),
    reference: String(row.reference),
    category: row.category as WasteCategoryId,
    quantityLabel: String(row.quantity_label || ''),
    estimatedWeightKg: Number(row.estimated_weight_kg ?? 0),
    verifiedWeightKg:
      row.verified_weight_kg != null ? Number(row.verified_weight_kg) : undefined,
    photoUrls: Array.isArray(row.photo_urls) ? (row.photo_urls as string[]) : [],
    province: String(row.province || 'Lusaka'),
    district: String(row.district || 'Lusaka'),
    township: String(row.township || ''),
    address: String(row.address || ''),
    landmark: String(row.landmark || ''),
    lat: Number(row.lat ?? -15.4167),
    lng: Number(row.lng ?? 28.2833),
    scheduledDate: String(row.scheduled_date || ''),
    scheduledTime: String(row.scheduled_time || ''),
    frequency: (row.frequency as PickupBooking['frequency']) || 'One-time',
    serviceType: (row.service_type as PickupBooking['serviceType']) || 'Residential',
    instructions: String(row.instructions || ''),
    status: (row.status as PickupStatus) || 'Pending',
    collectorId: row.collector_id ? String(row.collector_id) : undefined,
    estimatedFeeZMW: Number(row.estimated_fee_zmw ?? 0),
    discountZMW: Number(row.discount_zmw ?? 0),
    finalFeeZMW: Number(row.final_fee_zmw ?? 0),
    promoCode: row.promo_code ? String(row.promo_code) : undefined,
    paymentMethod: (row.payment_method as PaymentMethod) || 'Airtel Money',
    paymentStatus: (row.payment_status as PaymentStatus) || 'Pending',
    paymentRef: String(row.payment_ref || ''),
    ecoPointsAwarded: Number(row.eco_points_awarded ?? 0),
    evidencePhotoUrl: row.evidence_photo_url ? String(row.evidence_photo_url) : undefined,
    customerRating: row.customer_rating != null ? Number(row.customer_rating) : undefined,
    customerReview: row.customer_review ? String(row.customer_review) : undefined,
    issueReported: row.issue_reported ? String(row.issue_reported) : undefined,
    createdAt: row.created_at
      ? String(row.created_at).slice(0, 16).replace('T', ' ')
      : '',
  };
}

function mapPaymentRow(row: Record<string, unknown>): PaymentRecord {
  return {
    id: String(row.id),
    reference: String(row.reference),
    bookingRef: String(row.booking_ref),
    date: String(row.payment_date || ''),
    amountZMW: Number(row.amount_zmw ?? 0),
    discountZMW: Number(row.discount_zmw ?? 0),
    method: (row.method as PaymentMethod) || 'Airtel Money',
    status: (row.status as PaymentStatus) || 'Pending',
    promoCode: row.promo_code ? String(row.promo_code) : undefined,
    refundRequested: Boolean(row.refund_requested),
    disputeNote: row.dispute_note ? String(row.dispute_note) : undefined,
  };
}

function mapPointsTxRow(row: Record<string, unknown>): EcoPointsTransaction {
  return {
    id: String(row.id),
    date: String(row.tx_date || ''),
    description: String(row.description || ''),
    type: (row.type as EcoPointsTransaction['type']) || 'earn',
    points: Number(row.points ?? 0),
    reference: String(row.reference || ''),
    status: (row.status as EcoPointsTransaction['status']) || 'Verified',
  };
}

function mapRedemptionRow(row: Record<string, unknown>): RewardRedemption {
  return {
    id: String(row.id),
    rewardId: String(row.reward_id || ''),
    title: String(row.title || ''),
    pointsSpent: Number(row.points_spent ?? 0),
    voucherCode: String(row.voucher_code || ''),
    redeemedAt: String(row.redeemed_at || ''),
    expiresAt: String(row.expires_at || ''),
    status: (row.status as RewardRedemption['status']) || 'Active',
  };
}

function mapDumpingRow(row: Record<string, unknown>): DumpingReport {
  return {
    id: String(row.id),
    reference: String(row.reference),
    province: String(row.province || 'Lusaka'),
    district: String(row.district || 'Lusaka'),
    locationDescription: String(row.location_description || ''),
    lat: Number(row.lat ?? -15.4167),
    lng: Number(row.lng ?? 28.2833),
    category: (row.category as WasteCategoryId) || 'general_household',
    photoUrl: String(row.photo_url || ''),
    anonymous: Boolean(row.anonymous),
    duplicateOfRef: row.duplicate_of_ref ? String(row.duplicate_of_ref) : undefined,
    authorityReferred: row.authority_referred ? String(row.authority_referred) : undefined,
    status: (row.status as DumpingReport['status']) || 'Submitted',
    createdAt: row.created_at
      ? String(row.created_at).slice(0, 16).replace('T', ' ')
      : '',
  };
}

function mapDropOffRow(row: Record<string, unknown>): DropOffReservation {
  return {
    id: String(row.id),
    reference: String(row.reference),
    centreId: String(row.centre_id),
    centreName: String(row.centre_name || ''),
    category: (row.category as WasteCategoryId) || 'plastic',
    estimatedWeightKg: Number(row.estimated_weight_kg ?? 0),
    scheduledDate: String(row.scheduled_date || ''),
    timeWindow: String(row.time_window || ''),
    estimatedPoints: Number(row.estimated_points ?? 0),
    status: (row.status as DropOffReservation['status']) || 'Reserved',
    createdAt: row.created_at
      ? String(row.created_at).slice(0, 16).replace('T', ' ')
      : '',
  };
}

function mapNotificationRow(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id),
    title: String(row.title || ''),
    body: String(row.body || ''),
    time: row.created_at ? formatRelativeTime(String(row.created_at)) : 'Just now',
    read: Boolean(row.read),
    kind: (row.kind as AppNotification['kind']) || 'announcement',
  };
}

export async function ensureUserProfile(
  authUser: AuthUser,
  overrides?: Partial<UserProfile>
): Promise<Record<string, unknown>> {
  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (fetchError) {
    throw fetchError;
  }
  if (existing) {
    return existing as Record<string, unknown>;
  }

  const metaName =
    typeof authUser.user_metadata?.full_name === 'string' &&
    authUser.user_metadata.full_name.trim()
      ? authUser.user_metadata.full_name.trim()
      : authUser.email?.split('@')[0] || '';

  const newRow = {
    id: authUser.id,
    full_name: overrides?.fullName ?? metaName,
    phone: overrides?.phone ?? authUser.phone ?? '',
    email: overrides?.email ?? authUser.email ?? '',
    avatar_url: overrides?.avatarUrl ?? '',
    province: overrides?.province ?? 'Lusaka',
    district: overrides?.district ?? 'Lusaka',
    township: overrides?.township ?? '',
    language: overrides?.language ?? 'en',
    biometric_enabled: overrides?.biometricEnabled ?? false,
    remember_session: overrides?.rememberSession ?? true,
    gps_permission: overrides?.gpsPermission ?? true,
    notifications_enabled: overrides?.notificationsEnabled ?? true,
    notify_sms: true,
    notify_email: true,
    notify_promos: false,
    share_location_with_collector: true,
    account_status: 'active',
    referral_code: buildReferralCode(authUser.id),
    total_points_earned: 0,
    current_points_balance: 0,
    dark_mode: false,
    onboarding_completed: true,
  };

  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .upsert(newRow, { onConflict: 'id' })
    .select('*')
    .single();

  if (insertError) {
    throw insertError;
  }
  return inserted as Record<string, unknown>;
}

export async function loadAllUserData(authUser: AuthUser): Promise<LoadedUserData> {
  const profileRow = await ensureUserProfile(authUser);

  const [
    addressesRes,
    bookingsRes,
    paymentsRes,
    pointsRes,
    redemptionsRes,
    dumpingRes,
    dropOffRes,
    notifRes,
    favRes,
    ratingsRes,
    rsvpsRes,
  ] = await Promise.all([
    supabase
      .from('saved_addresses')
      .select('*')
      .eq('user_id', authUser.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true }),
    supabase
      .from('pickup_bookings')
      .select('*')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('payments')
      .select('*')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('eco_points_transactions')
      .select('*')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('reward_redemptions')
      .select('*')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('dumping_reports')
      .select('*')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('drop_off_reservations')
      .select('*')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', authUser.id)
      .order('created_at', { ascending: false }),
    supabase.from('favourite_centres').select('centre_id').eq('user_id', authUser.id),
    supabase.from('centre_ratings').select('centre_id,rating').eq('user_id', authUser.id),
    supabase.from('community_drive_rsvps').select('drive_id').eq('user_id', authUser.id),
  ]);

  const savedAddresses = (addressesRes.data ?? []).map((r) =>
    mapAddressRow(r as Record<string, unknown>)
  );

  const centreRatings: Record<string, number> = {};
  for (const row of ratingsRes.data ?? []) {
    centreRatings[String(row.centre_id)] = Number(row.rating);
  }

  return {
    user: mapProfileRow(profileRow, savedAddresses, authUser.email ?? ''),
    darkMode: Boolean(profileRow.dark_mode),
    onboardingCompleted: Boolean(profileRow.onboarding_completed),
    bookings: (bookingsRes.data ?? []).map((r) => mapBookingRow(r as Record<string, unknown>)),
    payments: (paymentsRes.data ?? []).map((r) => mapPaymentRow(r as Record<string, unknown>)),
    pointsTransactions: (pointsRes.data ?? []).map((r) =>
      mapPointsTxRow(r as Record<string, unknown>)
    ),
    redemptions: (redemptionsRes.data ?? []).map((r) =>
      mapRedemptionRow(r as Record<string, unknown>)
    ),
    dumpingReports: (dumpingRes.data ?? []).map((r) =>
      mapDumpingRow(r as Record<string, unknown>)
    ),
    dropOffReservations: (dropOffRes.data ?? []).map((r) =>
      mapDropOffRow(r as Record<string, unknown>)
    ),
    notifications: (notifRes.data ?? []).map((r) =>
      mapNotificationRow(r as Record<string, unknown>)
    ),
    favouriteCentreIds: (favRes.data ?? []).map((r) => String(r.centre_id)),
    centreRatings,
    joinedDriveIds: (rsvpsRes.data ?? []).map((r) => String(r.drive_id)),
  };
}

export async function updateProfileInDb(
  userId: string,
  patch: Partial<UserProfile> & { darkMode?: boolean; onboardingCompleted?: boolean }
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName;
  if (patch.phone !== undefined) dbPatch.phone = patch.phone;
  if (patch.email !== undefined) dbPatch.email = patch.email;
  if (patch.avatarUrl !== undefined) dbPatch.avatar_url = patch.avatarUrl;
  if (patch.province !== undefined) dbPatch.province = patch.province;
  if (patch.district !== undefined) dbPatch.district = patch.district;
  if (patch.township !== undefined) dbPatch.township = patch.township;
  if (patch.language !== undefined) dbPatch.language = patch.language;
  if (patch.biometricEnabled !== undefined) dbPatch.biometric_enabled = patch.biometricEnabled;
  if (patch.rememberSession !== undefined) dbPatch.remember_session = patch.rememberSession;
  if (patch.gpsPermission !== undefined) dbPatch.gps_permission = patch.gpsPermission;
  if (patch.notificationsEnabled !== undefined)
    dbPatch.notifications_enabled = patch.notificationsEnabled;
  if (patch.notifySms !== undefined) dbPatch.notify_sms = patch.notifySms;
  if (patch.notifyEmail !== undefined) dbPatch.notify_email = patch.notifyEmail;
  if (patch.notifyPromos !== undefined) dbPatch.notify_promos = patch.notifyPromos;
  if (patch.shareLocationWithCollector !== undefined)
    dbPatch.share_location_with_collector = patch.shareLocationWithCollector;
  if (patch.accountStatus !== undefined) dbPatch.account_status = patch.accountStatus;
  if (patch.totalPointsEarned !== undefined)
    dbPatch.total_points_earned = patch.totalPointsEarned;
  if (patch.currentPointsBalance !== undefined)
    dbPatch.current_points_balance = patch.currentPointsBalance;
  if (patch.darkMode !== undefined) dbPatch.dark_mode = patch.darkMode;
  if (patch.onboardingCompleted !== undefined)
    dbPatch.onboarding_completed = patch.onboardingCompleted;

  if (Object.keys(dbPatch).length === 0) return;

  const { error } = await supabase.from('profiles').update(dbPatch).eq('id', userId);
  if (error) {
    console.error('Failed to update profile in Supabase:', error.message);
  }
}

export async function addAddressInDb(userId: string, addr: SavedAddress): Promise<void> {
  const { error } = await supabase.from('saved_addresses').insert({
    id: addr.id,
    user_id: userId,
    label: addr.label,
    province: addr.province,
    district: addr.district,
    township: addr.township,
    street_address: addr.streetAddress,
    landmark: addr.landmark,
    lat: addr.lat,
    lng: addr.lng,
    is_default: addr.isDefault,
  });
  if (error) console.error('Failed to save address:', error.message);
}

export async function removeAddressInDb(userId: string, addressId: string): Promise<void> {
  const { error } = await supabase
    .from('saved_addresses')
    .delete()
    .eq('id', addressId)
    .eq('user_id', userId);
  if (error) console.error('Failed to delete address:', error.message);
}

export async function setDefaultAddressInDb(userId: string, addressId: string): Promise<void> {
  await supabase.from('saved_addresses').update({ is_default: false }).eq('user_id', userId);
  const { error } = await supabase
    .from('saved_addresses')
    .update({ is_default: true })
    .eq('id', addressId)
    .eq('user_id', userId);
  if (error) console.error('Failed to set default address:', error.message);
}

async function resolveCollectorIdIfExists(collectorId?: string): Promise<string | null> {
  if (!collectorId) return null;
  const { data } = await supabase
    .from('collectors')
    .select('id')
    .eq('id', collectorId)
    .maybeSingle();
  return data?.id ? String(data.id) : null;
}

export async function insertBookingInDb(
  userId: string,
  booking: PickupBooking
): Promise<void> {
  const collectorId = await resolveCollectorIdIfExists(booking.collectorId);

  const { error } = await supabase.from('pickup_bookings').insert({
    id: booking.id,
    user_id: userId,
    reference: booking.reference,
    category: booking.category,
    quantity_label: booking.quantityLabel,
    estimated_weight_kg: booking.estimatedWeightKg,
    verified_weight_kg: booking.verifiedWeightKg ?? null,
    photo_urls: booking.photoUrls,
    province: booking.province,
    district: booking.district,
    township: booking.township,
    address: booking.address,
    landmark: booking.landmark,
    lat: booking.lat,
    lng: booking.lng,
    scheduled_date: booking.scheduledDate,
    scheduled_time: booking.scheduledTime,
    frequency: booking.frequency,
    service_type: booking.serviceType,
    instructions: booking.instructions,
    status: booking.status,
    collector_id: collectorId,
    estimated_fee_zmw: booking.estimatedFeeZMW,
    discount_zmw: booking.discountZMW,
    final_fee_zmw: booking.finalFeeZMW,
    promo_code: booking.promoCode ?? null,
    payment_method: booking.paymentMethod,
    payment_status: booking.paymentStatus,
    payment_ref: booking.paymentRef,
    eco_points_awarded: booking.ecoPointsAwarded,
    evidence_photo_url: booking.evidencePhotoUrl ?? null,
    customer_rating: booking.customerRating ?? null,
    customer_review: booking.customerReview ?? null,
    issue_reported: booking.issueReported ?? null,
  });
  if (error) console.error('Failed to insert booking:', error.message);
}

export async function updateBookingInDb(
  userId: string,
  bookingId: string,
  patch: Partial<PickupBooking>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.scheduledDate !== undefined) dbPatch.scheduled_date = patch.scheduledDate;
  if (patch.scheduledTime !== undefined) dbPatch.scheduled_time = patch.scheduledTime;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.verifiedWeightKg !== undefined)
    dbPatch.verified_weight_kg = patch.verifiedWeightKg;
  if (patch.ecoPointsAwarded !== undefined)
    dbPatch.eco_points_awarded = patch.ecoPointsAwarded;
  if (patch.customerRating !== undefined) dbPatch.customer_rating = patch.customerRating;
  if (patch.customerReview !== undefined) dbPatch.customer_review = patch.customerReview;
  if (patch.issueReported !== undefined) dbPatch.issue_reported = patch.issueReported;
  if (patch.paymentStatus !== undefined) dbPatch.payment_status = patch.paymentStatus;
  if (patch.photoUrls !== undefined) dbPatch.photo_urls = patch.photoUrls;

  if (Object.keys(dbPatch).length === 0) return;

  const { error } = await supabase
    .from('pickup_bookings')
    .update(dbPatch)
    .eq('id', bookingId)
    .eq('user_id', userId);
  if (error) console.error('Failed to update booking:', error.message);
}

export async function insertPaymentInDb(
  userId: string,
  payment: PaymentRecord,
  bookingId?: string
): Promise<void> {
  const { error } = await supabase.from('payments').insert({
    id: payment.id,
    user_id: userId,
    booking_id: bookingId ?? null,
    reference: payment.reference,
    booking_ref: payment.bookingRef,
    payment_date: payment.date,
    amount_zmw: payment.amountZMW,
    discount_zmw: payment.discountZMW,
    method: payment.method,
    status: payment.status,
    promo_code: payment.promoCode ?? null,
    refund_requested: Boolean(payment.refundRequested),
    dispute_note: payment.disputeNote ?? null,
  });
  if (error) console.error('Failed to insert payment:', error.message);
}

export async function updatePaymentInDb(
  userId: string,
  paymentId: string,
  patch: Partial<PaymentRecord>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.method !== undefined) dbPatch.method = patch.method;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.reference !== undefined) dbPatch.reference = patch.reference;
  if (patch.refundRequested !== undefined)
    dbPatch.refund_requested = patch.refundRequested;
  if (patch.disputeNote !== undefined) dbPatch.dispute_note = patch.disputeNote;

  if (Object.keys(dbPatch).length === 0) return;

  const { error } = await supabase
    .from('payments')
    .update(dbPatch)
    .eq('id', paymentId)
    .eq('user_id', userId);
  if (error) console.error('Failed to update payment:', error.message);
}

export async function insertPointsTxInDb(
  userId: string,
  tx: EcoPointsTransaction
): Promise<void> {
  const { error } = await supabase.from('eco_points_transactions').insert({
    id: tx.id,
    user_id: userId,
    tx_date: tx.date,
    description: tx.description,
    type: tx.type,
    points: tx.points,
    reference: tx.reference,
    status: tx.status,
  });
  if (error) console.error('Failed to insert points transaction:', error.message);
}

export async function insertRedemptionInDb(
  userId: string,
  redemption: RewardRedemption
): Promise<void> {
  const { error } = await supabase.from('reward_redemptions').insert({
    id: redemption.id,
    user_id: userId,
    reward_id: redemption.rewardId,
    title: redemption.title,
    points_spent: redemption.pointsSpent,
    voucher_code: redemption.voucherCode,
    redeemed_at: redemption.redeemedAt,
    expires_at: redemption.expiresAt,
    status: redemption.status,
  });
  if (error) console.error('Failed to insert redemption:', error.message);
}

export async function insertDumpingReportInDb(
  userId: string,
  report: DumpingReport
): Promise<void> {
  const { error } = await supabase.from('dumping_reports').insert({
    id: report.id,
    user_id: userId,
    reference: report.reference,
    province: report.province,
    district: report.district,
    location_description: report.locationDescription,
    lat: report.lat,
    lng: report.lng,
    category: report.category,
    photo_url: report.photoUrl,
    anonymous: report.anonymous,
    duplicate_of_ref: report.duplicateOfRef ?? null,
    authority_referred: report.authorityReferred ?? null,
    status: report.status,
  });
  if (error) console.error('Failed to insert dumping report:', error.message);
}

export async function updateDumpingReportInDb(
  userId: string,
  reportId: string,
  patch: Partial<DumpingReport>
): Promise<void> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.duplicateOfRef !== undefined) dbPatch.duplicate_of_ref = patch.duplicateOfRef;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.photoUrl !== undefined) dbPatch.photo_url = patch.photoUrl;

  if (Object.keys(dbPatch).length === 0) return;

  const { error } = await supabase
    .from('dumping_reports')
    .update(dbPatch)
    .eq('id', reportId)
    .eq('user_id', userId);
  if (error) console.error('Failed to update dumping report:', error.message);
}

export async function insertDropOffInDb(
  userId: string,
  res: DropOffReservation
): Promise<void> {
  const { error } = await supabase.from('drop_off_reservations').insert({
    id: res.id,
    user_id: userId,
    reference: res.reference,
    centre_id: res.centreId,
    centre_name: res.centreName,
    category: res.category,
    estimated_weight_kg: res.estimatedWeightKg,
    scheduled_date: res.scheduledDate,
    time_window: res.timeWindow,
    estimated_points: res.estimatedPoints,
    status: res.status,
  });
  if (error) console.error('Failed to insert drop-off reservation:', error.message);
}

export async function updateDropOffStatusInDb(
  userId: string,
  reservationId: string,
  status: DropOffReservation['status']
): Promise<void> {
  const { error } = await supabase
    .from('drop_off_reservations')
    .update({ status })
    .eq('id', reservationId)
    .eq('user_id', userId);
  if (error) console.error('Failed to update drop-off reservation:', error.message);
}

export async function insertNotificationInDb(
  userId: string,
  notification: AppNotification
): Promise<void> {
  const { error } = await supabase.from('notifications').insert({
    id: notification.id,
    user_id: userId,
    title: notification.title,
    body: notification.body,
    kind: notification.kind,
    read: notification.read,
  });
  if (error) console.error('Failed to insert notification:', error.message);
}

export async function markAllNotificationsReadInDb(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) console.error('Failed to mark notifications read:', error.message);
}

export async function toggleFavouriteCentreInDb(
  userId: string,
  centreId: string,
  shouldFavourite: boolean
): Promise<void> {
  if (shouldFavourite) {
    const { error } = await supabase
      .from('favourite_centres')
      .upsert({ user_id: userId, centre_id: centreId }, { onConflict: 'user_id,centre_id' });
    if (error) console.error('Failed to favourite centre:', error.message);
  } else {
    const { error } = await supabase
      .from('favourite_centres')
      .delete()
      .eq('user_id', userId)
      .eq('centre_id', centreId);
    if (error) console.error('Failed to unfavourite centre:', error.message);
  }
}

export async function rateCentreInDb(
  userId: string,
  centreId: string,
  rating: number
): Promise<void> {
  const { error } = await supabase
    .from('centre_ratings')
    .upsert(
      { user_id: userId, centre_id: centreId, rating },
      { onConflict: 'user_id,centre_id' }
    );
  if (error) console.error('Failed to rate centre:', error.message);
}

export async function toggleDriveRsvpInDb(
  userId: string,
  driveId: string,
  join: boolean
): Promise<void> {
  if (join) {
    const { error } = await supabase
      .from('community_drive_rsvps')
      .upsert({ user_id: userId, drive_id: driveId }, { onConflict: 'user_id,drive_id' });
    if (error) console.error('Failed to save drive RSVP:', error.message);
  } else {
    const { error } = await supabase
      .from('community_drive_rsvps')
      .delete()
      .eq('user_id', userId)
      .eq('drive_id', driveId);
    if (error) console.error('Failed to remove drive RSVP:', error.message);
  }
}

export async function deleteAllUserDataInDb(userId: string): Promise<void> {
  await Promise.all([
    supabase.from('saved_addresses').delete().eq('user_id', userId),
    supabase.from('payments').delete().eq('user_id', userId),
    supabase.from('pickup_bookings').delete().eq('user_id', userId),
    supabase.from('eco_points_transactions').delete().eq('user_id', userId),
    supabase.from('reward_redemptions').delete().eq('user_id', userId),
    supabase.from('dumping_reports').delete().eq('user_id', userId),
    supabase.from('drop_off_reservations').delete().eq('user_id', userId),
    supabase.from('notifications').delete().eq('user_id', userId),
    supabase.from('favourite_centres').delete().eq('user_id', userId),
    supabase.from('centre_ratings').delete().eq('user_id', userId),
    supabase.from('community_drive_rsvps').delete().eq('user_id', userId),
  ]);
  await supabase.from('profiles').delete().eq('id', userId);
}
