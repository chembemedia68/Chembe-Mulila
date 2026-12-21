import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  EyeOff,
  Flag,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { WASTE_CATEGORIES, ZAMBIA_PROVINCES } from '../data/zambiaData';
import { DumpingReport, WasteCategoryId } from '../types/iclean';
import { generateRefCode, getWasteCategoryInfo } from '../utils/wasteLogic';
import {
  deleteStorageFile,
  isStoragePath,
  uploadUserFile,
} from '../utils/supabaseStorage';
import { generateUuid } from '../utils/supabaseDb';
import { InteractiveMap } from './InteractiveMap';
import { SignedImage } from './SignedImage';

interface DumpingReportViewProps {
  reports: DumpingReport[];
  defaultProvince: string;
  defaultDistrict: string;
  onSubmitReport: (report: DumpingReport) => void;
  onFlagDuplicate: (reportId: string) => void;
}

export const DumpingReportView: React.FC<DumpingReportViewProps> = ({
  reports,
  defaultProvince,
  defaultDistrict,
  onSubmitReport,
  onFlagDuplicate,
}) => {
  const [province, setProvince] = useState(defaultProvince);
  const [district, setDistrict] = useState(defaultDistrict);
  const [locationDescription, setLocationDescription] = useState('');
  const [category, setCategory] = useState<WasteCategoryId>('plastic');
  const [lat, setLat] = useState(-15.4167);
  const [lng, setLng] = useState(28.2833);
  const [draftReportId, setDraftReportId] = useState<string>(() => generateUuid());
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [duplicateOfRef, setDuplicateOfRef] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const provinceObj =
    ZAMBIA_PROVINCES.find((p) => p.province === province) ?? ZAMBIA_PROVINCES[0];

  const handleCaptureGps = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(Number(pos.coords.latitude.toFixed(4)));
          setLng(Number(pos.coords.longitude.toFixed(4)));
        },
        () => {
          setLat(Number((-15.418 + (Math.random() - 0.5) * 0.01).toFixed(4)));
          setLng(Number((28.325 + (Math.random() - 0.5) * 0.01).toFixed(4)));
        },
        { timeout: 2500 }
      );
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const previousPhoto = photoUrl;
    setError(null);
    setPhotoUploading(true);
    try {
      const { path } = await uploadUserFile({
        file,
        featureName: 'dumping-reports',
        itemId: draftReportId,
      });
      setPhotoUrl(path);
      if (isStoragePath(previousPhoto)) {
        await deleteStorageFile(previousPhoto).catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? `Photo upload failed: ${err.message}` : 'Photo upload failed.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (locationDescription.trim().length < 6) {
      setError('Provide a clear location description (at least 6 characters).');
      return;
    }
    setError(null);
    const ref = generateRefCode('DMP');
    const newReport: DumpingReport = {
      id: draftReportId,
      reference: ref,
      province,
      district,
      locationDescription: locationDescription.trim(),
      lat,
      lng,
      category,
      photoUrl,
      anonymous,
      duplicateOfRef: duplicateOfRef.trim() || undefined,
      authorityReferred: `${district} City / Municipal Council Inspectorate`,
      status: 'Admin Review',
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    onSubmitReport(newReport);
    setSubmittedRef(ref);
    setLocationDescription('');
    setDuplicateOfRef('');
    setDraftReportId(generateUuid());
    setPhotoUrl('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          Illegal Dumping Reporting
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Report roadside or drainage dumping with GPS coordinates and photos for council escalation.
        </p>
      </div>

      {submittedRef && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-[#0F7A4D]/30 bg-[#EAF4EE] p-4 text-sm text-[#0F7A4D] dark:bg-[#162C22] dark:text-emerald-300"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>
            Incident submitted! Reference{' '}
            <strong className="font-mono-tabular">{submittedRef}</strong> queued for admin review &
            local authority referral.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]"
        >
          <h2 className="text-base font-bold">Submit Illegal Dumping Incident</h2>

          <InteractiveMap
            mode="picker"
            lat={lat}
            lng={lng}
            locationLabel="Dumping Site Pin"
            onPickLocation={(newLat, newLng) => {
              setLat(newLat);
              setLng(newLng);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-tabular text-xs text-slate-600 dark:text-slate-400">
              Coordinates: {lat.toFixed(4)}, {lng.toFixed(4)}
            </span>
            <button
              type="button"
              onClick={handleCaptureGps}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-[#0F7A4D]" />
              <span>Capture Current GPS</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="dmp-province" className="mb-1 block text-xs font-semibold">
                Province
              </label>
              <select
                id="dmp-province"
                value={province}
                onChange={(e) => {
                  const p = e.target.value;
                  setProvince(p);
                  const found = ZAMBIA_PROVINCES.find((x) => x.province === p);
                  if (found?.districts[0]) setDistrict(found.districts[0].name);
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
              <label htmlFor="dmp-district" className="mb-1 block text-xs font-semibold">
                District
              </label>
              <select
                id="dmp-district"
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
          </div>

          <div>
            <label htmlFor="dmp-cat" className="mb-1 block text-xs font-semibold">
              Primary Waste Category
            </label>
            <select
              id="dmp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as WasteCategoryId)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
            >
              {WASTE_CATEGORIES.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dmp-desc" className="mb-1 block text-xs font-semibold">
              Location Description & Landmarks
            </label>
            <textarea
              id="dmp-desc"
              rows={3}
              value={locationDescription}
              onChange={(e) => setLocationDescription(e.target.value)}
              placeholder="e.g. Uncollected plastic bags and rubble blocking storm drain behind market..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-[#2A3F34] dark:bg-[#0F1A15]"
            />
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold">Dumping Site Photo</span>
              <div className="flex items-center gap-3">
                {photoUrl ? (
                  <SignedImage
                    src={photoUrl}
                    alt="Dumping evidence preview"
                    referrerPolicy="no-referrer"
                    className="h-14 w-20 rounded-lg border border-slate-200 object-cover dark:border-[#2A3F34]"
                  />
                ) : (
                  <div className="flex h-14 w-20 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-[#2A3F34] dark:bg-[#0F1A15]">
                    <Camera className="h-4 w-4" />
                  </div>
                )}
                <label className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50 dark:border-[#2A3F34] cursor-pointer">
                  <Camera className="h-3.5 w-3.5 text-[#0F7A4D]" />
                  <span>{photoUploading ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={photoUploading}
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="dmp-dup" className="mb-1 block text-xs font-semibold">
                Duplicate of Existing Ref? (Optional)
              </label>
              <input
                id="dmp-dup"
                type="text"
                value={duplicateOfRef}
                onChange={(e) => setDuplicateOfRef(e.target.value)}
                placeholder="e.g. DMP-2026-123456"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 font-mono-tabular text-xs dark:border-[#2A3F34] dark:bg-[#0F1A15]"
              />
            </div>
          </div>

          <label className="flex min-h-[44px] items-center gap-2.5 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
              className="h-4 w-4 accent-[#0F7A4D]"
            />
            <EyeOff className="h-4 w-4 text-slate-400" />
            <span>Submit anonymously (hide my name from public council logs)</span>
          </label>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#0F7A4D] px-5 text-sm font-semibold text-white hover:bg-[#0C643F] cursor-pointer"
          >
            Submit Illegal Dumping Report
          </button>
        </form>

        {/* Previous Reports & Status Tracker */}
        <section className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#22342B] dark:bg-[#131E19]">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#C2651A]" />
              <h2 className="text-base font-bold">My Reports & Escalation Status ({reports.length})</h2>
            </div>

            {reports.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                No dumping reports submitted yet. Use the form to report an illegal dumping site.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-[#22342B]">
                {reports.map((rep) => (
                  <div key={rep.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {rep.reference} · {rep.status}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          {getWasteCategoryInfo(rep.category).name} ({rep.district})
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                          {rep.locationDescription}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {rep.anonymous ? 'Anonymous submission' : 'Verified reporter'} ·{' '}
                          {rep.authorityReferred}
                        </p>
                      </div>
                      {rep.photoUrl ? (
                        <SignedImage
                          src={rep.photoUrl}
                          alt={`Evidence for ${rep.reference}`}
                          referrerPolicy="no-referrer"
                          className="h-14 w-16 shrink-0 rounded-lg object-cover border border-slate-200 dark:border-[#2A3F34]"
                        />
                      ) : (
                        <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-slate-400 dark:border-[#2A3F34] dark:bg-[#0F1A15]">
                          <Camera className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="font-mono-tabular text-slate-500">
                        {rep.lat.toFixed(4)}, {rep.lng.toFixed(4)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onFlagDuplicate(rep.id)}
                        className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <Flag className="h-3 w-3" />
                        <span>Flag Duplicate</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
