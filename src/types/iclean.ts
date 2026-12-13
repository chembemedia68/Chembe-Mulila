export type LanguageCode = 'en' | 'bem' | 'nya' | 'toi';

export type WasteCategoryId =
  | 'plastic'
  | 'paper'
  | 'cardboard'
  | 'glass'
  | 'metal'
  | 'organic'
  | 'garden'
  | 'general_household'
  | 'textile'
  | 'electronic'
  | 'construction'
  | 'bulk_commercial'
  | 'hazardous_medical';

export type CollectorHandlingTier =
  | 'standard'
  | 'authorized_heavy'
  | 'regulated_hazardous';

export interface WasteCategoryInfo {
  id: WasteCategoryId;
  name: string;
  shortDesc: string;
  baseFeePerKgZMW: number;
  ecoPointsPerKg: number;
  recyclable: boolean;
  handlingTier: CollectorHandlingTier;
  handlingNote?: string;
}

export type PickupStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Assigned'
  | 'En Route'
  | 'Arrived'
  | 'Collecting'
  | 'Completed'
  | 'Cancelled'
  | 'Failed';

export type BookingFrequency = 'One-time' | 'Weekly' | 'Monthly';
export type ServiceType = 'Residential' | 'Commercial';
export type PaymentMethod = 'Airtel Money' | 'MTN MoMo' | 'Cash';
export type PaymentStatus = 'Paid' | 'Pending' | 'Failed' | 'Refunded' | 'Disputed';

export interface CollectorInfo {
  id: string;
  name: string;
  phone: string;
  photoUrl: string;
  rating: number;
  completedJobs: number;
  vehicleRegistration: string;
  vehicleType: string;
  authorizedTiers: CollectorHandlingTier[];
  lat: number;
  lng: number;
  etaMinutes: number;
}

export interface PickupBooking {
  id: string;
  reference: string;
  category: WasteCategoryId;
  quantityLabel: string;
  estimatedWeightKg: number;
  verifiedWeightKg?: number;
  photoUrls: string[];
  province: string;
  district: string;
  township: string;
  address: string;
  landmark: string;
  lat: number;
  lng: number;
  scheduledDate: string;
  scheduledTime: string;
  frequency: BookingFrequency;
  serviceType: ServiceType;
  instructions: string;
  status: PickupStatus;
  collectorId?: string;
  estimatedFeeZMW: number;
  discountZMW: number;
  finalFeeZMW: number;
  promoCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  ecoPointsAwarded: number;
  evidencePhotoUrl?: string;
  customerRating?: number;
  customerReview?: string;
  issueReported?: string;
  createdAt: string;
}

export interface RecyclingCentre {
  id: string;
  name: string;
  province: string;
  district: string;
  township: string;
  address: string;
  operatingHours: string;
  phone: string;
  email: string;
  acceptedMaterials: WasteCategoryId[];
  dropOffServices: string[];
  photoUrl: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
}

export interface DropOffReservation {
  id: string;
  reference: string;
  centreId: string;
  centreName: string;
  category: WasteCategoryId;
  estimatedWeightKg: number;
  scheduledDate: string;
  timeWindow: string;
  estimatedPoints: number;
  status: 'Reserved' | 'Checked In' | 'Cancelled';
  createdAt: string;
}

export interface WasteSortingGuideItem {
  id: string;
  itemName: string;
  keywords: string[];
  categoryId: WasteCategoryId;
  recyclable: boolean;
  prepTip: string;
  handlingTier: CollectorHandlingTier;
}

export interface CommunityDrive {
  id: string;
  title: string;
  province: string;
  district: string;
  township: string;
  date: string;
  time: string;
  meetingPoint: string;
  targetKg: number;
  collectedSoFarKg: number;
  volunteersCount: number;
  focusCategories: WasteCategoryId[];
}

export interface EcoPointsTransaction {
  id: string;
  date: string;
  description: string;
  type: 'earn' | 'redeem' | 'adjustment' | 'reversal' | 'referral';
  points: number;
  reference: string;
  status: 'Verified' | 'Flagged' | 'Reversed';
}

export interface RewardItem {
  id: string;
  title: string;
  partner: string;
  category: 'Airtime' | 'Shopping Voucher' | 'Service Discount';
  pointsCost: number;
  valueLabel: string;
  description: string;
  expiryDays: number;
}

export interface RewardRedemption {
  id: string;
  rewardId: string;
  title: string;
  pointsSpent: number;
  voucherCode: string;
  redeemedAt: string;
  expiresAt: string;
  status: 'Active' | 'Used' | 'Expiring Soon';
}

export interface PaymentRecord {
  id: string;
  reference: string;
  bookingRef: string;
  date: string;
  amountZMW: number;
  discountZMW: number;
  method: PaymentMethod;
  status: PaymentStatus;
  promoCode?: string;
  refundRequested?: boolean;
  disputeNote?: string;
}

export type DumpingReportStatus =
  | 'Submitted'
  | 'Admin Review'
  | 'Verified'
  | 'Referred to Local Authority'
  | 'Resolved';

export interface DumpingReport {
  id: string;
  reference: string;
  province: string;
  district: string;
  locationDescription: string;
  lat: number;
  lng: number;
  category: WasteCategoryId;
  photoUrl: string;
  anonymous: boolean;
  duplicateOfRef?: string;
  authorityReferred?: string;
  status: DumpingReportStatus;
  createdAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  province: string;
  district: string;
  township: string;
  streetAddress: string;
  landmark: string;
  lat: number;
  lng: number;
  isDefault: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  kind: 'pickup' | 'announcement' | 'reward' | 'report';
}

export interface UserProfile {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  avatarUrl: string;
  province: string;
  district: string;
  township: string;
  language: LanguageCode;
  biometricEnabled: boolean;
  rememberSession: boolean;
  gpsPermission: boolean;
  notificationsEnabled: boolean;
  notifySms: boolean;
  notifyEmail: boolean;
  notifyPromos: boolean;
  shareLocationWithCollector: boolean;
  accountStatus: 'active' | 'deactivated';
  referralCode: string;
  totalPointsEarned: number;
  currentPointsBalance: number;
  savedAddresses: SavedAddress[];
}

export type AppTab =
  | 'dashboard'
  | 'book'
  | 'tracking'
  | 'centres'
  | 'rewards'
  | 'payments'
  | 'history'
  | 'dumping'
  | 'collector'
  | 'community'
  | 'profile';
