import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Info,
  MapPin,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  COLLECTORS,
  WASTE_CATEGORIES,
  ZAMBIA_PROVINCES,
} from '../data/zambiaData';
import {
  BookingFrequency,
  PaymentMethod,
  PickupBooking,
  ServiceType,
  UserProfile,
  WasteCategoryId,
} from '../types/iclean';
import {
  calculateBookingEstimate,
  formatZMW,
  generateRefCode,
  validateBookingInput,
} from '../utils/wasteLogic';
import {
  deleteStorageFile,
  isStoragePath,
  saveBookingPhotosToDb,
  uploadUserFile,
} from '../utils/supabaseStorage';
import { generateUuid } from '../utils/supabaseDb';
import { InteractiveMap } from './InteractiveMap';
import { SignedImage } from './SignedImage';

interface BookingViewProps {
  user: UserProfile;
  initialCategory?: WasteCategoryId;
  repeatBooking?: PickupBooking | null;
  onConfirmBooking: (booking: PickupBooking) => void;
  onOpenReceipt: (booking: PickupBooking) => void;
  onTrackBooking: (bookingId: string) => void;
  bookings: PickupBooking[];
  onRescheduleBooking: (id: string, nextDate: string, nextTime: string) => void;
  onCancelBooking: (id: string) => void;
  onOpenSortingGuide?: () => void;
}

export const BookingView: React.FC<BookingViewProps> = ({
  user,
  initialCategory,
  repeatBooking,
  onConfirmBooking,
  onOpenReceipt,
  onTrackBooking,
  bookings,
  onRescheduleBooking,
  onCancelBooking,
  onOpenSortingGuide,
}) => {
  const defaultAddr = user.savedAddresses.find((a) => a.isDefault) ?? user.savedAddresses[0];

  const [category, setCategory] = useState<WasteCategoryId>(
    repeatBooking?.category ?? initialCategory ?? 'plastic'
  );

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);
  const todayIso = new Date().toISOString().slice(0, 10);
  const [quantityLabel, setQuantityLabel] = useState(
    repeatBooking?.quantityLabel ?? ''
  );
  const [estimatedWeightKg, setEstimatedWeightKg] = useState<number>(
    repeatBooking?.estimatedWeightKg ?? 15
  );
  const [draftBookingId, setDraftBookingId] = useState<string>(
    () => generateUuid()
  );
  const [photoUrls, setPhotoUrls] = useState<string[]>(
    repeatBooking?.photoUrls?.length ? repeatBooking.photoUrls : []
  );
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [locationMode, setLocationMode] = useState<'gps' | 'manual' | 'saved'>(
    user.savedAddresses.length > 0 ? 'saved' : 'manual'
  );
  const [selectedSavedId, setSelectedSavedId] = useState(defaultAddr?.id ?? '');
  const [province, setProvince] = useState(repeatBooking?.province ?? user.province);
  const [district, setDistrict] = useState(repeatBooking?.district ?? user.district);
  const [township, setTownship] = useState(repeatBooking?.township ?? user.township);
  const [address, setAddress] = useState(
    repeatBooking?.address ?? defaultAddr?.streetAddress ?? ''
  );
  const [landmark, setLandmark] = useState(
    repeatBooking?.landmark ?? defaultAddr?.landmark ?? ''
  );
  const [lat, setLat] = useState(repeatBooking?.lat ?? defaultAddr?.lat ?? -15.4167);
  const [lng, setLng] = useState(repeatBooking?.lng ?? defaultAddr?.lng ?? 28.2833);

  const [scheduledDate, setScheduledDate] = useState(todayIso);
  const [scheduledTime, setScheduledTime] = useState('09:00 - 11:00');
  const [frequency, setFrequency] = useState<BookingFrequency>(
    repeatBooking?.frequency ?? 'One-time'
  );
  const [serviceType, setServiceType] = useState<ServiceType>(
    repeatBooking?.serviceType ?? 'Residential'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Airtel Money');
  const [promoCode, setPromoCode] = useState('');
  const [instructions, setInstructions] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmedBooking, setConfirmedBooking] = useState<PickupBooking | null>(null);
  const [showCancelPolicy, setShowCancelPolicy] = useState(false);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<PickupBooking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayIso);
  const [rescheduleTime, setRescheduleTime] = useState('10:00 - 12:00');

  const estimate = useMemo(
    () =>
      calculateBookingEstimate({
        category,
        estimatedWeightKg,
        frequency,
        serviceType,
        promoCode,
      }),
    [category, estimatedWeightKg, frequency, serviceType, promoCode]
  );

  const selectedCatInfo = WASTE_CATEGORIES.find((c) => c.id === category) ?? WASTE_CATEGORIES[0];

  const availableCollectors = COLLECTORS.filter((c) =>
    c.authorizedTiers.includes(estimate.handlingTier)
  );

  const provinceObj =
    ZAMBIA_PROVINCES.find((p) => p.province === province) ?? ZAMBIA_PROVINCES[0];

  const handleSavedAddressChange = (addrId: string) => {
    setSelectedSavedId(addrId);
    const found = user.savedAddresses.find((a) => a.id === addrId);
    if (found) {
      setProvince(found.province);
      setDistrict(found.district);
      setTownship(found.township);
      setAddress(found.streetAddress);
      setLandmark(found.landmark);
      setLat(found.lat);
      setLng(found.lng);
    }
  };

  const handleUseCurrentGps = () => {
    setLocationMode('gps');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(Number(pos.coords.latitude.toFixed(4)));
          setLng(Number(pos.coords.longitude.toFixed(4)));
        },
        () => {
          setLat(-15.4212);
          setLng(28.3298);
        },
        { timeout: 2500 }
      );
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    e.target.value = '';
    if (!files || files.length === 0) return;

    const remainingSlots = Math.max(0, 4 - photoUrls.length);
    const batch = Array.from(files).slice(0, remainingSlots);
    if (batch.length === 0) return;

    setPhotoError(null);
    setPhotoUploading(true);
    try {
      const uploadedPaths: string[] = [];
      for (const file of batch) {
        const { path } = await uploadUserFile({
          file,
          featureName: 'bookings',
          itemId: draftBookingId,
        });
        uploadedPaths.push(path);
      }
      setPhotoUrls((prev) => [...prev, ...uploadedPaths].slice(0, 4));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleRemovePhoto = async (idx: number) => {
    const targetUrl = photoUrls[idx];
    const nextUrls = photoUrls.filter((_, i) => i !== idx);
    setPhotoUrls(nextUrls);
    if (targetUrl && isStoragePath(targetUrl)) {
      try {
        await deleteStorageFile(targetUrl);
        await saveBookingPhotosToDb(draftBookingId, nextUrls);
      } catch (err) {
        setPhotoError(err instanceof Error ? err.message : 'Unable to delete photo.');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateBookingInput({
      estimatedWeightKg,
      address,
      scheduledDate,
      scheduledTime,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});

    const assignedCollector = availableCollectors[0] ?? COLLECTORS[0];
    const ref = generateRefCode('ICZ');
    const payPrefix =
      paymentMethod === 'Airtel Money'
        ? 'AM-ZM'
        : paymentMethod === 'MTN MoMo'
        ? 'MOMO-ZM'
        : 'CASH-ZM';

    const newBooking: PickupBooking = {
      id: draftBookingId,
      reference: ref,
      category,
      quantityLabel: quantityLabel.trim() || 'Standard load',
      estimatedWeightKg: Number(estimatedWeightKg),
      photoUrls,
      province,
      district,
      township,
      address: address.trim(),
      landmark: landmark.trim() || 'Main gate',
      lat,
      lng,
      scheduledDate,
      scheduledTime,
      frequency,
      serviceType,
      instructions: instructions.trim(),
      status: 'Confirmed',
      collectorId: assignedCollector.id,
      estimatedFeeZMW: estimate.baseFeeZMW,
      discountZMW: estimate.totalDiscountZMW,
      finalFeeZMW: estimate.finalFeeZMW,
      promoCode: estimate.promoApplied ?? undefined,
      paymentMethod,
      paymentStatus: paymentMethod === 'Cash' ? 'Pending' : 'Paid',
      paymentRef: `${payPrefix}-${Math.floor(100000 + Math.random() * 899999)}`,
      ecoPointsAwarded: estimate.estimatedEcoPoints,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    onConfirmBooking(newBooking);
    setConfirmedBooking(newBooking);
    setDraftBookingId(generateUuid());
    setPhotoUrls([]);
  };

  const manageableBookings = bookings.filter((b) =>
    ['Pending', 'Confirmed', 'Assigned'].includes(b.status)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Book Waste Collection
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Select waste category, GPS or manual address, recurrence, and mobile money payment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCancelPolicy((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#0F7A4D] hover:underline dark:text-emerald-400 cursor-pointer"
        >
          <Info className="h-4 w-4" />
          <span>{showCancelPolicy ? 'Hide Cancellation Policy' : 'View Cancellation Policy'}</span>
        </button>
      </div>

      {showCancelPolicy && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 dark:border-[#22342B] dark:bg-[#131E19] dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-white">
            iclean Zm Booking & Cancellation Policy
          </p>
          <p className="mt-1 text-xs leading-relaxed">
            Reschedule or cancel free of charge up to 2 hours before your scheduled time slot.
            Cancellations after the collector is En Route incur a ZMW 15 dispatch callout fee;
            pre-paid Airtel Money / MTN MoMo balances are refunded automatically within 24 hours.
          </p>
        </div>
      )}

      {confirmedBooking && (
        <div
          role="status"
          className="rounded-2xl border border-[#0F7A4D]/30 bg-[#EAF4EE] p-6 dark:border-emerald-700/40 dark:bg-[#162C22]"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#0F7A4D] dark:text-emerald-400" />
              <div>
                <p className="text-xs font-semibold text-[#0F7A4D] dark:text-emerald-300">
                  Booking Confirmed
                </p>
                <h2 className="mt-0.5 font-mono-tabular text-xl font-bold text-slate-900 dark:text-white">
                  Ref: {confirmedBooking.reference}
                </h2>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                  {selectedCatInfo.name} · {confirmedBooking.estimatedWeightKg} kg ·{' '}
                  {formatZMW(confirmedBooking.finalFeeZMW)} ({confirmedBooking.paymentMethod})
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenReceipt(confirmedBooking)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#2A3F34] dark:bg-[#131E19] dark:text-slate-100 cursor-pointer"
              >
                <FileText className="h-4 w-4" />
                <span>Digital Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => onTrackBooking(confirmedBooking.id)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F7A4D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
              >
                <span>Track Assigned Collector</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Waste Category Selector (All 12 + Hazardous Regulated) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  1. Select Waste Category
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  12 standard Zambian waste streams plus regulated hazardous handling notice.
                </p>
              </div>
              {onOpenSortingGuide && (
                <button
                  type="button"
                  onClick={onOpenSortingGuide}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#0F7A4D] hover:bg-slate-50 dark:border-[#2A3F34] dark:text-emerald-400 dark:hover:bg-[#192821] cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Open Sorting Guide</span>
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {WASTE_CATEGORIES.map((cat) => {
                const selected = cat.id === category;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex min-h-[72px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#0F7A4D] bg-[#EAF4EE]/70 dark:border-emerald-400 dark:bg-[#193226]'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-[#22342B] dark:bg-[#0F1A15] dark:hover:bg-[#16251E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {cat.name}
                      </span>
                      <span className="font-mono-tabular shrink-0 text-xs font-semibold text-[#0F7A4D] dark:text-emerald-400">
                        {cat.ecoPointsPerKg} pts/kg
                      </span>
                    </div>
                    <span className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {cat.shortDesc}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedCatInfo.handlingNote && (
              <div
                role="note"
                className={`mt-4 flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                  estimate.isRegulatedHazardous
                    ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200'
                    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
                }`}
              >
                {estimate.isRegulatedHazardous ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div>
                  <p className="font-semibold">
                    {estimate.isRegulatedHazardous
                      ? 'Separate Regulated Handling Required'
                      : 'Authorized Collector Routing Enforced'}
                  </p>
                  <p className="mt-0.5 leading-relaxed">{selectedCatInfo.handlingNote}</p>
                </div>
              </div>
            )}
          </section>

          {/* 2. Quantity, Weight & Photos */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              2. Quantity, Weight & Waste Photos
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bk-qty" className="mb-1 block text-xs font-semibold">
                  Waste Quantity Description
                </label>
                <input
                  id="bk-qty"
                  type="text"
                  value={quantityLabel}
                  onChange={(e) => setQuantityLabel(e.target.value)}
                  placeholder="e.g. 4 large bags or 2 wheelie bins"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>

              <div>
                <label htmlFor="bk-weight" className="mb-1 block text-xs font-semibold">
                  Estimated Weight (kg)
                </label>
                <input
                  id="bk-weight"
                  type="number"
                  min={1}
                  max={5000}
                  value={estimatedWeightKg}
                  onChange={(e) => setEstimatedWeightKg(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 font-mono-tabular text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
                {errors.weight && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.weight}</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-semibold">
                Upload Waste Photos (helps collector dispatch right vehicle)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2A3F34] dark:text-slate-200 dark:hover:bg-[#192821] cursor-pointer">
                  <Camera className="h-4 w-4 text-[#0F7A4D]" />
                  <span>{photoUploading ? 'Uploading...' : 'Attach Waste Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={photoUploading}
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {photoUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative h-14 w-16 overflow-hidden rounded-lg border border-slate-200 dark:border-[#2A3F34]"
                  >
                    <SignedImage
                      src={url}
                      alt={`Waste upload ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove photo ${idx + 1}`}
                      onClick={() => void handleRemovePhoto(idx)}
                      className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded bg-black/70 text-white cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              {photoError && (
                <p role="alert" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                  {photoError}
                </p>
              )}
            </div>
          </section>

          {/* 3. Collection Location & Schedule */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              3. Collection Location & Schedule
            </h2>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLocationMode('saved')}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                  locationMode === 'saved'
                    ? 'bg-[#0F7A4D] text-white'
                    : 'border border-slate-200 text-slate-700 dark:border-[#2A3F34] dark:text-slate-300'
                }`}
              >
                Saved Addresses
              </button>
              <button
                type="button"
                onClick={handleUseCurrentGps}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                  locationMode === 'gps'
                    ? 'bg-[#0F7A4D] text-white'
                    : 'border border-slate-200 text-slate-700 dark:border-[#2A3F34] dark:text-slate-300'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Use Current GPS</span>
              </button>
              <button
                type="button"
                onClick={() => setLocationMode('manual')}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                  locationMode === 'manual'
                    ? 'bg-[#0F7A4D] text-white'
                    : 'border border-slate-200 text-slate-700 dark:border-[#2A3F34] dark:text-slate-300'
                }`}
              >
                Enter Address Manually
              </button>
            </div>

            {locationMode === 'saved' && (
              <div className="mt-4">
                <label htmlFor="bk-saved-addr" className="mb-1 block text-xs font-semibold">
                  Select Saved Pickup Location
                </label>
                {user.savedAddresses.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-3.5 py-3 text-xs text-slate-500 dark:border-[#2A3F34] dark:text-slate-400">
                    No saved addresses yet. Enter your address manually below or add one in Profile & Settings.
                  </p>
                ) : (
                  <select
                    id="bk-saved-addr"
                    value={selectedSavedId}
                    onChange={(e) => handleSavedAddressChange(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                  >
                    {user.savedAddresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} — {a.streetAddress} ({a.district})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {locationMode === 'gps' && (
              <div className="mt-4">
                <InteractiveMap
                  mode="picker"
                  lat={lat}
                  lng={lng}
                  locationLabel="Pickup Pin"
                  onPickLocation={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                />
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="bk-province" className="mb-1 block text-xs font-semibold">
                  Province
                </label>
                <select
                  id="bk-province"
                  value={province}
                  onChange={(e) => {
                    const p = e.target.value;
                    setProvince(p);
                    const found = ZAMBIA_PROVINCES.find((x) => x.province === p);
                    if (found?.districts[0]) {
                      setDistrict(found.districts[0].name);
                      setTownship(found.districts[0].townships[0] || '');
                    }
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  {ZAMBIA_PROVINCES.map((p) => (
                    <option key={p.province} value={p.province}>
                      {p.province}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bk-district" className="mb-1 block text-xs font-semibold">
                  District
                </label>
                <select
                  id="bk-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  {provinceObj.districts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bk-township" className="mb-1 block text-xs font-semibold">
                  Township / Area
                </label>
                <input
                  id="bk-township"
                  type="text"
                  value={township}
                  onChange={(e) => setTownship(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bk-address" className="mb-1 block text-xs font-semibold">
                  Street / Plot Address
                </label>
                <input
                  id="bk-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot number and street name"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.address}</p>
                )}
              </div>
              <div>
                <label htmlFor="bk-landmark" className="mb-1 block text-xs font-semibold">
                  Nearby Landmark
                </label>
                <input
                  id="bk-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Nearby mall, school, or junction"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="bk-date" className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Collection Date</span>
                </label>
                <input
                  id="bk-date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
              <div>
                <label htmlFor="bk-time" className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Preferred Time</span>
                </label>
                <select
                  id="bk-time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  <option value="07:00 - 09:00">07:00 - 09:00</option>
                  <option value="09:00 - 11:00">09:00 - 11:00</option>
                  <option value="11:00 - 13:00">11:00 - 13:00</option>
                  <option value="14:00 - 16:00">14:00 - 16:00</option>
                  <option value="16:00 - 18:00">16:00 - 18:00</option>
                </select>
              </div>
              <div>
                <label htmlFor="bk-freq" className="mb-1 block text-xs font-semibold">
                  Frequency
                </label>
                <select
                  id="bk-freq"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as BookingFrequency)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  <option value="One-time">One-time</option>
                  <option value="Weekly">Weekly (10% off)</option>
                  <option value="Monthly">Monthly (5% off)</option>
                </select>
              </div>
              <div>
                <label htmlFor="bk-service" className="mb-1 block text-xs font-semibold">
                  Property Type
                </label>
                <select
                  id="bk-service"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as ServiceType)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="bk-instructions" className="mb-1 block text-xs font-semibold">
                Collection Instructions (optional)
              </label>
              <textarea
                id="bk-instructions"
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Gate code, dog warning, or where sorted bags are placed..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
              />
            </div>
          </section>
        </div>

        {/* Right Sticky Summary & Payment Method Column */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Available Collector Services & Checkout
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {availableCollectors.length} qualified{' '}
              {availableCollectors.length === 1 ? 'collector' : 'collectors'} available in {district}.
            </p>

            <div className="mt-4 space-y-2 border-y border-slate-200 py-3 text-xs dark:border-[#22342B]">
              {availableCollectors.map((col) => (
                <div key={col.id} className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {col.name} · {col.vehicleRegistration}
                  </span>
                  <span className="font-mono-tabular text-[#0F7A4D] dark:text-emerald-400">
                    {col.rating}★
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <label htmlFor="bk-promo" className="mb-1 block text-xs font-semibold">
                Promo Code (try ICLEAN20 or LUSAKA10)
              </label>
              <input
                id="bk-promo"
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Enter promo code"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 font-mono-tabular text-xs uppercase dark:border-[#2A3F34] dark:bg-[#0F1A15]"
              />
              {estimate.promoApplied && (
                <p className="mt-1 text-xs font-medium text-[#0F7A4D] dark:text-emerald-400">
                  Promo {estimate.promoApplied} applied (-{formatZMW(estimate.promoDiscountZMW)})
                </p>
              )}
            </div>

            <div className="mt-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Payment Method</span>
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['Airtel Money', 'MTN MoMo', 'Cash'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                      paymentMethod === method
                        ? 'border-[#0F7A4D] bg-[#EAF4EE] text-[#0F7A4D] dark:border-emerald-400 dark:bg-[#193226] dark:text-emerald-300'
                        : 'border-slate-200 text-slate-700 dark:border-[#2A3F34] dark:text-slate-300'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-[#22342B]">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Estimated Fee</dt>
                <dd className="font-mono-tabular">{formatZMW(estimate.baseFeeZMW)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Discounts</dt>
                <dd className="font-mono-tabular text-[#0F7A4D] dark:text-emerald-400">
                  -{formatZMW(estimate.totalDiscountZMW)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Est. EcoPoints</dt>
                <dd className="font-mono-tabular font-semibold text-[#C2651A]">
                  +{estimate.estimatedEcoPoints} pts
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold dark:border-[#22342B]">
                <dt>Total Due</dt>
                <dd className="font-mono-tabular">{formatZMW(estimate.finalFeeZMW)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              className="mt-5 w-full min-h-[48px] rounded-xl bg-[#0F7A4D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
            >
              Confirm Waste Pickup Booking
            </button>
          </div>

          {/* Reschedule / Cancel Upcoming Bookings */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Manage Scheduled Bookings ({manageableBookings.length})
            </h3>
            {manageableBookings.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No upcoming bookings pending dispatch.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 dark:divide-[#22342B]">
                {manageableBookings.map((b) => (
                  <div key={b.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {b.reference} · {b.status}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {b.scheduledDate} ({b.scheduledTime})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(b);
                          setRescheduleDate(b.scheduledDate);
                          setRescheduleTime(b.scheduledTime);
                        }}
                        className="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-medium hover:bg-slate-50 dark:border-[#2A3F34] dark:hover:bg-[#1C2C24] cursor-pointer"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => onCancelBooking(b.id)}
                        className="min-h-[34px] rounded-lg border border-red-200 px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        Cancel Booking
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </form>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <h2 className="text-lg font-bold">Reschedule {rescheduleTarget.reference}</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="resched-date" className="mb-1 block text-xs font-semibold">
                  New Collection Date
                </label>
                <input
                  id="resched-date"
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                />
              </div>
              <div>
                <label htmlFor="resched-time" className="mb-1 block text-xs font-semibold">
                  New Time Slot
                </label>
                <select
                  id="resched-time"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
                >
                  <option value="07:00 - 09:00">07:00 - 09:00</option>
                  <option value="09:00 - 11:00">09:00 - 11:00</option>
                  <option value="11:00 - 13:00">11:00 - 13:00</option>
                  <option value="14:00 - 16:00">14:00 - 16:00</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-medium dark:border-[#2A3F34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onRescheduleBooking(rescheduleTarget.id, rescheduleDate, rescheduleTime);
                  setRescheduleTarget(null);
                }}
                className="min-h-[44px] rounded-xl bg-[#0F7A4D] px-4 text-sm font-semibold text-white cursor-pointer"
              >
                Save Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
