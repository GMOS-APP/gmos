// Image uploads to the 'uploads' storage bucket (see UploadFile in src/api/entities.js).
// The bucket enforces the same limits server side (migration
// 20261211100100_uploads_bucket_limits.sql); these checks just explain a refusal
// before the upload starts. Keep the two in step.

export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export const UPLOAD_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
/** For <input type="file" accept={UPLOAD_ACCEPT}>. */
export const UPLOAD_ACCEPT = UPLOAD_TYPES.join(',');

/** @type {Record<string, string>} */
const EXT_BY_TYPE = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

/**
 * Why a file can't be uploaded, in plain words, or null when it's fine.
 * @param {{ name?: string, type?: string, size?: number } | null | undefined} file
 * @returns {string | null}
 */
export function uploadProblem(file) {
  if (!file) return 'Pick an image to upload.';
  if (!UPLOAD_TYPES.includes(String(file.type || ''))) return 'Images only: PNG, JPEG, WebP or GIF.';
  if ((file.size || 0) > UPLOAD_MAX_BYTES) return 'That image is over 10 MB. Try a smaller one.';
  return null;
}

/**
 * Storage path for a new upload: "<user id>/<time>-<random>.<ext>". Each user
 * writes only inside their own folder (storage policies).
 * @param {string} userId
 * @param {{ name?: string, type?: string } | null | undefined} file
 * @param {number} [now]
 * @param {string} [rand]
 * @returns {string}
 */
export function uploadPath(userId, file, now = Date.now(), rand = Math.random().toString(36).slice(2, 10)) {
  const name = String(file?.name || '');
  const fromName = name.includes('.') ? (name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) : '';
  const ext = EXT_BY_TYPE[String(file?.type || '')] || fromName || 'bin';
  return `${userId}/${now}-${rand}.${ext}`;
}
