import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  HelpCircle,
  LogOut,
  MapPin,
  Moon,
  Plus,
  Shield,
  Sun,
  Trash2,
} from 'lucide-react';
import { FAQ_ITEMS, LANGUAGES, ZAMBIA_PROVINCES } from '../data/zambiaData';
import { LanguageCode, SavedAddress, UserProfile } from '../types/iclean';
import {
  deleteStorageFile,
  isStoragePath,
  saveAvatarPathToProfile,
  uploadUserFile,
} from '../utils/supabaseStorage';
import { generateUuid } from '../utils/supabaseDb';
import { supabase } from '../supabaseClient.js';
import { SignedImage } from './SignedImage';

interface ProfileSettingsViewProps {
  user: UserProfile;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onAddAddress: (addr: SavedAddress) => void;
  onRemoveAddress: (id: string) => void;
  onSetDefaultAddress: (id: string) => void;
  onLogout: () => void;
  onDeactivateAccount: () => void;
  onDeleteAccount: () => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  user,
  darkMode,
  onToggleDarkMode,
  onUpdateProfile,
  onAddAddress,
  onRemoveAddress,
  onSetDefaultAddress,
  onLogout,
  onDeactivateAccount,
  onDeleteAccount,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [email, setEmail] = useState(user.email);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [newLabel, setNewLabel] = useState('');
  const [newProvince, setNewProvince] = useState(user.province);
  const [newDistrict, setNewDistrict] = useState(user.district);
  const [newTownship, setNewTownship] = useState(user.township);
  const [newStreet, setNewStreet] = useState('');
  const [newLandmark, setNewLandmark] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwFeedback, setPwFeedback] = useState<string | null>(null);
  const [pwError, setPwError] = useState<boolean>(false);
  const [pwUpdating, setPwUpdating] = useState<boolean>(false);

  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSent, setSupportSent] = useState<string | null>(null);

  const [confirmDanger, setConfirmDanger] = useState<'deactivate' | 'delete' | null>(null);

  useEffect(() => {
    setFullName(user.fullName);
    setPhone(user.phone);
    setEmail(user.email);
  }, [user.fullName, user.phone, user.email]);

  const userInitials = (user.fullName || user.email || 'U')
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const provinceObj =
    ZAMBIA_PROVINCES.find((p) => p.province === newProvince) ?? ZAMBIA_PROVINCES[0];

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      fullName: fullName.trim() || user.fullName,
      phone: phone.trim() || user.phone,
      email: email.trim() || user.email,
    });
    setSaveFeedback('Personal details updated.');
    window.setTimeout(() => setSaveFeedback(null), 2500);
  };

  const [avatarUploading, setAvatarUploading] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const previousAvatar = user.avatarUrl;
    setAvatarUploading(true);
    try {
      const { path } = await uploadUserFile({
        file,
        featureName: 'avatars',
        itemId: user.id || 'profile',
      });
      await saveAvatarPathToProfile(path);
      onUpdateProfile({ avatarUrl: path });
      if (isStoragePath(previousAvatar)) {
        await deleteStorageFile(previousAvatar).catch(() => {});
      }
      setSaveFeedback('Profile photo updated.');
    } catch (err) {
      setSaveFeedback(
        err instanceof Error ? `Photo upload failed: ${err.message}` : 'Photo upload failed.'
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleAddAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newStreet.trim()) return;
    onAddAddress({
      id: generateUuid(),
      label: newLabel.trim(),
      province: newProvince,
      district: newDistrict,
      township: newTownship.trim() || newDistrict,
      streetAddress: newStreet.trim(),
      landmark: newLandmark.trim() || 'Main entrance',
      lat: -15.4167,
      lng: 28.2833,
      isDefault: user.savedAddresses.length === 0,
    });
    setNewLabel('');
    setNewStreet('');
    setNewLandmark('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Profile & Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage personal details, saved pickup addresses, language, theme, privacy, and EcoZed support.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#131E19] dark:text-slate-100 cursor-pointer"
        >
          {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
        </button>
      </div>

      {saveFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#0F7A4D]/30 bg-[#EAF4EE] px-4 py-3 text-sm font-medium text-[#0F7A4D] dark:bg-[#162C22] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{saveFeedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Personal Profile, Addresses, Security */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSavePersonal}
            className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]"
          >
            <h2 className="text-base font-bold">Personal Details & Photo</h2>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {user.avatarUrl ? (
                <SignedImage
                  src={user.avatarUrl}
                  alt={user.fullName || user.email}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full border border-slate-200 object-cover dark:border-[#2A3F34]"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-[#EAF4EE] text-lg font-bold text-[#0F7A4D] dark:border-[#2A3F34] dark:bg-[#1B3328] dark:text-emerald-300">
                  {userInitials}
                </div>
              )}
              <label className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer">
                <Camera className="h-4 w-4 text-[#0F7A4D]" />
                <span>{avatarUploading ? 'Uploading...' : 'Change Profile Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={avatarUploading}
                  onChange={handleAvatarChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="prof-name" className="mb-1 block text-xs font-semibold">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="mb-1 block text-xs font-semibold">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
              <div>
                <label htmlFor="prof-email" className="mb-1 block text-xs font-semibold">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-5 min-h-[44px] rounded-xl bg-[#0F7A4D] px-5 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
            >
              Save Profile Changes
            </button>
          </form>

          {/* Saved Pickup Addresses */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#0F7A4D]" />
              <h2 className="text-base font-bold">Saved Pickup Locations ({user.savedAddresses.length})</h2>
            </div>

            {user.savedAddresses.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                No saved pickup addresses yet. Add your first location below.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#22342B]">
                {user.savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {addr.label} {addr.isDefault ? '· Default' : ''}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        {addr.streetAddress}, {addr.township}, {addr.district} ({addr.landmark})
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => onSetDefaultAddress(addr.id)}
                          className="min-h-[34px] rounded-lg border border-slate-200 px-2.5 font-medium dark:border-[#2A3F34] cursor-pointer"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Delete ${addr.label}`}
                        onClick={() => onRemoveAddress(addr.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddAddressSubmit}
              className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-[#22342B]"
            >
              <p className="text-xs font-semibold">Add New Pickup Location</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label (e.g. Parents' Home)"
                  aria-label="New address label"
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
                <select
                  aria-label="New address province"
                  value={newProvince}
                  onChange={(e) => {
                    const p = e.target.value;
                    setNewProvince(p);
                    const found = ZAMBIA_PROVINCES.find((x) => x.province === p);
                    if (found?.districts[0]) setNewDistrict(found.districts[0].name);
                  }}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  {ZAMBIA_PROVINCES.map((p) => (
                    <option key={p.province} value={p.province}>
                      {p.province}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="New address district"
                  value={newDistrict}
                  onChange={(e) => setNewDistrict(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  {provinceObj.districts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newTownship}
                  onChange={(e) => setNewTownship(e.target.value)}
                  placeholder="Township"
                  aria-label="New address township"
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
                <input
                  type="text"
                  value={newStreet}
                  onChange={(e) => setNewStreet(e.target.value)}
                  placeholder="Street / Plot Address"
                  aria-label="New street address"
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
                <input
                  type="text"
                  value={newLandmark}
                  onChange={(e) => setNewLandmark(e.target.value)}
                  placeholder="Nearby Landmark"
                  aria-label="New address landmark"
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Pickup Location</span>
              </button>
            </form>
          </section>

          {/* Change Password */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-base font-bold">Change Password</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                aria-label="Current password"
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                aria-label="New password"
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
              />
            </div>
            <button
              type="button"
              disabled={pwUpdating}
              onClick={async () => {
                if (newPassword.length < 6) {
                  setPwError(true);
                  setPwFeedback('New password must be at least 6 characters.');
                  return;
                }
                setPwUpdating(true);
                setPwError(false);
                setPwFeedback(null);
                try {
                  const { error } = await supabase.auth.updateUser({ password: newPassword });
                  if (error) {
                    setPwError(true);
                    setPwFeedback(error.message);
                    return;
                  }
                  setPwError(false);
                  setPwFeedback('Password updated securely.');
                  setCurrentPassword('');
                  setNewPassword('');
                } catch (err) {
                  setPwError(true);
                  setPwFeedback(err instanceof Error ? err.message : 'Unable to update password.');
                } finally {
                  setPwUpdating(false);
                }
              }}
              className="mt-3 min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold hover:bg-slate-50 disabled:opacity-60 dark:border-[#2A3F34] cursor-pointer"
            >
              {pwUpdating ? 'Updating...' : 'Update Password'}
            </button>
            {pwFeedback && (
              <p className={`mt-2 text-xs ${pwError ? 'text-red-600 dark:text-red-400' : 'text-[#0F7A4D] dark:text-emerald-400'}`}>
                {pwFeedback}
              </p>
            )}
          </section>
        </div>

        {/* Right Column: Language, Preferences, FAQ, Contact EcoZed, Account Controls */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-base font-bold">Language, Notifications & Privacy</h2>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label htmlFor="pref-lang" className="mb-1 block font-semibold">
                  App Language
                </label>
                <select
                  id="pref-lang"
                  value={user.language}
                  onChange={(e) =>
                    onUpdateProfile({ language: e.target.value as LanguageCode })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label} ({l.nativeLabel})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex min-h-[40px] items-center justify-between gap-2 cursor-pointer">
                <span>SMS Pickup & Collector Arrival Alerts</span>
                <input
                  type="checkbox"
                  checked={user.notifySms}
                  onChange={(e) => onUpdateProfile({ notifySms: e.target.checked })}
                  className="h-4 w-4 accent-[#0F7A4D]"
                />
              </label>

              <label className="flex min-h-[40px] items-center justify-between gap-2 cursor-pointer">
                <span>Email Invoices & Monthly Impact Summaries</span>
                <input
                  type="checkbox"
                  checked={user.notifyEmail}
                  onChange={(e) => onUpdateProfile({ notifyEmail: e.target.checked })}
                  className="h-4 w-4 accent-[#0F7A4D]"
                />
              </label>

              <label className="flex min-h-[40px] items-center justify-between gap-2 cursor-pointer">
                <span>GPS Location Permission for Pickups</span>
                <input
                  type="checkbox"
                  checked={user.gpsPermission}
                  onChange={(e) => onUpdateProfile({ gpsPermission: e.target.checked })}
                  className="h-4 w-4 accent-[#0F7A4D]"
                />
              </label>

              <label className="flex min-h-[40px] items-center justify-between gap-2 cursor-pointer">
                <span>Share Live Pin Only With Assigned Collector</span>
                <input
                  type="checkbox"
                  checked={user.shareLocationWithCollector}
                  onChange={(e) =>
                    onUpdateProfile({ shareLocationWithCollector: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0F7A4D]"
                />
              </label>
            </div>
          </section>

          {/* Help, FAQ & Contact EcoZed */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[#0F7A4D]" />
              <h2 className="text-base font-bold">Frequently Asked Questions & Support</h2>
            </div>

            <div className="mt-3 divide-y divide-slate-100 text-xs dark:divide-[#22342B]">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="py-2.5">
                  <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white">
                    {item.q}
                  </summary>
                  <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>

            <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 dark:border-[#22342B]">
              <p className="text-xs font-bold">Contact EcoZed / iclean Zm Helpdesk</p>
              <p className="font-mono-tabular text-xs text-slate-500">
                Toll-Free Support: +260 211 000 412 · support@ecozed.zm
              </p>
              <input
                type="text"
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder="Subject (e.g. Missed collection inquiry)"
                className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
              />
              <textarea
                rows={2}
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Write to EcoZed operations..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!supportSubject.trim() || !supportMessage.trim()) return;
                  setSupportSent('Support ticket logged with EcoZed Zambia.');
                  setSupportSubject('');
                  setSupportMessage('');
                }}
                className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white dark:bg-emerald-600 cursor-pointer"
              >
                Send Message to EcoZed
              </button>
              {supportSent && (
                <p className="text-xs font-medium text-[#0F7A4D] dark:text-emerald-400">
                  {supportSent}
                </p>
              )}
            </div>
          </section>

          {/* Session & Account Governance */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-slate-500" />
              <h2 className="text-base font-bold">Session & Account Controls</h2>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Secure Logout</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmDanger('deactivate')}
                className="min-h-[44px] rounded-xl border border-amber-200 bg-amber-50 px-4 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 cursor-pointer"
              >
                Deactivate Account Temporarily
              </button>

              <button
                type="button"
                onClick={() => setConfirmDanger('delete')}
                className="min-h-[44px] rounded-xl border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 cursor-pointer"
              >
                Delete Account Permanently
              </button>
            </div>
          </section>
        </div>
      </div>

      {confirmDanger && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-lg font-bold">
              {confirmDanger === 'deactivate'
                ? 'Deactivate iclean Zm Account?'
                : 'Delete iclean Zm Account Permanently?'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {confirmDanger === 'deactivate'
                ? 'Your scheduled recurring pickups will be paused and you will be signed out until you reactivate.'
                : 'This permanently deletes your profile data, saved addresses, bookings, and EcoPoints records from your account.'}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDanger(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold dark:border-[#2A3F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmDanger === 'deactivate') {
                    onDeactivateAccount();
                  } else {
                    onDeleteAccount();
                  }
                  setConfirmDanger(null);
                }}
                className="min-h-[42px] rounded-xl bg-red-600 px-4 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
