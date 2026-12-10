# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GM-OS is a Dungeon Master management tool for tabletop RPG campaigns, built as a React SPA backed by Supabase. All application code lives at the repository root (`src/`, `api/`, `functions/`, `scripts/`, `supabase/`).

## Commands

All commands run from the repository root:

```bash
npm run dev          # Start Vite dev server
npm run build        # Production build
npm run preview      # Preview production build
npm run lint         # ESLint (quiet mode)
npm run lint:fix     # Auto-fix ESLint issues
npm run typecheck    # Raw JSDoc/TS type check via jsconfig.json (has a known backlog of errors)
npm run typecheck:ratchet  # What CI runs: fails only if the error count exceeds .typecheck-baseline
npm run typecheck:baseline # Lower the baseline after fixing errors (never raise it)
npm test             # Vitest (src/**/*.test.js, scripts/*.test.mjs)
npm run test:e2e     # Playwright smoke tests (e2e/) against the build; run `npm run build` first
npm run check:repo   # Migration names + changelog/ file validation
npm run verify       # Everything CI's `verify` job runs: lint → typecheck ratchet → test → check:repo → build
npm run seed:demo    # Seed a demo campaign (reads .env.local)
```

Edge functions are checked in CI with `node scripts/typecheck-ratchet.mjs --target functions` (`deno check`, baseline in `.deno-check-baseline`; needs `deno` locally).

## Architecture

### OS Shell / Chrome
GM-OS is styled as a desktop operating system. The key chrome pieces live in `src/components/layout/`:
- **Taskbar.jsx** — full-width top bar: Start button (`data-start-button`), active-mode badge (Prep/Session/Debrief, clickable → session), breadcrumbs, and the system tray (search, `TrayAudioPlayer`, `TrayNotifications`, `ThemeToggle`, clock).
- **CommandPalette.jsx** — ⌘K palette (cmdk) with Search / Create / Go-to groups and inline dice rolling.
- **NavMenu.jsx** + **Sidebar.jsx** — dock/float navigation. `src/Layout.jsx` owns `navMode` ('docked'|'floating', persisted to `localStorage` key `gmos_nav_mode`); the Start button and sidebar chevron toggle docked vs. a floating dropdown. `useMediaQuery('(min-width: 768px)')` resets nav state on breakpoint changes.
- **AccountMenu.jsx** — the single account control in every page header (Taskbar, AccountTopBar, CampaignList, MarketingShell, LegalShell, Help, PublicPlayerView): "Sign in" (→ `/login?next=…`, see `src/lib/postLogin.js`) or an avatar menu with plan, upgrade/membership, Account settings, Admin and Sign out. Don't add other sign-out or account links. `PlusPill` is the free-user "GM/OS+" button.
- **UpgradeProvider** (`src/components/billing/`) — app-wide `useUpgrade().openUpgrade(source, tier?)` (quick plan picker → embedded `CheckoutModal`) and `usePlusOffer()` (free-trial days from `create-checkout`'s `{action:'offer'}`; 14 on Monthly/Yearly, one trial per Stripe customer; Lifetime has a 14-day money-back guarantee refunded from the admin console). Only Free accounts can check out: `create-checkout` answers any paid plan with a 409 pointing to Manage subscription. `stripe-webhook` grants Lifetime only once the payment has cleared, never changes Lifetime from subscription events, moves Lifetime to Free after a full refund or a dispute of that payment, and returns 500 (so Stripe retries) whenever a database write fails; its header lists the events the Stripe endpoint must send.
- **D20, the mascot** (`src/components/mascot/`) — the single source for the art: `<D20 pose face height />` (full body) and `<D20Head face size />` (head; ≤20px renders the pixel mark). `<Die value rolling size />` (`Die.jsx`) is the single source for the d20 die drawing: the 404's die, and with `rolling` the tumbling, blank die shown while Ask D20 is thinking (still under reduced motion). Faces map to states: happy, thinking, loading, error, wink, prompt, sleep, wow. Used by `EmptyState` (copy in `src/lib/emptyStates.js`), `PageLoader`, the 404 (`src/lib/PageNotFound.jsx`), `BootSequence`, `ThemeToggle`, `Tour`, the natural-20 `CritBurst` (`isNat20` in `src/lib/dice.js`) and the **Ask D20** assistant (`src/pages/AskD20.jsx` window, ⌘K "Ask D20", tray button, Prep's "Ideas from D20" in `src/components/d20/`; see `d20-assist` below). Rules: never inline the SVG elsewhere; never put D20 art in the Run tab, GM screen or initiative tracker (the brief, click-through nat-20 burst is the one exception); the assistant is on demand only (opened by the GM, usable mid-session) and never pops up by itself; D20 suggests, the GM's click saves; copy says "D20" (never "R2-D20") and avoids pronouns; the app icon stays the orange slash.
- **BootSequence.jsx** — startup animation, gated by `localStorage` key `gmos_booted`.
- **ToolDock.jsx**, **TrayNotifications.jsx** (+ `NotificationContext`), **TrayAudioPlayer.jsx** (+ `AudioPlayerContext`, plays a YouTube link), **ShortcutsHelp.jsx** (the `?` overlay), **QuickCapture.jsx** (floating + button), **LandingPage.jsx** (pre-auth marketing page).

### Theme — Teenage Engineering (IMPORTANT GOTCHA)
The TE look is implemented by **overriding Tailwind's color scales** in `tailwind.config.js`, not by adding new color names:
- `amber` is overridden to a TE signal-orange ramp (`amber-500` = `#ff4d1c`).
- `zinc` is overridden to a flat warm-gray ramp.
- `index.css` CSS vars are hue-shifted (accent 38→13, neutral 240→30); `--radius` is `0.375rem`.

**Gotcha:** class names no longer match their stock colors — `text-amber-500` renders signal-orange, `bg-zinc-800` renders warm-gray. Don't "fix" these to other color names expecting stock Tailwind values. Intentional categorical palettes (entity-type rainbow, D&D rarity, HP gradient, Google logo) are left untouched.

### Brand — Trisden (single source)
GM/OS is the first app of **Trisden**, the owner's brand for all their apps. The brand guide lives outside this repo, in the Trisden brand folder `E:\Code\Trisden\brand\` (master copy, shared by every Trisden app): `trisden-brand-guide.html`, logo files in `assets/` (outlined ./Trisden wordmark, ./ icon, favicon) and the Archivo font with its license in `fonts/`. Follow it for anything visual or written; don't copy it back into this repo. Decided: every app is signed "by Trisden" (footer, About page, store listing; mono, muted), never in the app header; one signal orange (`#FF4D1C`) for every app; US English everywhere (color, center, gray, license, canceled); the Trisden wordmark is **./Trisden** (logo only, use the outlined SVGs; in sentences it's plain "Trisden"). Copyright and legal text name the operating company (Hook & Quill LLC), not Trisden.

### Conversion, billing copy and analytics
- Renewal wording next to every buy button comes from `renewalNote(tierId, trialDays)` in `src/lib/plans.js` (picker, `CheckoutModal`, `PricingTiers`); never hard-code "$3.99/month" in copy.
- Events go through `track()` in `src/lib/analytics.js`, props never personal: `signed_up`/`demo_created` (AuthContext), `campaign_created`, `session_run` (`phase` started|completed), `player_view_shared`, `checkout_started` (`tier`, `source`), `trial_started`/`purchase` (embedded checkout, or the hosted-return in AccountSettings), `plan_canceled`, `first_session_nudge_*`, `player_view_referral_clicked`.
- New accounts: `src/lib/demoSetup.js` holds the "Setting up your demo campaign…" flag (20 s timeout) and the one-shot "start the tour on the next page" request used by CampaignList's "Open the demo" button; `Layout` consumes it. `FirstSessionNudge` (debrief tab only, once per user via localStorage, never during a session) opens `openUpgrade('first-session')`.
- Small text must clear WCAG AA: on light use `text-zinc-600`/`text-amber-700` (not zinc-400/500, amber-600), on dark `text-zinc-400`. The YouTube player uses `youtube-nocookie.com`.

### Entity-Type Presentation — single source
`src/lib/entityColors.js` is the **single source of truth** for per-entity-type color, icon, and label. It exports `ENTITY_TYPE_META` (per type: `label`, `Icon` lucide component, `text`, `dot`, `bg`, `tag`, `badge`), a back-compat alias `ENTITY_TYPE_COLORS = ENTITY_TYPE_META`, and `getEntityColors(type)` (falls back to `npc`). Never re-define a local type→color map; derive from this. (Exception: `InitiativeTracker` keeps its own combat friend/foe row tints.)

### Attribution — Sly Flourish (single source)
The Lazy GM prep method and the Village of Whitesparrow demo come from the **Lazy GM's Resource Document** by Michael E. Shea of SlyFlourish.com (CC BY 4.0; Whitesparrow is adapted from Sly Flourish's *Fantastic Adventures*). `src/components/legal/LazyGMAttribution.jsx` holds the author's exact attribution statement (`<LazyGMNotice />`), the demo credit (`<DemoCampaignCredit />`, shown on `is_demo` dashboards and both Player Views; `player-view` returns `campaign.is_demo` for this) and the links (`LAZY_GM`). Use those wherever the material is credited (About, Terms, marketing footer, prep wizard); never reword the statement or drop the credit when touching those pages. The same goes for the other sources: `src/components/legal/SrdNotice.jsx` has Wizards' exact SRD 5.1 statement (`<SrdNotice />`; Wizards asks for **no other** credit to them, so no "© Wizards" lines) and the trademark/non-affiliation line; `src/components/legal/MapCredit.jsx` shows "Cartography by Dyson Logos" on any Dyson map (Campaign Map, Battle Map, player battle map). The Open5e import is limited to `document__slug=wotc-srd`: other Open5e documents need OGL 1.0a / ORC / A5E notices GM/OS doesn't carry, so don't widen it without adding those.

### Supabase Backend
The app uses Supabase as its backend. The client is initialized in `src/api/supabaseClient.js`. Authentication is handled via Supabase Auth in `src/lib/AuthContext.jsx`: OAuth only, Google and Discord (email/password sign-up was removed). `AuthPanel.jsx` enables a provider's button only when Supabase's public `/auth/v1/settings` reports it on (`useAuthProviders()` in `src/lib/authProviders.js`; Google is assumed on); Discord shows as a disabled "Coming soon" button if the check says it's off or fails. A provider is switched on in the Supabase dashboard, not in code; both are on as of 2026-12-10. Requires `.env.local`:
```
VITE_SUPABASE_URL=<project_url>
VITE_SUPABASE_ANON_KEY=<anon_key>
```

Supabase project: `suofaewpbrzbixplwzvs` (us-east-1). Core tables: `campaigns`, `world_entities`, `sessions`, `relationships`, `quick_notes`, `campaign_maps`, `random_tables`, `user_profiles`, `entity_types`. RLS on all tables (owner-based: `created_by = auth.uid()`; child tables gated through campaign ownership; `user_profiles` has no UPDATE policy so users can't self-modify their plan). **Over the Free limit = read-only:** when a Free account has more non-demo campaigns than `FREE_CAMPAIGN_LIMIT`, all of them are read-only (view, export, delete; the demo stays editable). The database enforces it with `public.campaign_locked(cid)` and RESTRICTIVE `read_only_over_limit_*` insert/update policies on `campaigns` and every campaign-content table (delete is never restricted); `party-inventory`, `battle-map` and `player-view` check it for players. The app mirrors it with `readOnlyState()` in `src/lib/plans.js`, `useReadOnlyCampaigns()` (Layout) and the `guardWrite()` check in `src/api/entities.js` (`src/lib/readOnly.js`), plus `ReadOnlyBanner`. A new campaign-content table needs the same two policies.

### System-agnostic entity types (custom types)
GM/OS is **not hardcoded to D&D**. Entity types are a frontend registry, not a fixed enum — the DB is already flexible (`world_entities.entity_type` is free text, `extra_data` is jsonb).
- **`src/lib/systems.js`** — per-system config (`dnd5e` full mechanics; `custom` fully system-agnostic — flags off). `getSystem(campaign)` resolves by `campaign.system`; `CampaignContext` feeds `useCampaign().system`, so every `system.hasX` gate flips automatically. Each system has `defaultEntityTypes` used to seed a new campaign's enabled set.
- **`entity_types` table** (account-level, owner-RLS) — user-defined types: `key`, `label`, `label_singular`, `icon` (lucide name), `color` (preset key), `group_label`, `player_visible`, `fields` (jsonb schema: `{key,label,kind,options?,placement:'spec'|'section',gmOnly?}`).
- **`campaigns.enabled_entity_types`** (jsonb) — which type keys are active for a campaign (built-in + custom). `NULL` ⇒ all built-ins.
- **`src/lib/entityTypes.js`** — the registry: `BUILTIN_TYPES` (from `ENTITY_TYPE_META`), `COLOR_PRESETS` (literal Tailwind class strings — never build dynamically or they get purged), `ICON_OPTIONS`, and `useEntityTypes(campaign)` / `useCampaignEntityTypes(id)` hooks that merge built-ins + account custom types filtered to the campaign's enabled set. It also publishes custom meta into `entityColors.js`'s `CUSTOM_TYPE_REGISTRY` so the many synchronous `getEntityColors()` call sites resolve custom types.
- Custom types are schema-driven: `SchemaFields.jsx` (editor) and `EntityTypeView.jsx` (read view) build from `fields`; built-ins keep their bespoke `*Fields.jsx` + stat blocks. Every type enumeration (EntityBrowser, Sidebar, dashboard, command palette, etc.) reads from the hook. Managed at the account level in `src/pages/EntityTypes.jsx`; the public player view gets custom defs from the `player-view` edge function (it can't read `entity_types` under RLS).

### Routing
Pages are registered in `src/pages.config.js` (despite the "auto-generated" header, there is no generator — add new pages here by hand, like `About`/`AccountSettings`). Page components: CampaignList, CampaignDashboard, CampaignMap, CampaignNotes, CampaignSettings, EntityBrowser, EntityDetail, RelationshipMap, SessionBrowser, SessionPage, RandomTableBrowser, CampaignTimeline, PlayerView, About, AccountSettings. Account-level, non-campaign pages (e.g. `AccountSettings`) are not in `CAMPAIGN_PAGES`, so they render full-bleed. Public routes wired directly in `src/App.jsx` outside the authenticated app (no account needed): `/player-view/public` (`PublicPlayerView.jsx`), `/PrivacyPolicy` and `/Terms` (legal pages via `LegalShell`).

**Important:** `CAMPAIGN_PAGES` array in `src/Layout.jsx` controls which pages get the sidebar layout. Any new campaign-scoped page must be added to this array or it will load without a sidebar.

### Serverless Functions
`functions/` contains TypeScript/Deno Edge Functions deployed to Supabase. **`scripts/functions.map.json` is the authoritative slug → file map used by the deploy pipeline** (live Supabase slugs; the app's camelCase names are mapped to them by `FUNCTION_MAP` in `src/api/entities.js`, so add both when creating a function). Live slugs, checked against production on 2026-11-26:
- `create-demo` (`supabase/functions/create-demo/index.ts`) — seeds a demo campaign for a user. `functions/createDemoForUser.ts` is not deployed (skipped in the map).
- `export-campaign` (`exportCampaign.ts`) — full campaign backup (all tables) using service role
- `import-campaign` (`importCampaign.ts`) — full campaign restore with ID remapping; new records owned by importing user; CORS + transactional rollback on partial failure (`verify_jwt=false`)
- `import-dndbeyond` (`importDndBeyondCharacter.ts`) — fetches public D&D Beyond character (numeric-ID validated) and maps to WorldEntity shape
- `player-view` (`playerView.ts`) — player-safe projection for the public share link; returns only whitelisted columns, player-visible entity types, and `players_know`/`players_suspect` visibility (`verify_jwt=false`)
- `export-account` (`exportAccount.ts`) — data-governance access/portability (GDPR/CCPA/LGPD): returns the caller's full identity, profile, and all content across every table. Manual JWT verify, then service role for that user's own rows only (`verify_jwt=false`).
- `delete-account` (`deleteAccount.ts`) — right to erasure: permanently deletes the caller's rows across all tables, profile, and Supabase Auth identity (best-effort Stripe cancel if `STRIPE_SECRET_KEY` set). Requires a valid JWT **and** `confirm:true` in the body (`verify_jwt=false`).
- `admin-api` (`adminApi.ts`) — backend for `/admin` (`src/pages/AdminConsole.jsx`); re-verifies `is_admin` server side on every action, then uses the service role. The `users` action merges `auth.users` with the `admin_user_insights(uuid[])` RPC (service-role only: signup IP/user agent from the auth audit log and sessions, sign-in count, active days, and content counts split total vs. own, where own excludes the seeded demo content but counts what the user adds to the demo later). `recent-signups` powers in-app new-signup alerts. It also backs the Revenue, Promo codes, Health and Audit log pages: Stripe reads (`billing-overview`, `billing-customer`, `health`, `promo-list`) and owner actions (refund, cancel/resume, match-plan-to-Stripe, promo codes, suspend sign-in, private notes). Money actions need `confirm: true` and are checked against the target user's Stripe customer; every change is written to `admin_audit_log` (see `src/components/admin/CLAUDE.md`).
- `d20-assist` (`d20Assist.ts`) — **Ask D20**, the co-GM assistant (Claude, model from `app_settings.d20_model`, default `claude-haiku-5-5`). The only place the app calls an LLM, and the only reader of the `ANTHROPIC_API_KEY` secret (set by the owner in the Supabase dashboard). Verifies the JWT, then gates on `app_settings.d20_access` (`off`/`admins`/`everyone`), the user's opt-in (`user_metadata.d20_consent_at`), a monthly cap (`d20_free_monthly`/`d20_plus_monthly`; admins get the Plus cap; a Free cap of 0 makes D20 a GM/OS+ perk, refused with `plus_only` and shown to Free users as an upgrade prompt) and a 6-per-minute burst limit, all counted from `d20_usage` (one row per ask: token counts only, never prompt or reply text; service-role only). Campaign data is read with the **caller's** JWT so RLS bounds what D20 sees; lookup tools are read-only and pinned to the campaign. `propose_entities`/`propose_cards`/`propose_debrief` are never run server-side: they stream to the browser as cards and only the GM's click writes anything. `propose_entities` is limited to the campaign's enabled entity types (built-in, system pack and custom; the client sends them with their fillable fields via `d20EntityTypes()` in `src/lib/d20.js`, and `entityRowFromProposal()` keeps only known field values), and the digest carries per-system notes (`SYSTEM_GUIDE`: 5e CR, PF2e levels, CoC, Blades, VtM, Daggerheart, system-neutral for custom). Streams SSE (`status`/`text`/`proposal`/`error`/`done`), so the client uses `askD20()` in `src/lib/useD20.js` (raw `fetch`), not `functions.invoke`. Mode `debrief` (needs `session_id`) reads that session's prep, notes and quick notes and returns `propose_debrief` (recap, key events, primer, and changes to existing entities validated against their current status/visibility) plus `propose_entities` for new ones; the UI is `src/components/d20/D20Debrief.jsx` on the session's Debrief tab, where Apply writes status/key_facts/visibility, logs a "World change:" line to the session's `key_events`, and Undo restores the previous values. The chat lives in `src/lib/useD20Chat.js` (per user and campaign, in the tab's `sessionStorage` only), so closing the window keeps it and an ask in flight still finishes; "New chat" clears it. Settings and usage/cost live on the admin console's Ask D20 page (`d20-settings-save`/`d20-usage` actions). Any new AI feature goes through this function and its gates.
- `invoke-llm` (`invoke-llm.ts`) — **decommissioned.** Returns HTTP 410 and never reads `ANTHROPIC_API_KEY`. Not deployed; don't revive it.

### ESLint Rules
ESLint flat config (`eslint.config.js`), scoped to `src/components`, `src/pages`, `src/Layout.jsx` (ignores `src/lib`, `src/components/ui`):
- **`no-undef`** is an **error** (re-enabled after a crash from an unimported icon; the flat config's explicit `rules` block had silently dropped it).
- Unused imports are **errors**; unused variables are **warnings** (`_`-prefixed vars exempt).
- React hooks rules enforced.
- No prop-types required (JSDoc type checking via `jsconfig.json` with `checkJs: true`).

## Deployment (fully automated — see `docs/agents.md`)
Nothing is deployed by hand. Every change reaches `main` through a PR that passes the required checks (`verify`, `functions`, `risk-gate`), and merging deploys it:
- **CI** (`.github/workflows/ci.yml`): `npm run verify` plus the Playwright smoke tests, the edge-function `deno check` ratchet, and a `db` job that applies new migrations on top of a production schema snapshot (`supabase/schema/prod-schema.sql`, refreshed by `schema-snapshot.yml`).
- **Risk gate** (`.github/workflows/automerge.yml`, rules in `scripts/risk-check.mjs`): risky PRs (migrations, billing/auth/account functions, `vercel.json`, CI, dependencies, pipeline scripts, a raised typecheck baseline) fail `risk-gate` until the owner adds the `owner-approved` label; new commits clear it. Safe `agent/*` PRs auto-merge once green.
- **Supabase** (`.github/workflows/deploy-supabase.yml`, on merge): applies new `supabase/migrations/*` (the `-- baseline:` stubs there mark the 54 versions applied before the pipeline and are never run) (fail-closed dry-run check via `scripts/check-migrations.mjs`), redeploys changed edge functions via `scripts/deploy-functions.mjs` (keeps each function's live `verify_jwt`; refuses unknown slugs), and publishes `changelog/` entries.
- **Smoke test** (`.github/workflows/smoke.yml`): after each Vercel production deploy, checks `gmos.app`, `/sitemap.xml`, `/rss.xml`; opens a `prod-incident` issue on failure.

**Migrations.** New files only, named `supabase/migrations/YYYYMMDDHHMMSS_snake_case.sql`, additive and backward compatible (the app and DB deploy independently). The older files in `supabase/migrations-history/` document changes applied by hand and are **never** run — some intentionally differ from prod.

**Vercel (production).** Team `gm-os`, project `gm-os`, linked to the GitHub repo via the Git integration — no workflow file, Vercel builds previews for PRs and production on push to `main` itself. Serves `gmos.app`, `gm-os.app`, and `gamemasteros.com`. Build config is `vercel.json`: `npm run build` → `dist`, rewrites `/sitemap.xml` → `/api/sitemap` and `/rss.xml` → `/api/rss`, `/blog/:slug` → `/_post.html` and an SPA fallback for everything else → `/_app.html` (see **SEO & prerender**), plus the security headers and CSP (the CSP `connect-src` must be widened before calling any new external origin; fonts are self-hosted in `public/fonts/`, so `style-src`/`font-src` allow no third party). Node 24.x. Base path is `/` here, so `VITE_BASE_PATH` is unset.

**Error reporting.** `src/lib/errorReporting.js` is a dependency-free Sentry reporter (envelope POST), called from `reportError` (error boundary, `window` `error` and `unhandledrejection`). It is a no-op unless `VITE_SENTRY_DSN` is set as a Vercel build-time env var; it sends only exception type/message/stack, release, environment and the URL path (no query, no user data), deduped and capped at 10 events per page load. The CSP `connect-src` allows `*.ingest.sentry.io`, `*.ingest.us.sentry.io` and `*.ingest.de.sentry.io`. Edge functions log failures with `console.error('<function> failed: …')` (Supabase function logs).

**Service worker (PWA).** `vite-plugin-pwa` in `prompt` mode: pages (`index.html`) are fetched network-first so a fresh visit always gets the latest build; hashed assets are precached so open tabs survive a deploy. `src/components/layout/UpdatePrompt.jsx` registers the worker and shows "GM/OS has been updated — Reload" instead of force-reloading (that could lose unsaved notes mid-session). Don't switch back to `autoUpdate`/`skipWaiting` or precache `index.html`.

**GitHub Pages** was a legacy mirror and its workflow has been removed. `vite.config.js` still honors `VITE_BASE_PATH` (into `base` and the service worker's `navigateFallback`), so keep internal navigation on `useNavigate()` rather than `window.location.href`.

## SEO & prerender
Public pages (homepage, `/features/*`, `/compare/*`, `/pricing`, `/blog/*`, About, Help, Terms, PrivacyPolicy) are prerendered after `vite build` by `scripts/prerender-blog.mjs` and `scripts/prerender-marketing.mjs` (helpers in `scripts/prerender-shared.mjs`): each route gets its own `dist/<route>/index.html` with title, description, canonical, Open Graph/Twitter tags (with image alt), JSON-LD and the page's visible text inside `#root` (React's `createRoot` replaces it on load). The text is built from the same data the React pages use: `src/lib/seoPages.js` (feature, comparison, hub, pricing and static-page copy; add a page there and it is prerendered, listed in `api/sitemap.js` via `FEATURE_PAGES`/`COMPARISONS`, and shown on the hub), `src/lib/plans.js` (prices) and the `blog_posts` table. Per-page share images are 1200x630 JPEGs in `public/og/`, made by `node scripts/make-og-images.mjs` from `OG_TARGETS` (rerun and commit when a headline or page changes; `scripts/seo.test.mjs` fails if a referenced image is missing). `useSeo()` (`src/lib/useSeo.js`) sets the same tags at runtime and manages `robots`; keep the two in step.
- **Catch-all.** `vercel.json` sends every URL without its own file to `dist/_app.html`, a copy of the shell with no canonical, description or product schema and `<meta name="robots" content="noindex">`; `/blog/:slug` (a post published after the last deploy) goes to `dist/_post.html` (same, without noindex). `/` is the prerendered `dist/index.html`. Both shells are written by `prerender-marketing.mjs`, which fails the build if it cannot write them.
- **Not-found.** Unknown paths still return HTTP 200 (a Vercel rewrite cannot set a status, and a real 404 would need the allow-list of every app route, case-insensitive as React Router is, kept in sync in `vercel.json`: a missed route would break real users, so it was not done). Instead `PageNotFound` and the 404 states of `FeaturePage`, `ComparisonPage` and `BlogPost` set `noindex`, and a signed-out visitor on an unknown path gets `PageNotFound` rather than the landing page.
- **Brand fonts** are self-hosted (`src/index.css` `@font-face`, `public/fonts/`, SIL OFL licences alongside); never add a Google Fonts link.

## Changelog (keep it current)
Whenever you ship an **end-user / customer-impacting** change, add a curated entry as a file in `changelog/` (skip purely internal changes). It powers the in-app "What's new" dialog. The format and rules are in the `changelog` skill (`.claude/skills/changelog/SKILL.md`).

## Agent Pipeline
Agent missions run from **Agents-GMOS** (`E:\Code\Agents-GMOS`, a fork of the HiROM mission control). Agents: `gmos-ui`, `gmos-data`, `gmos-platform`, `gmos-docs`, `gmos-qa` (read-only) in `.claude/agents/`. Each step runs owner → `gmos-docs` → `gmos-qa` → commit. The lead follows `.gmos/lead.md` and keeps the plan in `.gmos/missions/<id>.json`; the tracker is `.gmos/tasks.json`.
- The **bridge** (not the agents) creates the `agent/<mission>` branch, pushes it, opens the PR, watches CI, and runs a FIX iteration if CI fails. GitHub merges.
- `.claude/settings.json` lets agents run npm/node/git locally and **denies** `git push`, `gh`, `supabase`, `vercel`, `stripe`, `.env*` reads, and the Supabase/Vercel/Stripe/GitHub MCP tools — agents never touch production.
- Run commands from the repo root, one per Bash call; use `git -C <folder>` rather than `cd`.
