// A session's play date is a calendar day. `sessions.date` is stored as a
// timestamp (e.g. "2026-11-25T00:00:00+00:00"), and the date inputs save plain
// "YYYY-MM-DD" (midnight UTC). Everywhere it is shown, the day is the date part of
// that value: formatting it in local time would shift it a day early west of UTC.

/** "YYYY-MM-DD" for a stored play date, or '' when missing/invalid. */
export function playDateKey(value) {
  const key = value ? String(value).slice(0, 10) : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : '';
}

/**
 * Formats a stored play date for display, e.g. "Wed, Nov 25".
 * @param {string | null | undefined} value
 * @param {Intl.DateTimeFormatOptions} [opts]
 */
export function formatPlayDate(value, opts = { month: 'short', day: 'numeric' }) {
  const key = playDateKey(value);
  if (!key) return '';
  return new Date(`${key}T12:00:00Z`).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
}
