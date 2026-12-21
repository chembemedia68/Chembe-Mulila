import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Clock,
  CreditCard,
  Home,
  Leaf,
  Menu,
  Moon,
  Navigation,
  PlusCircle,
  Recycle,
  Sun,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { BookingView } from './components/BookingView';
import { CollectorOpsView } from './components/CollectorOpsView';
import { CommunityDrivesView } from './components/CommunityDrivesView';
import { DashboardView } from './components/DashboardView';
import { DumpingReportView } from './components/DumpingReportView';
import { HistoryView } from './components/HistoryView';
import { ImpactCertificateModal } from './components/ImpactCertificateModal';
import { OnboardingAuth } from './components/OnboardingAuth';
import { PaymentsView } from './components/PaymentsView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { ReceiptModal } from './components/ReceiptModal';
import { RecyclingCentresView } from './components/RecyclingCentresView';
import { RewardsView } from './components/RewardsView';
import { SignedImage } from './components/SignedImage';
import { TrackingView } from './components/TrackingView';
import { WasteSortingModal } from './components/WasteSortingModal';
import {
  createEmptyAppState,
  IcleanAppState,
  loadThemePreference,
  saveThemePreference,
} from './data/seedState';
import { supabase } from './supabaseClient.js';
import {
  AppNotification,
  AppTab,
  DropOffReservation,
  DumpingReport,
  EcoPointsTransaction,
  PaymentMethod,
  PaymentRecord,
  PickupBooking,
  PickupStatus,
  RewardItem,
  RewardRedemption,
  SavedAddress,
  UserProfile,
  WasteCategoryId,
} from './types/iclean';
import {
  addAddressInDb,
  deleteAllUserDataInDb,
  generateUuid,
  insertBookingInDb,
  insertDropOffInDb,
  insertDumpingReportInDb,
  insertNotificationInDb,
  insertPaymentInDb,
  insertPointsTxInDb,
  insertRedemptionInDb,
  loadAllUserData,
  markAllNotificationsReadInDb,
  rateCentreInDb,
  removeAddressInDb,
  setDefaultAddressInDb,
  toggleDriveRsvpInDb,
  toggleFavouriteCentreInDb,
  updateBookingInDb,
  updateDropOffStatusInDb,
  updateDumpingReportInDb,
  updatePaymentInDb,
  updateProfileInDb,
} from './utils/supabaseDb';
import { evaluateRedemption, generateRefCode } from './utils/wasteLogic';

export default function App() {
  const [state, setState] = useState<IcleanAppState>(() =>
    createEmptyAppState(loadThemePreference())
  );
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedTrackingId, setSelectedTrackingId] = useState<string | null>(null);
  const [bookingPresetCategory, setBookingPresetCategory] = useState<
    WasteCategoryId | undefined
  >(undefined);
  const [repeatBookingSource, setRepeatBookingSource] = useState<PickupBooking | null>(null);
  const [receiptBooking, setReceiptBooking] = useState<PickupBooking | null>(null);
  const [sortingGuideOpen, setSortingGuideOpen] = useState(false);
  const [impactCertOpen, setImpactCertOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [loadingUserData, setLoadingUserData] = useState(false);
  const suppressAutoLoginRef = React.useRef(false);

  // Hydrate real Supabase user data when a session exists
  const hydrateForUser = React.useCallback(async (sessionUser: Parameters<typeof loadAllUserData>[0]) => {
    setLoadingUserData(true);
    try {
      const loaded = await loadAllUserData(sessionUser);
      setAuthUserId(sessionUser.id);
      setHasSession(true);
      setState({
        isAuthenticated: true,
        onboardingCompleted: loaded.onboardingCompleted,
        darkMode: loaded.darkMode || loadThemePreference(),
        user: loaded.user,
        bookings: loaded.bookings,
        payments: loaded.payments,
        pointsTransactions: loaded.pointsTransactions,
        redemptions: loaded.redemptions,
        dumpingReports: loaded.dumpingReports,
        notifications: loaded.notifications,
        favouriteCentreIds: loaded.favouriteCentreIds,
        centreRatings: loaded.centreRatings,
        dropOffReservations: loaded.dropOffReservations,
        joinedDriveIds: loaded.joinedDriveIds,
      });
      setSelectedTrackingId(loaded.bookings[0]?.id ?? null);
    } catch (err) {
      console.error('Failed to load user data from Supabase:', err);
      setAuthUserId(sessionUser.id);
      setHasSession(true);
      setState((prev) => ({
        ...createEmptyAppState(prev.darkMode),
        isAuthenticated: true,
        onboardingCompleted: true,
        user: {
          ...createEmptyAppState(prev.darkMode).user,
          id: sessionUser.id,
          email: sessionUser.email ?? '',
          fullName:
            typeof sessionUser.user_metadata?.full_name === 'string' &&
            sessionUser.user_metadata.full_name.trim()
              ? sessionUser.user_metadata.full_name.trim()
              : sessionUser.email?.split('@')[0] || 'User',
        },
      }));
    } finally {
      setLoadingUserData(false);
    }
  }, []);

  // Protect private pages using Supabase session check
  useEffect(() => {
    let active = true;

    const redirectToLogin = () => {
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.history.replaceState({}, '', '/login');
      }
    };

    const syncSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;

      const session = data?.session ?? null;
      if (session) {
        await hydrateForUser(session.user);
        if (!active) return;
        if (typeof window !== 'undefined' && window.location.pathname === '/login') {
          window.history.replaceState({}, '', '/');
        }
      } else {
        setHasSession(false);
        setAuthUserId(null);
        setState(createEmptyAppState(loadThemePreference()));
        redirectToLogin();
      }
      setAuthChecked(true);
    };

    void syncSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (suppressAutoLoginRef.current) return;
      if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
        void hydrateForUser(session.user);
      } else if (!session) {
        setHasSession(false);
        setAuthUserId(null);
        setState(createEmptyAppState(loadThemePreference()));
        redirectToLogin();
      }
    });

    return () => {
      active = false;
      authListener?.subscription.unsubscribe();
    };
  }, [hydrateForUser]);

  // Sync dark mode on <html> and save UI theme preference
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(state.darkMode);
  }, [state.darkMode]);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const navItems: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'book', label: 'Book Pickup', icon: PlusCircle },
    { id: 'tracking', label: 'Track Pickup', icon: Navigation },
    { id: 'centres', label: 'Recycling Hubs', icon: Recycle },
    { id: 'rewards', label: 'EcoPoints', icon: Award },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'history', label: 'History', icon: Clock },
    { id: 'dumping', label: 'Report Dumping', icon: AlertTriangle },
    { id: 'collector', label: 'Collector Ops', icon: Truck },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const activeNavMeta = navItems.find((n) => n.id === activeTab) ?? navItems[0];

  const handleCompleteAuth = async (payload: {
    fullName?: string;
    phone?: string;
    email?: string;
    language: UserProfile['language'];
    province: string;
    district: string;
    gpsPermission: boolean;
    notificationsEnabled: boolean;
    rememberSession: boolean;
    biometricEnabled: boolean;
  }) => {
    const { data } = await supabase.auth.getUser();
    const sessionUser = data?.user;
    if (sessionUser) {
      await hydrateForUser(sessionUser);
      const profilePatch: Partial<UserProfile> & { onboardingCompleted: boolean } = {
        language: payload.language,
        province: payload.province,
        district: payload.district,
        gpsPermission: payload.gpsPermission,
        notificationsEnabled: payload.notificationsEnabled,
        rememberSession: payload.rememberSession,
        biometricEnabled: payload.biometricEnabled,
        accountStatus: 'active',
        onboardingCompleted: true,
      };
      if (payload.fullName) profilePatch.fullName = payload.fullName;
      if (payload.phone) profilePatch.phone = payload.phone;
      if (payload.email) profilePatch.email = payload.email;

      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        onboardingCompleted: true,
        user: { ...prev.user, ...profilePatch },
      }));
      void updateProfileInDb(sessionUser.id, profilePatch);
    }

    setActiveTab('dashboard');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  };

  const pushNotification = (
    title: string,
    body: string,
    kind: AppNotification['kind']
  ): AppNotification => {
    const notification: AppNotification = {
      id: generateUuid(),
      title,
      body,
      time: 'Just now',
      read: false,
      kind,
    };
    if (authUserId) {
      void insertNotificationInDb(authUserId, notification);
    }
    return notification;
  };

  const handleConfirmBooking = (newBooking: PickupBooking) => {
    const payment: PaymentRecord = {
      id: generateUuid(),
      reference: newBooking.paymentRef,
      bookingRef: newBooking.reference,
      date: newBooking.scheduledDate,
      amountZMW: newBooking.finalFeeZMW,
      discountZMW: newBooking.discountZMW,
      method: newBooking.paymentMethod,
      status: newBooking.paymentStatus,
      promoCode: newBooking.promoCode,
    };
    const notification = pushNotification(
      `Booking Confirmed · ${newBooking.reference}`,
      `Collector assigned for ${newBooking.scheduledDate} (${newBooking.scheduledTime}).`,
      'pickup'
    );

    setState((prev) => ({
      ...prev,
      bookings: [newBooking, ...prev.bookings],
      payments: [payment, ...prev.payments],
      notifications: [notification, ...prev.notifications],
    }));

    if (authUserId) {
      void insertBookingInDb(authUserId, newBooking).then(() =>
        insertPaymentInDb(authUserId, payment, newBooking.id)
      );
    }

    setSelectedTrackingId(newBooking.id);
    setRepeatBookingSource(null);
  };

  const handleRescheduleBooking = (id: string, nextDate: string, nextTime: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id ? { ...b, scheduledDate: nextDate, scheduledTime: nextTime } : b
      ),
    }));
    if (authUserId) {
      void updateBookingInDb(authUserId, id, {
        scheduledDate: nextDate,
        scheduledTime: nextTime,
      });
    }
  };

  const handleCancelBooking = (id: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id ? { ...b, status: 'Cancelled' } : b
      ),
    }));
    if (authUserId) {
      void updateBookingInDb(authUserId, id, { status: 'Cancelled' });
    }
  };

  const handleUpdateBookingStatus = (id: string, status: PickupStatus) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
    }));
    if (authUserId) {
      void updateBookingInDb(authUserId, id, { status });
    }
  };

  const handleConfirmCompletion = (id: string, rating: number, review: string) => {
    const target = state.bookings.find((b) => b.id === id);
    const alreadyCompleted = target?.status === 'Completed';
    const pointsGain = target && !alreadyCompleted ? target.ecoPointsAwarded : 0;
    const nextBalance = state.user.currentPointsBalance + pointsGain;
    const nextTotal = state.user.totalPointsEarned + pointsGain;

    let newTx: EcoPointsTransaction | null = null;
    if (pointsGain > 0 && target) {
      newTx = {
        id: generateUuid(),
        date: new Date().toISOString().slice(0, 10),
        description: `Verified Pickup (${target.estimatedWeightKg} kg) · ${target.reference}`,
        type: 'earn',
        points: pointsGain,
        reference: target.reference,
        status: 'Verified',
      };
    }

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        currentPointsBalance: nextBalance,
        totalPointsEarned: nextTotal,
      },
      bookings: prev.bookings.map((b) =>
        b.id === id
          ? {
              ...b,
              status: 'Completed',
              customerRating: rating,
              customerReview: review || b.customerReview,
            }
          : b
      ),
      pointsTransactions: newTx ? [newTx, ...prev.pointsTransactions] : prev.pointsTransactions,
    }));

    if (authUserId) {
      void updateBookingInDb(authUserId, id, {
        status: 'Completed',
        customerRating: rating,
        customerReview: review || target?.customerReview,
      });
      if (newTx) {
        void insertPointsTxInDb(authUserId, newTx);
        void updateProfileInDb(authUserId, {
          currentPointsBalance: nextBalance,
          totalPointsEarned: nextTotal,
        });
      }
    }
  };

  const handleReportIssue = (id: string, issueText: string, markFailed: boolean) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id
          ? {
              ...b,
              status: markFailed ? 'Failed' : b.status,
              issueReported: issueText,
            }
          : b
      ),
    }));
    if (authUserId) {
      void updateBookingInDb(authUserId, id, {
        ...(markFailed ? { status: 'Failed' as PickupStatus } : {}),
        issueReported: issueText,
      });
    }
  };

  const handleRedeemReward = (item: RewardItem): { ok: boolean; message: string } => {
    const recentTodayCount = state.redemptions.filter(
      (r) => r.redeemedAt === new Date().toISOString().slice(0, 10)
    ).length;

    const evalRes = evaluateRedemption({
      currentBalance: state.user.currentPointsBalance,
      pointsCost: item.pointsCost,
      recentRedemptionsCountLastHour: recentTodayCount,
    });

    if (!evalRes.allowed) {
      return { ok: false, message: evalRes.reason || 'Redemption rejected.' };
    }

    const voucherCode = `${item.partner.slice(0, 3).toUpperCase()}-ZM-${Math.floor(
      1000 + Math.random() * 8999
    )}`;
    const today = new Date().toISOString().slice(0, 10);
    const exp = new Date(Date.now() + item.expiryDays * 86400000).toISOString().slice(0, 10);

    const redemption: RewardRedemption = {
      id: generateUuid(),
      rewardId: item.id,
      title: item.title,
      pointsSpent: item.pointsCost,
      voucherCode,
      redeemedAt: today,
      expiresAt: exp,
      status: 'Active',
    };
    const tx: EcoPointsTransaction = {
      id: generateUuid(),
      date: today,
      description: `Redeemed ${item.title}`,
      type: 'redeem',
      points: -item.pointsCost,
      reference: voucherCode,
      status: 'Verified',
    };

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        currentPointsBalance: evalRes.newBalance,
      },
      redemptions: [redemption, ...prev.redemptions],
      pointsTransactions: [tx, ...prev.pointsTransactions],
    }));

    if (authUserId) {
      void insertRedemptionInDb(authUserId, redemption);
      void insertPointsTxInDb(authUserId, tx);
      void updateProfileInDb(authUserId, { currentPointsBalance: evalRes.newBalance });
    }

    return {
      ok: true,
      message: `Redeemed ${item.title}! Voucher code: ${voucherCode}`,
    };
  };

  const handleRetryPayment = (paymentId: string, method: PaymentMethod) => {
    const newRef = `${
      method === 'Airtel Money' ? 'AM' : method === 'MTN MoMo' ? 'MOMO' : 'CASH'
    }-ZM-${Math.floor(100000 + Math.random() * 899999)}`;

    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, method, status: 'Paid', reference: newRef } : p
      ),
    }));
    if (authUserId) {
      void updatePaymentInDb(authUserId, paymentId, {
        method,
        status: 'Paid',
        reference: newRef,
      });
    }
  };

  const handleRequestRefund = (paymentId: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status: 'Refunded', refundRequested: true } : p
      ),
    }));
    if (authUserId) {
      void updatePaymentInDb(authUserId, paymentId, {
        status: 'Refunded',
        refundRequested: true,
      });
    }
  };

  const handleSubmitDispute = (paymentId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status: 'Disputed', disputeNote: note } : p
      ),
    }));
    if (authUserId) {
      void updatePaymentInDb(authUserId, paymentId, {
        status: 'Disputed',
        disputeNote: note,
      });
    }
  };

  const handleSubmitDumpingReport = (report: DumpingReport) => {
    const notification = pushNotification(
      `Dumping Report ${report.reference} Received`,
      `Logged for ${report.district} (${report.province}) and queued for verification.`,
      'report'
    );
    setState((prev) => ({
      ...prev,
      dumpingReports: [report, ...prev.dumpingReports],
      notifications: [notification, ...prev.notifications],
    }));
    if (authUserId) {
      void insertDumpingReportInDb(authUserId, report);
    }
  };

  const handleFlagDuplicateDumping = (reportId: string) => {
    const target = state.dumpingReports.find((r) => r.id === reportId);
    const dupRef = target?.duplicateOfRef || generateRefCode('DUP');
    setState((prev) => ({
      ...prev,
      dumpingReports: prev.dumpingReports.map((r) =>
        r.id === reportId ? { ...r, duplicateOfRef: dupRef } : r
      ),
    }));
    if (authUserId) {
      void updateDumpingReportInDb(authUserId, reportId, { duplicateOfRef: dupRef });
    }
  };

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, ...patch },
    }));
    if (authUserId) {
      void updateProfileInDb(authUserId, patch);
    }
  };

  const handleAddAddress = (addr: SavedAddress) => {
    const uuidAddr: SavedAddress = {
      ...addr,
      id: generateUuid(),
      isDefault: state.user.savedAddresses.length === 0 ? true : addr.isDefault,
    };
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        savedAddresses: [...prev.user.savedAddresses, uuidAddr],
      },
    }));
    if (authUserId) {
      void addAddressInDb(authUserId, uuidAddr);
    }
  };

  const handleRemoveAddress = (id: string) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        savedAddresses: prev.user.savedAddresses.filter((a) => a.id !== id),
      },
    }));
    if (authUserId) {
      void removeAddressInDb(authUserId, id);
    }
  };

  const handleSetDefaultAddress = (id: string) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        savedAddresses: prev.user.savedAddresses.map((a) => ({
          ...a,
          isDefault: a.id === id,
        })),
      },
    }));
    if (authUserId) {
      void setDefaultAddressInDb(authUserId, id);
    }
  };

  const handleCreateDropOffReservation = (res: DropOffReservation) => {
    const uuidRes: DropOffReservation = { ...res, id: generateUuid() };
    const notification = pushNotification(
      `Drop-Off Slot Reserved · ${uuidRes.reference}`,
      `${uuidRes.centreName} reserved for ${uuidRes.scheduledDate} (${uuidRes.timeWindow}).`,
      'pickup'
    );
    setState((prev) => ({
      ...prev,
      dropOffReservations: [uuidRes, ...prev.dropOffReservations],
      notifications: [notification, ...prev.notifications],
    }));
    if (authUserId) {
      void insertDropOffInDb(authUserId, uuidRes);
    }
  };

  const handleCheckInDropOff = (reservationId: string) => {
    const target = state.dropOffReservations.find((r) => r.id === reservationId);
    if (!target || target.status !== 'Reserved') return;
    const nextBalance = state.user.currentPointsBalance + target.estimatedPoints;
    const nextTotal = state.user.totalPointsEarned + target.estimatedPoints;
    const tx: EcoPointsTransaction = {
      id: generateUuid(),
      date: new Date().toISOString().slice(0, 10),
      description: `Centre Drop-Off (${target.estimatedWeightKg} kg) · ${target.centreName}`,
      type: 'earn',
      points: target.estimatedPoints,
      reference: target.reference,
      status: 'Verified',
    };

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        currentPointsBalance: nextBalance,
        totalPointsEarned: nextTotal,
      },
      dropOffReservations: prev.dropOffReservations.map((r) =>
        r.id === reservationId ? { ...r, status: 'Checked In' } : r
      ),
      pointsTransactions: [tx, ...prev.pointsTransactions],
    }));

    if (authUserId) {
      void updateDropOffStatusInDb(authUserId, reservationId, 'Checked In');
      void insertPointsTxInDb(authUserId, tx);
      void updateProfileInDb(authUserId, {
        currentPointsBalance: nextBalance,
        totalPointsEarned: nextTotal,
      });
    }
  };

  const handleCancelDropOff = (reservationId: string) => {
    setState((prev) => ({
      ...prev,
      dropOffReservations: prev.dropOffReservations.map((r) =>
        r.id === reservationId ? { ...r, status: 'Cancelled' } : r
      ),
    }));
    if (authUserId) {
      void updateDropOffStatusInDb(authUserId, reservationId, 'Cancelled');
    }
  };

  const handleCompleteWeighbridge = (params: {
    bookingId: string;
    verifiedWeightKg: number;
    finalEcoPoints: number;
  }) => {
    const target = state.bookings.find((b) => b.id === params.bookingId);
    if (!target || target.status === 'Completed') return;
    const nextBalance = state.user.currentPointsBalance + params.finalEcoPoints;
    const nextTotal = state.user.totalPointsEarned + params.finalEcoPoints;
    const tx: EcoPointsTransaction = {
      id: generateUuid(),
      date: new Date().toISOString().slice(0, 10),
      description: `Weighbridge Verified (${params.verifiedWeightKg} kg) · ${target.reference}`,
      type: 'earn',
      points: params.finalEcoPoints,
      reference: target.reference,
      status: 'Verified',
    };
    const notification = pushNotification(
      `Weighbridge Completed · ${target.reference}`,
      `Collector verified ${params.verifiedWeightKg} kg and credited +${params.finalEcoPoints} EcoPoints.`,
      'reward'
    );

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        currentPointsBalance: nextBalance,
        totalPointsEarned: nextTotal,
      },
      bookings: prev.bookings.map((b) =>
        b.id === params.bookingId
          ? {
              ...b,
              status: 'Completed',
              verifiedWeightKg: params.verifiedWeightKg,
              ecoPointsAwarded: params.finalEcoPoints,
            }
          : b
      ),
      pointsTransactions: [tx, ...prev.pointsTransactions],
      notifications: [notification, ...prev.notifications],
    }));

    if (authUserId) {
      void updateBookingInDb(authUserId, params.bookingId, {
        status: 'Completed',
        verifiedWeightKg: params.verifiedWeightKg,
        ecoPointsAwarded: params.finalEcoPoints,
      });
      void insertPointsTxInDb(authUserId, tx);
      void updateProfileInDb(authUserId, {
        currentPointsBalance: nextBalance,
        totalPointsEarned: nextTotal,
      });
    }
  };

  const handleToggleJoinDrive = (driveId: string, driveTitle: string) => {
    const alreadyJoined = state.joinedDriveIds.includes(driveId);
    const notification = alreadyJoined
      ? null
      : pushNotification(
          'Community Drive RSVP Confirmed',
          `Joined ${driveTitle}. Check in at the meeting point for +50 EcoPoints.`,
          'announcement'
        );

    setState((prev) => ({
      ...prev,
      joinedDriveIds: alreadyJoined
        ? prev.joinedDriveIds.filter((id) => id !== driveId)
        : [...prev.joinedDriveIds, driveId],
      notifications: notification ? [notification, ...prev.notifications] : prev.notifications,
    }));

    if (authUserId) {
      void toggleDriveRsvpInDb(authUserId, driveId, !alreadyJoined);
    }
  };

  if (!authChecked || loadingUserData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F6] text-sm text-slate-600 dark:bg-[#0B120F] dark:text-slate-300">
        {loadingUserData ? 'Loading your account...' : 'Checking session...'}
      </div>
    );
  }

  if (!hasSession || !state.isAuthenticated) {
    const startOnAuth =
      typeof window !== 'undefined' && window.location.pathname === '/login';
    return (
      <OnboardingAuth
        initialLanguage={state.user.language}
        initialProvince={state.user.province}
        initialDistrict={state.user.district}
        initialStage={startOnAuth ? 'auth' : 'splash'}
        onSignupStateChange={(signingUp) => {
          suppressAutoLoginRef.current = signingUp;
        }}
        onCompleteAuth={handleCompleteAuth}
      />
    );
  }

  const displayName = state.user.fullName || state.user.email.split('@')[0] || 'Account';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      data-app-ready="true"
      className="min-h-screen bg-[#F6F8F6] text-slate-900 dark:bg-[#0B120F] dark:text-slate-100"
    >
      <div className="flex min-h-screen">
        {/* Desktop & Tablet Left Sidebar Navigation */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-slate-200 bg-white p-5 dark:border-[#22342B] dark:bg-[#111B16]">
          <div>
            <div className="flex items-center gap-3 px-2 py-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F7A4D] text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap">
                iclean Zm
              </span>
            </div>

            <nav aria-label="Primary navigation" className="mt-7 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EAF4EE] font-semibold text-[#0F7A4D] dark:bg-[#193226] dark:text-emerald-300'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#17251E] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-[#22342B]">
            <div className="flex items-center gap-3 px-2">
              {state.user.avatarUrl ? (
                <SignedImage
                  src={state.user.avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-[#2A3F34]"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF4EE] text-xs font-bold text-[#0F7A4D] dark:bg-[#193226] dark:text-emerald-300">
                  {initials || 'U'}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {state.user.district} · {state.user.currentPointsBalance} pts
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar (Compact 52px mobile, clean 60px desktop) */}
          <header className="sticky top-0 z-30 flex h-[52px] lg:h-[64px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 sm:px-6 lg:px-8 backdrop-blur-md dark:border-[#22342B] dark:bg-[#111B16]/95">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMoreOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-[#1A2922] cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="font-display text-base font-bold tracking-tight lg:hidden whitespace-nowrap">
                iclean Zm
              </span>
              <span className="hidden text-sm font-semibold text-slate-800 lg:inline dark:text-slate-100 whitespace-nowrap">
                {activeNavMeta.label}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const nextDark = !state.darkMode;
                  setState((prev) => ({ ...prev, darkMode: nextDark }));
                  if (authUserId) {
                    void updateProfileInDb(authUserId, { darkMode: nextDark });
                  }
                }}
                aria-label="Toggle dark or light theme"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-200 dark:hover:bg-[#1A2922] cursor-pointer"
              >
                {state.darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-200 dark:hover:bg-[#1A2922] cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C2651A] px-1 font-mono-tabular text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('book')}
                className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F7A4D] px-4 text-xs font-semibold text-white hover:bg-[#0C643F] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Book Pickup</span>
              </button>
            </div>
          </header>

          {/* Notifications Dropdown */}
          {notificationsOpen && (
            <div
              role="region"
              aria-label="Notifications"
              className="fixed right-4 top-16 z-40 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-[#2A3F34] dark:bg-[#131E19]"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-[#22342B]">
                <span className="text-sm font-bold">Notifications</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => ({
                        ...prev,
                        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                      }));
                      if (authUserId) {
                        void markAllNotificationsReadInDb(authUserId);
                      }
                    }}
                    className="text-xs font-semibold text-[#0F7A4D] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    aria-label="Close notifications"
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-[#22342B]">
                {state.notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No notifications yet.
                  </p>
                ) : (
                  state.notifications.map((n) => (
                    <div key={n.id} className="py-2.5 text-xs">
                      <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-400">{n.body}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{n.time}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Main Scrollable Viewport */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
            {activeTab === 'dashboard' && (
              <DashboardView
                user={state.user}
                bookings={state.bookings}
                onNavigate={(tab) => setActiveTab(tab)}
                onTrackBooking={(id) => {
                  setSelectedTrackingId(id);
                  setActiveTab('tracking');
                }}
                onOpenSortingGuide={() => setSortingGuideOpen(true)}
                onOpenImpactCertificate={() => setImpactCertOpen(true)}
              />
            )}

            {activeTab === 'book' && (
              <BookingView
                user={state.user}
                initialCategory={bookingPresetCategory}
                repeatBooking={repeatBookingSource}
                bookings={state.bookings}
                onConfirmBooking={handleConfirmBooking}
                onOpenReceipt={(b) => setReceiptBooking(b)}
                onTrackBooking={(id) => {
                  setSelectedTrackingId(id);
                  setActiveTab('tracking');
                }}
                onRescheduleBooking={handleRescheduleBooking}
                onCancelBooking={handleCancelBooking}
                onOpenSortingGuide={() => setSortingGuideOpen(true)}
              />
            )}

            {activeTab === 'tracking' && (
              <TrackingView
                bookings={state.bookings}
                selectedBookingId={selectedTrackingId}
                onSelectBooking={(id) => setSelectedTrackingId(id)}
                onUpdateBookingStatus={handleUpdateBookingStatus}
                onConfirmCompletion={handleConfirmCompletion}
                onReportIssue={handleReportIssue}
              />
            )}

            {activeTab === 'centres' && (
              <RecyclingCentresView
                favouriteIds={state.favouriteCentreIds}
                centreRatings={state.centreRatings}
                dropOffReservations={state.dropOffReservations}
                onToggleFavourite={(id) => {
                  const shouldFav = !state.favouriteCentreIds.includes(id);
                  setState((prev) => ({
                    ...prev,
                    favouriteCentreIds: shouldFav
                      ? [...prev.favouriteCentreIds, id]
                      : prev.favouriteCentreIds.filter((x) => x !== id),
                  }));
                  if (authUserId) {
                    void toggleFavouriteCentreInDb(authUserId, id, shouldFav);
                  }
                }}
                onRateCentre={(id, rating) => {
                  setState((prev) => ({
                    ...prev,
                    centreRatings: { ...prev.centreRatings, [id]: rating },
                  }));
                  if (authUserId) {
                    void rateCentreInDb(authUserId, id, rating);
                  }
                }}
                onBookWithCategory={(cat) => {
                  setBookingPresetCategory(cat);
                  setActiveTab('book');
                }}
                onCreateDropOffReservation={handleCreateDropOffReservation}
                onCheckInDropOff={handleCheckInDropOff}
                onCancelDropOff={handleCancelDropOff}
              />
            )}

            {activeTab === 'rewards' && (
              <RewardsView
                user={state.user}
                bookings={state.bookings}
                transactions={state.pointsTransactions}
                redemptions={state.redemptions}
                onRedeemReward={handleRedeemReward}
              />
            )}

            {activeTab === 'payments' && (
              <PaymentsView
                payments={state.payments}
                bookings={state.bookings}
                onRetryPayment={handleRetryPayment}
                onRequestRefund={handleRequestRefund}
                onSubmitDispute={handleSubmitDispute}
                onOpenReceipt={(b) => setReceiptBooking(b)}
              />
            )}

            {activeTab === 'history' && (
              <HistoryView
                bookings={state.bookings}
                onRepeatBooking={(b) => {
                  setRepeatBookingSource(b);
                  setActiveTab('book');
                }}
                onOpenReceipt={(b) => setReceiptBooking(b)}
                onTrackBooking={(id) => {
                  setSelectedTrackingId(id);
                  setActiveTab('tracking');
                }}
                onOpenImpactCertificate={() => setImpactCertOpen(true)}
              />
            )}

            {activeTab === 'dumping' && (
              <DumpingReportView
                reports={state.dumpingReports}
                defaultProvince={state.user.province}
                defaultDistrict={state.user.district}
                onSubmitReport={handleSubmitDumpingReport}
                onFlagDuplicate={handleFlagDuplicateDumping}
              />
            )}

            {activeTab === 'collector' && (
              <CollectorOpsView
                bookings={state.bookings}
                onAdvanceStatus={handleUpdateBookingStatus}
                onCompleteWeighbridge={handleCompleteWeighbridge}
              />
            )}

            {activeTab === 'community' && (
              <CommunityDrivesView
                joinedDriveIds={state.joinedDriveIds}
                userTownship={state.user.township}
                bookings={state.bookings}
                onToggleJoinDrive={handleToggleJoinDrive}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileSettingsView
                user={state.user}
                darkMode={state.darkMode}
                onToggleDarkMode={() => {
                  const nextDark = !state.darkMode;
                  setState((prev) => ({ ...prev, darkMode: nextDark }));
                  if (authUserId) {
                    void updateProfileInDb(authUserId, { darkMode: nextDark });
                  }
                }}
                onUpdateProfile={handleUpdateProfile}
                onAddAddress={handleAddAddress}
                onRemoveAddress={handleRemoveAddress}
                onSetDefaultAddress={handleSetDefaultAddress}
                onLogout={() => {
                  void supabase.auth.signOut();
                  setHasSession(false);
                  setAuthUserId(null);
                  setState(createEmptyAppState(state.darkMode));
                  if (typeof window !== 'undefined') {
                    window.history.replaceState({}, '', '/login');
                  }
                }}
                onDeactivateAccount={async () => {
                  if (authUserId) {
                    await updateProfileInDb(authUserId, { accountStatus: 'deactivated' });
                  }
                  await supabase.auth.signOut();
                  setHasSession(false);
                  setAuthUserId(null);
                  setState(createEmptyAppState(state.darkMode));
                }}
                onDeleteAccount={async () => {
                  if (authUserId) {
                    await deleteAllUserDataInDb(authUserId);
                  }
                  await supabase.auth.signOut();
                  setHasSession(false);
                  setAuthUserId(null);
                  setState(createEmptyAppState(false));
                }}
              />
            )}

            <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-[#22342B] dark:text-slate-400">
              © 2026 iclean Zm · Zambian Smart Waste Management · Built by Chembe Mulila · All Rights Reserved
            </footer>
          </main>
        </div>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (5 primary thumb destinations) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-5 items-center border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-[#22342B] dark:bg-[#111B16]/95"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', icon: Home },
            { id: 'book', label: 'Book', icon: PlusCircle },
            { id: 'tracking', label: 'Track', icon: Navigation },
            { id: 'centres', label: 'Centres', icon: Recycle },
            { id: 'rewards', label: 'Rewards', icon: Award },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                active
                  ? 'font-semibold text-[#0F7A4D] dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Navigation Drawer for all Modules */}
      {mobileMoreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full navigation menu"
          className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm lg:hidden"
        >
          <div className="flex w-72 flex-col justify-between bg-white p-5 dark:bg-[#111B16]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-[#22342B]">
                <span className="font-display text-lg font-bold">iclean Zm</span>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={`mob-${item.id}`}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMoreOpen(false);
                      }}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium cursor-pointer ${
                        active
                          ? 'bg-[#EAF4EE] font-semibold text-[#0F7A4D] dark:bg-[#193226] dark:text-emerald-300'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              © 2026 iclean Zm · Chembe Mulila
            </p>
          </div>
          <div className="flex-1" onClick={() => setMobileMoreOpen(false)} />
        </div>
      )}

      {/* Digital Receipt Modal */}
      <ReceiptModal
        booking={receiptBooking}
        customerName={displayName}
        onClose={() => setReceiptBooking(null)}
      />

      {/* Interactive Waste Sorting Guide Modal */}
      <WasteSortingModal
        open={sortingGuideOpen}
        onClose={() => setSortingGuideOpen(false)}
        onSelectCategoryToBook={(cat) => {
          setBookingPresetCategory(cat);
          setActiveTab('book');
        }}
      />

      {/* Household / Commercial Impact Certificate Modal */}
      <ImpactCertificateModal
        open={impactCertOpen}
        user={state.user}
        bookings={state.bookings}
        onClose={() => setImpactCertOpen(false)}
      />
    </div>
  );
}
