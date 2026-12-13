import { supabase } from '../supabaseClient.js';

export const STORAGE_BUCKET = 'app-files';

export type UploadFeatureName = 'avatars' | 'bookings' | 'dumping-reports';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getFileExtension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{1,8}$/.test(fromName)) {
    return fromName;
  }
  const fromType = file.type.split('/').pop()?.toLowerCase();
  if (fromType === 'jpeg') return 'jpg';
  if (fromType && /^[a-z0-9]{1,8}$/.test(fromType)) {
    return fromType;
  }
  return 'bin';
}

/**
 * Returns true if the value is a relative Supabase Storage object path
 * (e.g. "<user_id>/avatars/<item_id>/<uuid>.jpg") rather than a static asset,
 * external URL, data URL, or blob URL.
 */
export function isStoragePath(value: string | undefined | null): value is string {
  if (!value) return false;
  if (
    value.startsWith('/') ||
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('blob:') ||
    value.startsWith('data:')
  ) {
    return false;
  }
  return value.includes('/');
}

/**
 * Uploads a file to the private "app-files" bucket under:
 *   ${auth.uid()}/${featureName}/${itemId}/${uuid}.${extension}
 * Returns both the stored object path (for saving in the DB) and a signed URL for immediate display.
 */
export async function uploadUserFile(params: {
  file: File;
  featureName: UploadFeatureName;
  itemId: string;
}): Promise<{ path: string; signedUrl: string }> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  const userId = userData?.user?.id;
  if (userError || !userId) {
    throw new Error('You must be signed in to upload files.');
  }

  const ext = getFileExtension(params.file);
  const safeItemId = params.itemId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const path = `${userId}/${params.featureName}/${safeItemId}/${generateUuid()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, params.file, {
      contentType: params.file.type || undefined,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const signedUrl = await getSignedFileUrl(path);
  return { path, signedUrl };
}

/**
 * Resolves a stored object path into a temporary signed URL.
 * Non-storage values (bundled assets, https URLs, blob URLs) are returned as-is.
 */
export async function getSignedFileUrl(
  pathOrUrl: string,
  expiresInSeconds = 3600
): Promise<string> {
  if (!isStoragePath(pathOrUrl)) {
    return pathOrUrl;
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(pathOrUrl, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate signed URL.');
  }
  return data.signedUrl;
}

/**
 * Deletes a file from the private "app-files" bucket when given a Storage path.
 */
export async function deleteStorageFile(pathOrUrl: string): Promise<void> {
  if (!isStoragePath(pathOrUrl)) return;

  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([pathOrUrl]);
  if (error) {
    throw new Error(error.message);
  }
}

/**
 * Saves (or clears) the avatar Storage path in public.profiles.
 */
export async function saveAvatarPathToProfile(path: string | null): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData?.user?.id;
  if (!userId) return;

  const { error } = await supabase
    .from('profiles')
    .update({ avatar_url: path ?? '' })
    .eq('id', userId);

  if (error) {
    console.warn('Could not sync avatar_url to profiles table:', error.message);
  }
}

/**
 * Saves the photo_urls Storage path array in public.pickup_bookings.
 */
export async function saveBookingPhotosToDb(
  bookingId: string,
  photoPaths: string[]
): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData?.user?.id;
  if (!userId) return;

  const { error } = await supabase
    .from('pickup_bookings')
    .update({ photo_urls: photoPaths })
    .eq('id', bookingId)
    .eq('user_id', userId);

  if (error) {
    console.warn('Could not sync photo_urls to pickup_bookings table:', error.message);
  }
}

/**
 * Saves (or clears) the photo_url Storage path in public.dumping_reports.
 */
export async function saveDumpingPhotoToDb(
  reportId: string,
  photoPath: string | null
): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData?.user?.id;
  if (!userId) return;

  const { error } = await supabase
    .from('dumping_reports')
    .update({ photo_url: photoPath ?? '' })
    .eq('id', reportId)
    .eq('user_id', userId);

  if (error) {
    console.warn('Could not sync photo_url to dumping_reports table:', error.message);
  }
}
