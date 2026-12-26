import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Moon,
  Phone,
  Recycle,
  ShieldCheck,
  Sun,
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
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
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
  darkMode = false,
  onToggleDarkMode,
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
  const [showPassword, setShowPassword] = useState(false);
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
  const [resetIsError, setResetIsError] = useState(false);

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
        setAuthError(
          err instanceof Error ? err.message : 'Unable to connect to authentication service.'
        );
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

  if (stage === 'splash') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F7F5] px-6 text-center text-[#0F1C16] dark:bg-[#0A120F] dark:text-[#EFF5F2]">
        <div className="animate-ui-in flex max-w-md flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0C7448] text-white shadow-lg shadow-[#0C7448]/20">
            <Leaf className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">iclean Zm</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#42544B] dark:text-[#BFD0C7]">
            Zambian Smart Waste Management · Connecting households, authorized collectors, and recycling centres.
          </p>
          <div className="mt-7 h-1 w-40 overflow-hidden rounded-full bg-[#DFE6E1] dark:bg-[#203129]">
            <div className="animate-indeterminate h-full w-1/2 rounded-full bg-[#0C7448] dark:bg-[#2FB377]" />
          </div>
          <button
            type="button"
            onClick={() => setStage('welcome')}
            className="ui-btn-primary mt-8 inline-flex min-h-[46px] items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-12 text-xs text-[#66786F] dark:text-[#8EA398]">
            © 2026 iclean Zm · Built by Chembe Mulila · All Rights Reserved
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#0F1C16] dark:bg-[#0D1612] dark:text-[#EFF5F2]">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
        {/* Left Full-Bleed Editorial Visual Panel */}
        <aside className="relative hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-between overflow-hidden bg-[#0A1A13] p-10 xl:p-14 text-white">
          <img
            src={ASSETS.heroLusaka}
            alt="iclean Zm smart waste collection vehicle in Lusaka"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05100B]/96 via-[#06150E]/78 to-[#06120D]/52" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#05100B]/55 via-transparent to-transparent" />

          {/* Top Brand Lockup */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center">
              <img
                src="/assets/aistudio/iClean_Zambia_Smart_Waste_Logo_98d52abe.png"
                alt="iclean Zm — Smart Waste Management for a Cleaner Zambia"
                className="h-20 w-auto object-contain drop-shadow-md xl:h-[88px]"
              />
            </div>
            <span className="text-xs font-medium text-emerald-100/85 whitespace-nowrap">
              All 10 Zambian Provinces · 2026
            </span>
          </div>

          {/* Center Editorial Message */}
          <div className="relative z-10 max-w-lg py-12">
            <p className="text-xs font-semibold tracking-wide text-emerald-300">
              Smart Waste Collection & Recycling
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-white drop-shadow-sm xl:text-[2.75rem] [text-wrap:balance]">
              Cleaner neighbourhoods from Lusaka to the Copperbelt.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-200/95">
              Book household or commercial waste collections, verify ZEMA-authorized handlers, locate recycling centres, and turn sorted recyclables into EcoPoints rewards.
            </p>

            {/* Unboxed Editorial Coverage Strip */}
            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-white/20 pt-6">
              <div>
                <dt className="text-xs text-slate-300">Coverage</dt>
                <dd className="mt-1 font-mono-tabular text-lg font-semibold text-white">10 Provinces</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-300">Waste Streams</dt>
                <dd className="mt-1 font-mono-tabular text-lg font-semibold text-white">12 Sorted</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-300">Payments</dt>
                <dd className="mt-1 text-lg font-semibold text-white">Airtel & MTN</dd>
              </div>
            </dl>
          </div>

          {/* Footer Attribution */}
          <div className="relative z-10 flex items-center justify-between text-xs text-slate-300/85">
            <span>© 2026 iclean Zm · Built by Chembe Mulila · All Rights Reserved</span>
          </div>
        </aside>

        {/* Right Interactive Auth & Onboarding Column */}
        <main className="relative flex flex-col justify-between bg-white px-5 py-6 sm:px-10 lg:col-span-6 lg:px-14 xl:px-20 dark:bg-[#0D1612]">
          {/* Top Utility Bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center lg:invisible">
              <img
                src="/assets/aistudio/iClean_Zambia_Smart_Waste_Logo_98d52abe.png"
                alt="iclean Zm — Smart Waste Management for a Cleaner Zambia"
                className="h-16 w-auto object-contain"
              />
            </div>

            <div className="flex items-center gap-3">
              {stage === 'auth' && (
                <button
                  type="button"
                  onClick={() => setStage('welcome')}
                  className="text-xs font-medium text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-[#EFF5F2] whitespace-nowrap cursor-pointer"
                >
                  How it works
                </button>
              )}
              {onToggleDarkMode && (
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  aria-label="Toggle dark or light theme"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFE6E1] text-[#42544B] transition-colors hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#BFD0C7] dark:hover:bg-[#16231E] cursor-pointer"
                >
                  {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>

          {/* Centered Form / Onboarding Container */}
          <div className="mx-auto my-auto w-full max-w-[440px] py-8 animate-ui-in">
            {stage === 'welcome' && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0C7448] dark:text-[#2FB377]">
                    Step {tutorialStep + 1} of 3 · Quick Tour
                  </p>
                  <div className="flex items-center gap-1 rounded-lg bg-[#EFF3F0] p-1 dark:bg-[#16231E]">
                    {LANGUAGES.map((l) => (
                      <button
                        key={`wel-lang-${l.code}`}
                        type="button"
                        onClick={() => setLanguage(l.code)}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          language === l.code
                            ? 'bg-white text-[#0C7448] shadow-xs dark:bg-[#203129] dark:text-emerald-300'
                            : 'text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398]'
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
                    <div className="mt-6">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F2EC] text-[#0C7448] dark:bg-[#152B22] dark:text-[#2FB377]">
                        <CurrentIcon className="h-6 w-6" />
                      </div>
                      <h2 className="mt-5 text-3xl font-bold leading-tight text-[#0F1C16] dark:text-[#EFF5F2] [text-wrap:balance]">
                        {tutorialSlides[tutorialStep].title}
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-[#42544B] dark:text-[#BFD0C7]">
                        {tutorialSlides[tutorialStep].body}
                      </p>
                    </div>
                  );
                })()}

                <div className="mt-7 flex items-center gap-2">
                  {tutorialSlides.map((slide, idx) => (
                    <button
                      key={slide.title}
                      type="button"
                      onClick={() => setTutorialStep(idx)}
                      aria-label={`Tutorial step ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        tutorialStep === idx
                          ? 'w-8 bg-[#0C7448] dark:bg-[#2FB377]'
                          : 'w-2 bg-[#DFE6E1] dark:bg-[#203129]'
                      }`}
                    />
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  {tutorialStep < 2 ? (
                    <button
                      type="button"
                      onClick={() => setTutorialStep((s) => s + 1)}
                      className="ui-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <span>Next Step</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStage('setup')}
                      className="ui-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <span>Choose Region</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signin');
                      setStage('auth');
                    }}
                    className="min-h-[44px] px-3 text-sm font-medium text-[#42544B] hover:text-[#0F1C16] dark:text-[#BFD0C7] dark:hover:text-white whitespace-nowrap cursor-pointer"
                  >
                    Skip to Sign In
                  </button>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-3 border-t border-[#DFE6E1] pt-6 dark:border-[#203129]">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signin');
                      setStage('auth');
                    }}
                    className="min-h-[44px] rounded-xl border border-[#DFE6E1] px-4 py-2.5 text-sm font-semibold text-[#0F1C16] transition-colors hover:bg-[#EFF3F0] dark:border-[#203129] dark:text-[#EFF5F2] dark:hover:bg-[#16231E] cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setStage('setup');
                    }}
                    className="min-h-[44px] rounded-xl bg-[#0F1C16] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3328] dark:bg-[#2FB377] dark:text-[#06140E] dark:hover:bg-[#259A65] cursor-pointer"
                  >
                    Create Account
                  </button>
                </div>
              </div>
            )}

            {stage === 'setup' && (
              <div>
                <p className="text-xs font-semibold text-[#0C7448] dark:text-[#2FB377]">
                  Personalization
                </p>
                <h2 className="mt-1.5 text-2xl font-bold text-[#0F1C16] sm:text-3xl dark:text-[#EFF5F2]">
                  Region & Permissions
                </h2>
                <p className="mt-1.5 text-sm text-[#42544B] dark:text-[#BFD0C7]">
                  Tailor collectors, language, and alerts for your Zambian district.
                </p>

                <div className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="setup-language"
                      className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#42544B] dark:text-[#BFD0C7]"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Preferred Language</span>
                    </label>
                    <select
                      id="setup-language"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                      className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#111B17] dark:text-[#EFF5F2]"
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
                        className="mb-1.5 block text-xs font-semibold text-[#42544B] dark:text-[#BFD0C7]"
                      >
                        Province
                      </label>
                      <select
                        id="setup-province"
                        value={province}
                        onChange={(e) => handleProvinceChange(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#111B17] dark:text-[#EFF5F2]"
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
                        className="mb-1.5 block text-xs font-semibold text-[#42544B] dark:text-[#BFD0C7]"
                      >
                        District
                      </label>
                      <select
                        id="setup-district"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm text-[#0F1C16] dark:border-[#203129] dark:bg-[#111B17] dark:text-[#EFF5F2]"
                      >
                        {provinceObj.districts.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1 border-t border-[#DFE6E1] pt-4 dark:border-[#203129]">
                    <label className="flex min-h-[44px] items-center justify-between gap-3 cursor-pointer">
                      <span className="flex items-center gap-2.5 text-sm text-[#42544B] dark:text-[#BFD0C7]">
                        <MapPin className="h-4 w-4 shrink-0 text-[#0C7448] dark:text-[#2FB377]" />
                        <span>Allow GPS location for pickups & reports</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={gpsPermission}
                        onChange={(e) => setGpsPermission(e.target.checked)}
                        className="h-4 w-4 accent-[#0C7448]"
                      />
                    </label>

                    <label className="flex min-h-[44px] items-center justify-between gap-3 cursor-pointer">
                      <span className="flex items-center gap-2.5 text-sm text-[#42544B] dark:text-[#BFD0C7]">
                        <Bell className="h-4 w-4 shrink-0 text-[#0C7448] dark:text-[#2FB377]" />
                        <span>Enable arrival & EcoPoints notifications</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={notificationsEnabled}
                        onChange={(e) => setNotificationsEnabled(e.target.checked)}
                        className="h-4 w-4 accent-[#0C7448]"
                      />
                    </label>
                  </div>

                  <div className="space-y-2.5 border-t border-[#DFE6E1] pt-4 text-xs text-[#42544B] dark:border-[#203129] dark:text-[#BFD0C7]">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="h-4 w-4 accent-[#0C7448]"
                      />
                      <span>
                        I accept the{' '}
                        <button
                          type="button"
                          onClick={() => setShowPolicyModal('terms')}
                          className="font-semibold text-[#0C7448] underline dark:text-[#2FB377] cursor-pointer"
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
                        className="h-4 w-4 accent-[#0C7448]"
                      />
                      <span>
                        I accept the{' '}
                        <button
                          type="button"
                          onClick={() => setShowPolicyModal('privacy')}
                          className="font-semibold text-[#0C7448] underline dark:text-[#2FB377] cursor-pointer"
                        >
                          Privacy Policy (Zambia Data Protection Act)
                        </button>
                      </span>
                    </label>
                  </div>
                </div>

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStage('welcome')}
                    className="min-h-[44px] px-3 text-sm font-medium text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!acceptedTerms || !acceptedPrivacy}
                    onClick={() => setStage('auth')}
                    className="ui-btn-primary inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <span>Continue to Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {stage === 'auth' && (
              <div>
                <h2 className="text-3xl font-bold tracking-tight text-[#0F1C16] dark:text-[#EFF5F2] [text-wrap:balance]">
                  {authTab === 'signin' ? 'Welcome back' : 'Create your account'}
                </h2>
                <p className="mt-2 text-sm text-[#42544B] dark:text-[#BFD0C7]">
                  {authTab === 'signin'
                    ? 'Sign in to manage pickups, track collectors, and redeem EcoPoints.'
                    : 'Join iclean Zm for scheduled pickups and verified recycling rewards.'}
                </p>

                {/* Primary Segmented Auth Mode Toggle */}
                <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-[#EFF3F0] p-1 dark:bg-[#16231E]">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signin');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      authTab === 'signin'
                        ? 'bg-white text-[#0F1C16] shadow-xs dark:bg-[#22352C] dark:text-white'
                        : 'text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-white'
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
                    className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-white text-[#0F1C16] shadow-xs dark:bg-[#22352C] dark:text-white'
                        : 'text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-white'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* Clean Underline Tabs for Auth Method (no extra pill box clutter) */}
                <div className="mt-5 flex items-center gap-6 border-b border-[#DFE6E1] dark:border-[#203129]">
                  <button
                    type="button"
                    onClick={() => handleSwitchMethod('email')}
                    className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      authMethod === 'email'
                        ? 'border-[#0C7448] text-[#0C7448] dark:border-[#2FB377] dark:text-[#2FB377]'
                        : 'border-transparent text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-white'
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email Address</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMethod('phone')}
                    className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      authMethod === 'phone'
                        ? 'border-[#0C7448] text-[#0C7448] dark:border-[#2FB377] dark:text-[#2FB377]'
                        : 'border-transparent text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-white'
                    }`}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Phone Number</span>
                  </button>
                </div>

                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
                  {authTab === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="mb-1.5 block text-xs font-semibold text-[#42544B] dark:text-[#BFD0C7]"
                      >
                        Full Name
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm text-[#0F1C16] placeholder:text-[#8EA398] dark:border-[#203129] dark:bg-[#111B17] dark:text-[#EFF5F2]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-identifier"
                      className="mb-1.5 block text-xs font-semibold text-[#42544B] dark:text-[#BFD0C7]"
                    >
                      {authMethod === 'phone' ? 'Zambian Mobile Number' : 'Email Address'}
                    </label>
                    <input
                      id="auth-identifier"
                      type={authMethod === 'phone' ? 'tel' : 'email'}
                      autoComplete={authMethod === 'phone' ? 'tel' : 'email'}
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={
                        authMethod === 'phone' ? '+260 9XX XXX XXX' : 'you@example.com'
                      }
                      className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm text-[#0F1C16] placeholder:text-[#8EA398] dark:border-[#203129] dark:bg-[#111B17] dark:text-[#EFF5F2]"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="auth-password"
                        className="text-xs font-semibold text-[#42544B] dark:text-[#BFD0C7]"
                      >
                        Password
                      </label>
                      {authTab === 'signin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setResetStatus(null);
                            setResetIsError(false);
                            setStage('forgot');
                          }}
                          className="text-xs font-semibold text-[#0C7448] hover:underline dark:text-[#2FB377] whitespace-nowrap cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={authTab === 'signin' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white pl-3.5 pr-11 text-sm text-[#0F1C16] placeholder:text-[#8EA398] dark:border-[#203129] dark:bg-[#111B17] dark:text-[#EFF5F2]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] dark:hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-[#42544B] dark:text-[#BFD0C7]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberSession}
                        onChange={(e) => setRememberSession(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#0C7448]"
                      />
                      <span>Keep me signed in</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="ui-btn-primary mt-1 inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {authSubmitting
                        ? authTab === 'signin'
                          ? 'Signing In...'
                          : 'Creating Account...'
                        : authTab === 'signin'
                          ? 'Sign In to iclean Zm'
                          : authMethod === 'email'
                            ? 'Create Account'
                            : 'Create Account & Send SMS OTP'}
                    </span>
                    {!authSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>

                  {authNotice && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-xl border border-[#0C7448]/25 bg-[#E6F2EC] px-3.5 py-3 text-xs font-medium text-[#0C7448] dark:border-[#2FB377]/30 dark:bg-[#152B22] dark:text-emerald-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{authNotice}</span>
                    </div>
                  )}

                  {authError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{authError}</span>
                    </div>
                  )}
                </form>
              </div>
            )}

            {stage === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F2EC] text-[#0C7448] dark:bg-[#152B22] dark:text-[#2FB377]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                  Verify SMS Code
                </h2>
                <p className="text-sm text-[#42544B] dark:text-[#BFD0C7]">
                  {otpNotice || `Enter the 6-digit verification code sent to ${identifier}.`}
                </p>
                <div>
                  <label htmlFor="otp-input" className="mb-1.5 block text-xs font-semibold">
                    6-Digit SMS Code
                  </label>
                  <input
                    id="otp-input"
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full min-h-[50px] rounded-xl border border-[#DFE6E1] bg-white px-4 font-mono-tabular text-lg tracking-[0.28em] dark:border-[#203129] dark:bg-[#111B17]"
                  />
                </div>

                {authError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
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
                    className="font-semibold text-[#0C7448] disabled:text-[#8EA398] dark:text-[#2FB377] cursor-pointer"
                  >
                    {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend SMS Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage('auth')}
                    className="text-[#66786F] hover:underline dark:text-[#8EA398] cursor-pointer"
                  >
                    Change number
                  </button>
                </div>

                <button
                  type="submit"
                  className="ui-btn-primary w-full min-h-[46px] rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  Verify & Enter Dashboard
                </button>
              </form>
            )}

            {stage === 'forgot' && (
              <div className="space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F2EC] text-[#0C7448] dark:bg-[#152B22] dark:text-[#2FB377]">
                  <Lock className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                  Reset your password
                </h2>
                <p className="text-sm text-[#42544B] dark:text-[#BFD0C7]">
                  Enter your registered email address and we will send you a password reset link.
                </p>
                <div>
                  <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold text-[#42544B] dark:text-[#BFD0C7]">
                    Email Address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={resetEmailOrPhone}
                    onChange={(e) => setResetEmailOrPhone(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm dark:border-[#203129] dark:bg-[#111B17]"
                  />
                </div>
                {resetStatus && (
                  <p
                    className={`rounded-xl px-3.5 py-3 text-xs font-medium ${
                      resetIsError
                        ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                        : 'bg-[#E6F2EC] text-[#0C7448] dark:bg-[#152B22] dark:text-emerald-300'
                    }`}
                  >
                    {resetStatus}
                  </p>
                )}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetStatus(null);
                      setResetIsError(false);
                      setStage('auth');
                    }}
                    className="min-h-[44px] px-3 text-sm font-medium text-[#66786F] hover:text-[#0F1C16] dark:text-[#8EA398] cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const target = resetEmailOrPhone.trim();
                      if (!target || !target.includes('@')) {
                        setResetIsError(true);
                        setResetStatus('Please enter a valid email address.');
                        return;
                      }
                      const { error } = await supabase.auth.resetPasswordForEmail(target);
                      if (error) {
                        setResetIsError(true);
                        setResetStatus(error.message);
                        return;
                      }
                      setResetIsError(false);
                      setResetStatus(`Password reset link sent to ${target}. Check your inbox.`);
                    }}
                    className="ui-btn-primary min-h-[46px] rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Send Reset Link
                  </button>
                </div>
              </div>
            )}

            {stage === 'reset' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
                  Set a new password
                </h2>
                {resetStatus && (
                  <p className="rounded-xl bg-[#E6F2EC] px-3.5 py-2.5 text-xs font-medium text-[#0C7448] dark:bg-[#152B22] dark:text-emerald-300">
                    {resetStatus}
                  </p>
                )}
                <div>
                  <label htmlFor="reset-new-pw" className="mb-1.5 block text-xs font-semibold">
                    New Password
                  </label>
                  <input
                    id="reset-new-pw"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full min-h-[46px] rounded-xl border border-[#DFE6E1] bg-white px-3.5 text-sm dark:border-[#203129] dark:bg-[#111B17]"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (newPassword.length < 6) {
                      setResetIsError(true);
                      setResetStatus('Password must be at least 6 characters.');
                      return;
                    }
                    const { error } = await supabase.auth.updateUser({ password: newPassword });
                    if (error) {
                      setResetIsError(true);
                      setResetStatus(error.message);
                      return;
                    }
                    setPassword('');
                    setNewPassword('');
                    setResetStatus(null);
                    setResetIsError(false);
                    setAuthNotice('Password updated. You can now sign in.');
                    setStage('auth');
                  }}
                  className="ui-btn-primary w-full min-h-[46px] rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  Save New Password & Sign In
                </button>
              </div>
            )}
          </div>

          {/* Mobile Footer */}
          <p className="text-center text-xs text-[#66786F] lg:invisible dark:text-[#8EA398]">
            © 2026 iclean Zm · Built by Chembe Mulila · All Rights Reserved
          </p>
        </main>
      </div>

      {/* Terms & Privacy Modal */}
      {showPolicyModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div className="ui-panel w-full max-w-lg p-6">
            <h2 className="text-lg font-bold text-[#0F1C16] dark:text-[#EFF5F2]">
              {showPolicyModal === 'terms'
                ? 'iclean Zm Terms & Conditions (2026)'
                : 'iclean Zm Privacy Policy'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#42544B] dark:text-[#BFD0C7]">
              {showPolicyModal === 'terms'
                ? 'By using iclean Zm, households and commercial premises agree to sort recyclable materials cleanly, refrain from placing unregulated hazardous or medical waste in standard bins, and verify collector arrivals using issued booking reference numbers.'
                : 'iclean Zm processes your phone number, pickup GPS coordinates, and waste photos strictly to coordinate collections, award EcoPoints, and escalate illegal dumping reports to participating Zambian local councils in compliance with the Zambia Data Protection Act.'}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPolicyModal(null)}
                className="ui-btn-primary min-h-[42px] rounded-xl px-5 text-sm font-semibold cursor-pointer"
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
