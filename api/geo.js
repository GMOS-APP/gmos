// Returns the caller's country as a 2-letter code, from the header Vercel adds
// to every request (x-vercel-ip-country). Used once at signup so the admin
// console can show where new accounts come from. No IP or other data is stored
// or echoed here; local dev (no Vercel edge) returns null.
export default function handler(req, res) {
  const raw = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
  const country = /^[A-Z]{2}$/.test(raw) ? raw : null;
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json({ country });
}
