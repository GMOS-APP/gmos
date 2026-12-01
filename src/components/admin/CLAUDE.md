# Admin console notes

Loaded when working under `src/components/admin/` (moved from the root CLAUDE.md).

## Admin signup insights & alerts
- **Risk/real-person assessment is pure client logic** in `src/lib/signupInsights.js` (tested): throwaway domains, Gmail alias duplicates, IP clusters, headless/script user agents, unconfirmed email, signup bursts, "never came back". It produces a status (`real`/`new`/`inactive`/`review`) for the Users page, plus the Overview signup trend. `normalizeAdminUser` keeps the page working against an older `admin-api`.
- **Signup country** is relayed once at profile creation: `AuthContext` → `api/geo.js` (Vercel's `x-vercel-ip-country` header) → `record_signup_country` RPC (own row, empty column, first day, `^[A-Z]{2}$`). It's self-reported, so treat it as an insight, not a control.
- **Alerts are in-app only**: `SignupAlertWatcher` (mounted in `App.jsx`, admins only) polls `recent-signups` every 2 min while the tab is visible and raises a tray notification, plus an opt-in desktop notification (bell toggle in the admin header). Markers live in localStorage (`gmos_signups_alerted_at`, `gmos_signups_reviewed_at`); the Users nav badge counts signups since the Users page was last opened.
