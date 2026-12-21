import {
  AppNotification,
  DropOffReservation,
  DumpingReport,
  EcoPointsTransaction,
  PaymentRecord,
  PickupBooking,
  RewardRedemption,
  UserProfile,
} from '../types/iclean';

export interface IcleanAppState {
  isAuthenticated: boolean;
  onboardingCompleted: boolean;
  darkMode: boolean;
  user: UserProfile;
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

export function createEmptyUser(): UserProfile {
  return {
    id: '',
    fullName: '',
    phone: '',
    email: '',
    avatarUrl: '',
    province: 'Lusaka',
    district: 'Lusaka',
    township: '',
    language: 'en',
    biometricEnabled: false,
    rememberSession: true,
    gpsPermission: true,
    notificationsEnabled: true,
    notifySms: true,
    notifyEmail: true,
    notifyPromos: false,
    shareLocationWithCollector: true,
    accountStatus: 'active',
    referralCode: '',
    totalPointsEarned: 0,
    currentPointsBalance: 0,
    savedAddresses: [],
  };
}

export function createEmptyAppState(darkMode = false): IcleanAppState {
  return {
    isAuthenticated: false,
    onboardingCompleted: false,
    darkMode,
    user: createEmptyUser(),
    bookings: [],
    payments: [],
    pointsTransactions: [],
    redemptions: [],
    dumpingReports: [],
    notifications: [],
    favouriteCentreIds: [],
    centreRatings: {},
    dropOffReservations: [],
    joinedDriveIds: [],
  };
}

const THEME_STORAGE_KEY = 'iclean_zm_theme_pref';
const LEGACY_DEMO_KEY = 'iclean_zm_state_2026_v1';

export function loadThemePreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    // Purge legacy demo localStorage cache if present
    window.localStorage.removeItem(LEGACY_DEMO_KEY);
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export function saveThemePreference(darkMode: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
  } catch {
    // Ignore storage quota errors
  }
}
