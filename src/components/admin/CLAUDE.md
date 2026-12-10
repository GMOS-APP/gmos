# Admin console notes

Loaded when working under `src/components/admin/` (moved from the root CLAUDE.md).

## Admin signup insights & alerts
- **Risk/real-person assessment is pure client logic** in `src/lib/signupInsights.js` (tested): throwaway domains, Gmail alias duplicates, IP clusters, headless/script user agents, unconfirmed email, signup bursts, "never came back". It produces a status (`real`/`new`/`inactive`/`review`) for the Users page, plus the Overview signup trend. `normalizeAdminUser` keeps the page working against an older `admin-api`.
- **Signup country** is relayed once at profile creation: `AuthContext` → `api/geo.js` (Vercel's `x-vercel-ip-country` header) → `record_signup_country` RPC (own row, empty column, first day, `^[A-Z]{2}$`). It's self-reported, so treat it as an insight, not a control.
- **Alerts are in-app only**: `SignupAlertWatcher` (mounted in `App.jsx`, admins only) polls `recent-signups` every 2 min while the tab is visible and raises a tray notification, plus an opt-in desktop notification (bell toggle in the admin header). Markers live in localStorage (`gmos_signups_alerted_at`, `gmos_signups_reviewed_at`); the Users nav badge counts signups since the Users page was last opened.

## Billing, health and audit (going live with payments)
- **Revenue** (`RevenueAdmin.jsx`), **Promo codes** (`PromosAdmin.jsx`), **Health** (`HealthAdmin.jsx`) and **Audit log** (`AuditAdmin.jsx`) read Stripe through `admin-api` with the server's `STRIPE_SECRET_KEY`; the page shows a LIVE / TEST badge from the key's prefix. `admin-api` returns compact rows; MRR, revenue totals, the chart series and the **plan-vs-Stripe reconciliation** are pure, tested client logic in `src/lib/billingMetrics.js`.
- Per-user billing and account tools live in `UserAdminPanel.jsx` (inside the Users detail dialog; `/admin/users?user=<id>` opens it): Stripe customer, card brand/last4, subscriptions, payments, invoices, **Refund** (the "move to Free" choice is saved on the Stripe refund as `gmos_keep_plan`, which `stripe-webhook`'s `charge.refunded` handler respects) and **Cancel now** (typed confirmation), cancel at period end / resume, **Match Stripe** (`billing-sync`, sets the profile from Stripe: an unrefunded one-time payment ⇒ lifetime, else the newest live subscription, else free), suspend sign-in (Supabase ban; billing is untouched), resend confirmation email, private notes and the account's admin history.
- **Admin delete-user cancels live Stripe subscriptions first** and aborts if Stripe fails, so a deleted account is never charged again.
- Plans given by hand (paid plan, no Stripe subscription) are labelled "given by hand". The app doesn't enforce `plan_expires_at`, so the reconciliation flags expired hand-granted plans with a "Set to Free" fix.
- `admin_audit_log` and `admin_user_notes` are service-role only (RLS on, no policies, no grants), so users can never read notes about themselves. The audit log has no foreign keys so it outlives deleted accounts.
- Small fixes use `ConfirmButton` (click twice) instead of `window.confirm`; money actions use a typed-confirmation dialog.

## Ask D20 (co-GM assistant)
- `D20Admin.jsx` (`/admin/d20`) edits the `app_settings` D20 columns through `d20-settings-save` (access `off`/`admins`/`everyone`, model id, Free/Plus monthly caps; audited as `d20.settings`) and shows this month's asks, people, errors/refusals and estimated cost from `d20-usage`.
- A Free cap of **0 makes D20 a GM/OS+ perk**: `d20-assist` refuses Free users with `plus_only`, and the client (`useD20Availability().locked`) swaps the window, Prep's Ideas button and the Account section for an upgrade prompt. Admins always get the Plus cap. Cost is estimated client-side from token counts with `D20_PRICES` in `src/lib/d20.js`; update that table when Anthropic prices change.
- The Anthropic key is the `ANTHROPIC_API_KEY` Supabase secret, set by the owner in the dashboard. Nothing in the console reads or shows it. Usage rows never contain prompts or replies.
