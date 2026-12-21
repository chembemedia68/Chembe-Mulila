import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Globe,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Phone,
  Recycle,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { ASSETS, LANGUAGES, ZAMBIA_PROVINCES } from '../data/zambiaData';
import { supabase } from '../supabaseClient.js';
import { LanguageCode } from '../types/iclean';
import { validateAuthCredentials } from '../utils/wasteLogic';

interface OnboardingAuthProps {
  initialLanguage: LanguageCode;
  initialProvince: string;
  initialDistrict: string;
  initialStage?: Stage;
  onSignupStateChange?: (signingUp: boolean) => void;
  onCompleteAuth: (payload: {
    fullName?: string;
    phone?: string;
    email?: string;
    language: LanguageCode;
    province: string;
    district: string;
    gpsPermission: boolean;
    notificationsEnabled: boolean;
    rememberSession: boolean;
    biometricEnabled: boolean;
  }) => void;
}

type Stage =
  | 'splash'
  | 'welcome'
  | 'setup'
  | 'auth'
  | 'otp'
  | 'forgot'
  | 'reset';

export const OnboardingAuth: React.FC<OnboardingAuthProps> = ({
  initialLanguage,
  initialProvince,
  initialDistrict,
  initialStage = 'splash',
  onSignupStateChange,
  onCompleteAuth,
}) => {
  const [stage, setStage] = useState<Stage>(initialStage);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);
  const [province, setProvince] = useState(initialProvince);
  const [district, setDistrict] = useState(initialDistrict);
  const [gpsPermission, setGpsPermission] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(true);
  const [showPolicyModal, setShowPolicyModal] = useState<'terms' | 'privacy' | null>(null);

  const [authTab, setAuthTab] = useState<'signin' | 'register'>('signin');
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('email');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [otpCode, setOtpCode] = useState('');
  const [resendTimer, setResendTimer] = useState(30);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);

  const [resetEmailOrPhone, setResetEmailOrPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStatus, setResetStatus] = useState<string | null>(null);

  // Brief splash auto-transition or instant Continue button
  useEffect(() => {
    if (stage !== 'splash') return;
    const timer = window.setTimeout(() => {
      setStage('welcome');
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'otp' || resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, resendTimer]);

  const provinceObj =
    ZAMBIA_PROVINCES.find((p) => p.province === province) ?? ZAMBIA_PROVINCES[0];

  const tutorialSlides = [
    {
      title: 'Schedule Verified Waste Pickups',
      body: 'Choose from 12 waste categories across all 10 Zambian provinces—from household plastics to ZEMA-certified e-waste.',
      icon: Recycle,
    },
    {
      title: 'Track Collectors in Real Time',
      body: 'Follow your assigned collection vehicle on the district map with live ETA updates, driver verification, and digital receipts.',
      icon: Truck,
    },
    {
      title: 'Earn EcoPoints & Keep Zambia Clean',
      body: 'Redeem verified recycling EcoPoints for Airtel/MTN airtime, Shoprite vouchers, or report illegal dumping to local councils.',
      icon: ShieldCheck,
    },
  ];

  const handleProvinceChange = (nextProv: string) => {
    setProvince(nextProv);
    const found = ZAMBIA_PROVINCES.find((p) => p.province === nextProv);
    if (found && found.districts.length > 0) {
      setDistrict(found.districts[0].name);
    }
  };

  const handleSwitchMethod = (nextMethod: 'phone' | 'email') => {
    setAuthMethod(nextMethod);
    setAuthError(null);
    setAuthNotice(null);
    setIdentifier('');
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAuthCredentials({
      mode: authMethod,
      identifier,
      password,
      isRegister: authTab === 'register',
    });
    if (!check.valid) {
      setAuthError(check.error || 'Please check your credentials.');
      return;
    }
    if (authTab === 'register' && (!acceptedTerms || !acceptedPrivacy)) {
      setAuthError('Accept both the Terms & Conditions and Privacy Policy to create an account.');
      return;
    }
    setAuthError(null);
    setAuthNotice(null);

    if (authMethod === 'email') {
      const email = identifier.trim();
      setAuthSubmitting(true);
      try {
        if (authTab === 'register') {
          onSignupStateChange?.(true);
          try {
            const { data, error } = await supabase.auth.signUp({
              email,
              password,
              options: {
                data: {
                  full_name: fullName.trim() || undefined,
                },
              },
            });
            if (error) {
              setAuthError(error.message);
              return;
            }
            // Never auto-login after signup; end any auto-created session first.
            if (data.session) {
              await supabase.auth.signOut();
            }
            setIdentifier(email);
            setPassword('');
            setAuthMethod('email');
            setAuthTab('signin');
            setStage('auth');
            if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
              window.history.replaceState({}, '', '/login');
            }
            setAuthNotice(
              data.session
                ? 'Account created successfully! Please sign in with your email and password.'
                : 'Account created! Check your email and confirm your account before logging in.'
            );
            return;
          } finally {
            onSignupStateChange?.(false);
          }
        }

        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setAuthError(error.message);
          return;
        }
        if (!data.session) {
          setAuthError('Check your email and confirm your account before logging in.');
          return;
        }
        onCompleteAuth({
          email: data.user?.email ?? email,
          language,
          province,
          district,
          gpsPermission,
          notificationsEnabled,
          rememberSession,
          biometricEnabled,
        });
        return;
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to connect to authentication service.');
        return;
      } finally {
        setAuthSubmitting(false);
      }
    }

    setAuthSubmitting(true);
    try {
      const cleanPhone = identifier.trim();
      const { error } = await supabase.auth.signInWithOtp({ phone: cleanPhone });
      if (error) {
        setAuthError(
          'SMS authentication is not enabled for this project yet. Please sign in or register using your email address.'
        );
        return;
      }
      setResendTimer(30);
      setOtpNotice(`A 6-digit SMS verification code was sent to ${cleanPhone}.`);
      setStage('otp');
    } catch {
      setAuthError(
        'SMS authentication is unavailable right now. Please continue with your email address.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setAuthError('Enter the 6-digit verification code sent via SMS.');
      return;
    }
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: identifier.trim(),
        token: otpCode.trim(),
        type: 'sms',
      });
      if (error || !data.session) {
        setAuthError(error?.message || 'Invalid or expired verification code.');
        return;
      }
      onCompleteAuth({
        fullName: fullName.trim() || undefined,
        phone: data.user?.phone ?? identifier.trim(),
        email: data.user?.email ?? undefined,
        language,
        province,
        district,
        gpsPermission,
        notificationsEnabled,
        rememberSession,
        biometricEnabled,
      });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to verify SMS code.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-slate-900 dark:bg-[#0B120F] dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
        {stage === 'splash' && (
          <div className="mx-auto flex max-w-md flex-col items-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#0F7A4D] text-white shadow-lg">
              <Leaf className="h-10 w-10" />
            </div>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              iclean Zm
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Zambian Smart Waste Management · Connecting Households, Collectors & Recyclers
            </p>
            <div className="mt-8 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStage('welcome')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-10 text-xs text-slate-500 dark:text-slate-400">
              © 2026 iclean Zm · Built by Chembe Mulila · All Rights Reserved
            </p>
          </div>
        )}

        {stage !== 'splash' && (
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            {/* Left Civic Showcase Column (Desktop / Tablet) */}
            <div className="hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-between rounded-3xl border border-slate-200 bg-white p-8 dark:border-[#22342B] dark:bg-[#131E19]">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F7A4D] text-white">
                      <Leaf className="h-5 w-5" />
                    </div>
                    <span className="font-display text-xl font-bold tracking-tight">iclean Zm</span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    All 10 Zambian Provinces · 2026
                  </span>
                </div>

                <h2 className="mt-8 text-3xl font-bold leading-tight text-slate-900 dark:text-white [text-wrap:balance]">
                  Cleaner neighbourhoods from Lusaka to the Copperbelt.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Book household or commercial waste collections, verify ZEMA-authorized handlers,
                  locate recycling centres, and turn sorted recyclables into EcoPoints rewards.
                </p>
              </div>

              <div className="relative mt-6 overflow-hidden rounded-2xl border border-slate-200 dark:border-[#22342B]">
                <img
                  src={ASSETS.heroLusaka}
                  alt="iclean Zm smart waste collection vehicle in Lusaka"
                  referrerPolicy="no-referrer"
                  className="h-64 w-full object-cover"
                />
                <div className="bg-gradient-to-t from-black/75 via-black/30 to-transparent absolute inset-0 flex items-end p-5">
                  <p className="text-xs font-medium text-white">
                    Live Smart Fleet Operations · Kabulonga & Greater Lusaka
                  </p>
                </div>
              </div>

              <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
                © 2026 iclean Zm · Built by Chembe Mulila · All Rights Reserved
              </p>
            </div>

            {/* Right Interactive Onboarding / Auth Card */}
            <div className="lg:col-span-6 flex flex-col justify-center rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-[#22342B] dark:bg-[#131E19]">
              {/* Mobile Brand Header */}
              <div className="mb-6 flex items-center justify-between lg:hidden">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F7A4D] text-white">
                    <Leaf className="h-4 w-4" />
                  </div>
                  <span className="font-display text-lg font-bold">iclean Zm</span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">Zambia 2026</span>
              </div>

              {stage === 'welcome' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400">
                      Welcome & 3-Step Guide · Step {tutorialStep + 1} of 3
                    </p>
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#0F1A15]">
                      {LANGUAGES.map((l) => (
                        <button
                          key={`wel-lang-${l.code}`}
                          type="button"
                          onClick={() => setLanguage(l.code)}
                          className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                            language === l.code
                              ? 'bg-white text-[#0F7A4D] shadow-sm dark:bg-[#1B2C24] dark:text-emerald-300'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(() => {
                    const CurrentIcon = tutorialSlides[tutorialStep].icon;
                    return (
                      <div className="mt-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4EE] text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-400">
                          <CurrentIcon className="h-6 w-6" />
                        </div>
                        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white [text-wrap:balance]">
                          {tutorialSlides[tutorialStep].title}
                        </h1>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {tutorialSlides[tutorialStep].body}
                        </p>
                      </div>
                    );
                  })()}

                  {/* Step Indicator Buttons */}
                  <div className="mt-6 flex items-center gap-2">
                    {tutorialSlides.map((slide, idx) => (
                      <button
                        key={slide.title}
                        type="button"
                        onClick={() => setTutorialStep(idx)}
                        aria-label={`Tutorial step ${idx + 1}`}
                        className={`h-2.5 rounded-full transition-all cursor-pointer ${
                          tutorialStep === idx
                            ? 'w-8 bg-[#0F7A4D]'
                            : 'w-2.5 bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                    {tutorialStep < 2 ? (
                      <button
                        type="button"
                        onClick={() => setTutorialStep((s) => s + 1)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                      >
                        <span>Next Step</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStage('setup')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                      >
                        <span>Configure Region & Permissions</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('signin');
                        setStage('auth');
                      }}
                      className="min-h-[44px] px-3 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                    >
                      Skip to Sign In
                    </button>
                  </div>

                  <div className="mt-8 grid grid-cols-2 gap-3 border-t border-slate-200 pt-6 dark:border-[#22342B]">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('signin');
                        setStage('auth');
                      }}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-100 dark:hover:bg-[#1C2C24] cursor-pointer"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('register');
                        setStage('setup');
                      }}
                      className="min-h-[44px] rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
                    >
                      Create Account
                    </button>
                  </div>
                </div>
              )}

              {stage === 'setup' && (
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Language, Location & Permissions
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Personalize iclean Zm for your Zambian province and district.
                  </p>

                  <div className="mt-5 space-y-4">
                    <div>
                      <label
                        htmlFor="setup-language"
                        className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Preferred Language</span>
                      </label>
                      <select
                        id="setup-language"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-[#2A3F34] dark:bg-[#0F1A15] dark:text-slate-100"
                      >
                        {LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.label} — {l.nativeLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="setup-province"
                          className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Province
                        </label>
                        <select
                          id="setup-province"
                          value={province}
                          onChange={(e) => handleProvinceChange(e.target.value)}
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-[#2A3F34] dark:bg-[#0F1A15] dark:text-slate-100"
                        >
                          {ZAMBIA_PROVINCES.map((p) => (
                            <option key={p.province} value={p.province}>
                              {p.province}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="setup-district"
                          className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          District
                        </label>
                        <select
                          id="setup-district"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-[#2A3F34] dark:bg-[#0F1A15] dark:text-slate-100"
                        >
                          {provinceObj.districts.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-[#22342B]">
                      <label className="flex min-h-[44px] items-center justify-between gap-3 cursor-pointer">
                        <span className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                          <MapPin className="h-4 w-4 text-[#0F7A4D]" />
                          <span>Allow GPS location for pickups & dumping reports</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={gpsPermission}
                          onChange={(e) => setGpsPermission(e.target.checked)}
                          className="h-5 w-5 accent-[#0F7A4D]"
                        />
                      </label>

                      <label className="flex min-h-[44px] items-center justify-between gap-3 cursor-pointer">
                        <span className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                          <Bell className="h-4 w-4 text-[#0F7A4D]" />
                          <span>Enable collector arrival & EcoPoints notifications</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={notificationsEnabled}
                          onChange={(e) => setNotificationsEnabled(e.target.checked)}
                          className="h-5 w-5 accent-[#0F7A4D]"
                        />
                      </label>
                    </div>

                    <div className="space-y-2 border-t border-slate-200 pt-4 text-xs dark:border-[#22342B]">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => setAcceptedTerms(e.target.checked)}
                          className="h-4 w-4 accent-[#0F7A4D]"
                        />
                        <span>
                          I accept the{' '}
                          <button
                            type="button"
                            onClick={() => setShowPolicyModal('terms')}
                            className="font-semibold text-[#0F7A4D] underline cursor-pointer"
                          >
                            Terms & Conditions
                          </button>
                        </span>
                      </label>
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptedPrivacy}
                          onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                          className="h-4 w-4 accent-[#0F7A4D]"
                        />
                        <span>
                          I accept the{' '}
                          <button
                            type="button"
                            onClick={() => setShowPolicyModal('privacy')}
                            className="font-semibold text-[#0F7A4D] underline cursor-pointer"
                          >
                            Privacy Policy (Zambia Data Protection Act)
                          </button>
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setStage('welcome')}
                      className="min-h-[44px] px-3 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!acceptedTerms || !acceptedPrivacy}
                      onClick={() => setStage('auth')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] disabled:opacity-50 cursor-pointer"
                    >
                      <span>Continue to Account</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {stage === 'auth' && (
                <div>
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0F1A15]">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('signin');
                        setAuthError(null);
                        setAuthNotice(null);
                      }}
                      className={`flex-1 min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                        authTab === 'signin'
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2C24] dark:text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('register');
                        setAuthError(null);
                        setAuthNotice(null);
                      }}
                      className={`flex-1 min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                        authTab === 'register'
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2C24] dark:text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSwitchMethod('phone')}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                        authMethod === 'phone'
                          ? 'border-[#0F7A4D] bg-[#EAF4EE] text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-300'
                          : 'border-slate-200 text-slate-600 dark:border-[#2A3F34] dark:text-slate-400'
                      }`}
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>Phone Number</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMethod('email')}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                        authMethod === 'email'
                          ? 'border-[#0F7A4D] bg-[#EAF4EE] text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-300'
                          : 'border-slate-200 text-slate-600 dark:border-[#2A3F34] dark:text-slate-400'
                      }`}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Email Address</span>
                    </button>
                  </div>

                  <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3.5">
                    {authTab === 'register' && (
                      <div>
                        <label
                          htmlFor="auth-fullname"
                          className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Full Name
                        </label>
                        <input
                          id="auth-fullname"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-identifier"
                        className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {authMethod === 'phone' ? 'Zambian Mobile Number' : 'Email Address'}
                      </label>
                      <input
                        id="auth-identifier"
                        type={authMethod === 'phone' ? 'tel' : 'email'}
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={
                          authMethod === 'phone' ? '+260 9XX XXX XXX' : 'you@example.com'
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label
                          htmlFor="auth-password"
                          className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Password
                        </label>
                        {authTab === 'signin' && (
                          <button
                            type="button"
                            onClick={() => setStage('forgot')}
                            className="text-xs font-semibold text-[#0F7A4D] hover:underline dark:text-emerald-400 cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <input
                        id="auth-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberSession}
                          onChange={(e) => setRememberSession(e.target.checked)}
                          className="h-4 w-4 accent-[#0F7A4D]"
                        />
                        <span>Remember login session</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={biometricEnabled}
                          onChange={(e) => setBiometricEnabled(e.target.checked)}
                          className="h-4 w-4 accent-[#0F7A4D]"
                        />
                        <span>Enable biometric sign-in</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full min-h-[46px] rounded-xl bg-[#0F7A4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                      {authSubmitting
                        ? authTab === 'signin'
                          ? 'Signing In...'
                          : 'Creating Account...'
                        : authTab === 'signin'
                          ? 'Sign In to iclean Zm'
                          : authMethod === 'email'
                            ? 'Create Account'
                            : 'Create Account & Send SMS OTP'}
                    </button>

                    {authNotice && (
                      <p
                        role="status"
                        className="rounded-xl bg-[#EAF4EE] px-3.5 py-2.5 text-xs font-medium text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-300"
                      >
                        {authNotice}
                      </p>
                    )}

                    {authError && (
                      <p
                        role="alert"
                        className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300"
                      >
                        {authError}
                      </p>
                    )}
                  </form>
                </div>
              )}

              {stage === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4EE] text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-400">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h1 className="text-2xl font-bold">Verify SMS OTP Code</h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {otpNotice || `Enter the 6-digit verification code sent to ${identifier}.`}
                  </p>
                  <div>
                    <label htmlFor="otp-input" className="mb-1 block text-xs font-semibold">
                      6-Digit SMS Code
                    </label>
                    <input
                      id="otp-input"
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      className="w-full min-h-[48px] rounded-xl border border-slate-200 bg-white px-4 font-mono-tabular text-lg tracking-widest dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                    />
                  </div>

                  {authError && (
                    <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                      {authError}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      disabled={resendTimer > 0}
                      onClick={async () => {
                        setResendTimer(30);
                        const { error } = await supabase.auth.signInWithOtp({ phone: identifier.trim() });
                        setOtpNotice(
                          error
                            ? error.message
                            : `New SMS verification code sent to ${identifier.trim()}.`
                        );
                      }}
                      className="font-semibold text-[#0F7A4D] disabled:text-slate-400 cursor-pointer"
                    >
                      {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend SMS Code'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage('auth')}
                      className="text-slate-500 hover:underline cursor-pointer"
                    >
                      Change number
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full min-h-[46px] rounded-xl bg-[#0F7A4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                  >
                    Verify & Enter Dashboard
                  </button>
                </form>
              )}

              {stage === 'forgot' && (
                <div className="space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4EE] text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-400">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h1 className="text-2xl font-bold">Forgot Password</h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Enter your registered email address to receive a password reset link.
                  </p>
                  <input
                    type="email"
                    value={resetEmailOrPhone}
                    onChange={(e) => setResetEmailOrPhone(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Registered email"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                  />
                  {resetStatus && (
                    <p className="rounded-xl bg-[#EAF4EE] px-3.5 py-2.5 text-xs font-medium text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-300">
                      {resetStatus}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setResetStatus(null);
                        setStage('auth');
                      }}
                      className="min-h-[44px] px-3 text-sm font-medium text-slate-600 cursor-pointer"
                    >
                      Back to Sign In
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const target = resetEmailOrPhone.trim();
                        if (!target || !target.includes('@')) {
                          setResetStatus('Please enter a valid email address.');
                          return;
                        }
                        const { error } = await supabase.auth.resetPasswordForEmail(target);
                        if (error) {
                          setResetStatus(error.message);
                          return;
                        }
                        setResetStatus(`Password reset link sent to ${target}. Check your inbox.`);
                      }}
                      className="min-h-[44px] rounded-xl bg-[#0F7A4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                    >
                      Send Reset Link
                    </button>
                  </div>
                </div>
              )}

              {stage === 'reset' && (
                <div className="space-y-4">
                  <h1 className="text-2xl font-bold">Reset Password</h1>
                  {resetStatus && (
                    <p className="rounded-xl bg-[#EAF4EE] px-3.5 py-2.5 text-xs font-medium text-[#0F7A4D] dark:bg-[#1B3328] dark:text-emerald-300">
                      {resetStatus}
                    </p>
                  )}
                  <div>
                    <label htmlFor="reset-new-pw" className="mb-1 block text-xs font-semibold">
                      New Password
                    </label>
                    <input
                      id="reset-new-pw"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (newPassword.length < 6) {
                        setResetStatus('Password must be at least 6 characters.');
                        return;
                      }
                      const { error } = await supabase.auth.updateUser({ password: newPassword });
                      if (error) {
                        setResetStatus(error.message);
                        return;
                      }
                      setPassword('');
                      setNewPassword('');
                      setResetStatus(null);
                      setAuthNotice('Password updated. You can now sign in.');
                      setStage('auth');
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-[#0F7A4D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
                  >
                    Save New Password & Sign In
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Terms & Privacy Modal */}
      {showPolicyModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-lg font-bold">
              {showPolicyModal === 'terms'
                ? 'iclean Zm Terms & Conditions (2026)'
                : 'iclean Zm Privacy Policy'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {showPolicyModal === 'terms'
                ? 'By using iclean Zm, households and commercial premises agree to sort recyclable materials cleanly, refrain from placing unregulated hazardous or medical waste in standard bins, and verify collector arrivals using issued booking reference numbers.'
                : 'iclean Zm processes your phone number, pickup GPS coordinates, and waste photos strictly to coordinate collections, award EcoPoints, and escalate illegal dumping reports to participating Zambian local councils in compliance with the Zambia Data Protection Act.'}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPolicyModal(null)}
                className="min-h-[44px] rounded-xl bg-[#0F7A4D] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
