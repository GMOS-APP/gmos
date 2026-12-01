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

### Frontend Stack
- **React 18** + **React Router 6** (client-side routing)
- **Vite 6** + **@vitejs/plugin-react** (build)
- **TanStack React Query** (server state management)
- **React Hook Form** + **Zod** (form handling & validation)
- **Tailwind CSS** + **shadcn/ui** (Radix UI-based components in `src/components/ui/`)
- **Framer Motion**, **cmdk** (command palette), **react-leaflet**, **recharts**

### OS Shell / Chrome
GM-OS is styled as a desktop operating system. The key chrome pieces live in `src/components/layout/`:
- **Taskbar.jsx** — full-width top bar: Start button (`data-start-button`), active-mode badge (Prep/Session/Debrief, clickable → session), breadcrumbs, and the system tray (search, `TrayAudioPlayer`, `TrayNotifications`, `ThemeToggle`, clock).
- **CommandPalette.jsx** — ⌘K palette (cmdk) with Search / Create / Go-to groups and inline dice rolling.
- **NavMenu.jsx** + **Sidebar.jsx** — dock/float navigation. `src/Layout.jsx` owns `navMode` ('docked'|'floating', persisted to `localStorage` key `gmos_nav_mode`); the Start button and sidebar chevron toggle docked vs. a floating dropdown. `useMediaQuery('(min-width: 768px)')` resets nav state on breakpoint changes.
- **BootSequence.jsx** — startup animation, gated by `localStorage` key `gmos_booted`.
- **ToolDock.jsx**, **TrayNotifications.jsx** (+ `NotificationContext`), **TrayAudioPlayer.jsx** (+ `AudioPlayerContext`, plays a YouTube link), **ShortcutsHelp.jsx** (the `?` overlay), **QuickCapture.jsx** (floating + button), **LandingPage.jsx** (pre-auth marketing page).

### Keyboard Shortcuts
Implemented via `src/lib/useHotkeys.js` and gated by `src/lib/useHotkeysEnabled.js` (suppressed while typing in inputs):
- **⌘K / Ctrl+K** — Command Palette
- **⌥N / Alt+N** — quick-create menu
- **?** — shortcuts help overlay
- **Esc** — close the active palette/menu/overlay

### Theme — Teenage Engineering (IMPORTANT GOTCHA)
The TE look is implemented by **overriding Tailwind's color scales** in `tailwind.config.js`, not by adding new color names:
- `amber` is overridden to a TE signal-orange ramp (`amber-500` = `#ff4d1c`).
- `zinc` is overridden to a flat warm-gray ramp.
- `index.css` CSS vars are hue-shifted (accent 38→13, neutral 240→30); `--radius` is `0.375rem`.

**Gotcha:** class names no longer match their stock colors — `text-amber-500` renders signal-orange, `bg-zinc-800` renders warm-gray. Don't "fix" these to other color names expecting stock Tailwind values. Intentional categorical palettes (entity-type rainbow, D&D rarity, HP gradient, Google logo) are left untouched.

### Entity-Type Presentation — single source
`src/lib/entityColors.js` is the **single source of truth** for per-entity-type color, icon, and label. It exports `ENTITY_TYPE_META` (per type: `label`, `Icon` lucide component, `text`, `dot`, `bg`, `tag`, `badge`), a back-compat alias `ENTITY_TYPE_COLORS = ENTITY_TYPE_META`, and `getEntityColors(type)` (falls back to `npc`). Never re-define a local type→color map; derive from this. (Exception: `InitiativeTracker` keeps its own combat friend/foe row tints.)

### Supabase Backend
The app uses Supabase as its backend. The client is initialized in `src/api/supabaseClient.js`. Authentication is handled via Supabase Auth (Google OAuth **and** email/password) in `src/lib/AuthContext.jsx`. Requires `.env.local`:
```
VITE_SUPABASE_URL=<project_url>
VITE_SUPABASE_ANON_KEY=<anon_key>
```

Supabase project: `suofaewpbrzbixplwzvs` (us-east-1). Core tables: `campaigns`, `world_entities`, `sessions`, `relationships`, `quick_notes`, `campaign_maps`, `random_tables`, `user_profiles`, `entity_types`. RLS on all tables (owner-based: `created_by = auth.uid()`; child tables gated through campaign ownership; `user_profiles` has no UPDATE policy so users can't self-modify their plan).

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

### Component Organization
```
src/components/
├── ui/            # shadcn/ui base components (Radix-based)
├── entity/        # Per-entity-type components (NPC, Creature, Location, Faction, etc.)
├── session/       # Session wizard, prep, GM screen, combat/initiative, debrief
├── dashboard/     # Campaign dashboard widgets
├── prep/          # Session prep materials
├── layout/        # Taskbar, tray apps, command palette, sidebar/nav, landing, boot
├── relationships/ # Relationship graph/mapping
├── map/           # React Leaflet map components
├── encounter/     # Encounter builder
├── tables/        # Random table card + dialog
└── common/        # EntityMentionTextarea, EntityQuickViewModal
```

Entity types: NPCs, Player Characters, Creatures, Locations, Factions, Deities, Items, Shops, Events, Encounters, Lore, Threads.

### Serverless Functions
`functions/` contains TypeScript/Deno Edge Functions deployed to Supabase. **`scripts/functions.map.json` is the authoritative slug → file map used by the deploy pipeline** (live Supabase slugs; the app's camelCase names are mapped to them by `FUNCTION_MAP` in `src/api/entities.js`, so add both when creating a function). Live slugs, checked against production on 2026-11-26:
- `create-demo` (`supabase/functions/create-demo/index.ts`) — seeds a demo campaign for a user. `functions/createDemoForUser.ts` is not deployed (skipped in the map).
- `export-campaign` (`exportCampaign.ts`) — full campaign backup (all tables) using service role
- `import-campaign` (`importCampaign.ts`) — full campaign restore with ID remapping; new records owned by importing user; CORS + transactional rollback on partial failure (`verify_jwt=false`)
- `import-dndbeyond` (`importDndBeyondCharacter.ts`) — fetches public D&D Beyond character (numeric-ID validated) and maps to WorldEntity shape
- `player-view` (`playerView.ts`) — player-safe projection for the public share link; returns only whitelisted columns, player-visible entity types, and `players_know`/`players_suspect` visibility (`verify_jwt=false`)
- `export-account` (`exportAccount.ts`) — data-governance access/portability (GDPR/CCPA/LGPD): returns the caller's full identity, profile, and all content across every table. Manual JWT verify, then service role for that user's own rows only (`verify_jwt=false`).
- `delete-account` (`deleteAccount.ts`) — right to erasure: permanently deletes the caller's rows across all tables, profile, and Supabase Auth identity (best-effort Stripe cancel if `STRIPE_SECRET_KEY` set). Requires a valid JWT **and** `confirm:true` in the body (`verify_jwt=false`).
- `admin-api` (`adminApi.ts`) — backend for `/admin` (`src/pages/AdminConsole.jsx`); re-verifies `is_admin` server side on every action, then uses the service role. The `users` action merges `auth.users` with the `admin_user_insights(uuid[])` RPC (service-role only: signup IP/user agent from the auth audit log and sessions, sign-in count, active days, and content counts split total vs. own, excluding demo campaigns). `recent-signups` powers in-app new-signup alerts.
- `invoke-llm` (`invoke-llm.ts`) — **decommissioned.** Returns HTTP 410 and never reads `ANTHROPIC_API_KEY`. There are no AI features in the app; do not re-introduce LLM calls without revisiting the key-exposure/cost surface.

### Admin signup insights & alerts
- **Risk/real-person assessment is pure client logic** in `src/lib/signupInsights.js` (tested): throwaway domains, Gmail alias duplicates, IP clusters, headless/script user agents, unconfirmed email, signup bursts, "never came back". It produces a status (`real`/`new`/`inactive`/`review`) for the Users page, plus the Overview signup trend. `normalizeAdminUser` keeps the page working against an older `admin-api`.
- **Signup country** is relayed once at profile creation: `AuthContext` → `api/geo.js` (Vercel's `x-vercel-ip-country` header) → `record_signup_country` RPC (own row, empty column, first day, `^[A-Z]{2}$`). It's self-reported, so treat it as an insight, not a control.
- **Alerts are in-app only**: `SignupAlertWatcher` (mounted in `App.jsx`, admins only) polls `recent-signups` every 2 min while the tab is visible and raises a tray notification, plus an opt-in desktop notification (bell toggle in the admin header). Markers live in localStorage (`gmos_signups_alerted_at`, `gmos_signups_reviewed_at`); the Users nav badge counts signups since the Users page was last opened.

### Path Aliases
`@/*` maps to `src/*` (configured in `jsconfig.json` and `vite.config.js`).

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

**Vercel (production).** Team `gm-os`, project `gm-os`, linked to the GitHub repo via the Git integration — no workflow file, Vercel builds previews for PRs and production on push to `main` itself. Serves `gmos.app`, `gm-os.app`, and `gamemasteros.com`. Build config is `vercel.json`: `npm run build` → `dist`, rewrites `/sitemap.xml` → `/api/sitemap` and `/rss.xml` → `/api/rss` with an SPA fallback for everything else, plus the security headers and CSP (the CSP `connect-src` must be widened before calling any new external origin). Node 24.x. Base path is `/` here, so `VITE_BASE_PATH` is unset.

**GitHub Pages** was a legacy mirror and its workflow has been removed. `vite.config.js` still honors `VITE_BASE_PATH` (into `base` and the service worker's `navigateFallback`), so keep internal navigation on `useNavigate()` rather than `window.location.href`.

## Changelog (keep it current)
Whenever you ship an **end-user / customer-impacting** change, add a curated entry to the `changelog` table — it powers the in-app "What's new" dialog (`ChangelogDialog.jsx`). Treat this as part of shipping, not an afterthought.
- **Skip purely internal changes** (refactors, admin-only tooling, infra, tests) — they don't get an entry.
- **One release per ship-day**: `version` = ISO date `YYYY-MM-DD` (sorts the dialog); `date` = friendly label like `Jun 27, 2026`. If a row already exists for today, append to its `entries` instead of creating a second.
- `entries` is `[{type, text}]` where `type` is `new` | `improved` | `fixed`. Write **for users**: plain language, benefit-first, no jargon or internal names.
- **Author it as a file:** `changelog/<YYYY-MM-DD>-<slug>.json` containing `{ "entries": [{ "type": "new", "text": "..." }] }`. The release version is the date in the file name; all files for one day merge into one row. `deploy-supabase.yml` publishes it on merge, and `npm run check:repo` validates it. (Admin → Changelog at `/admin/changelog` still works for edits.) Keep it easy to read and digest.

## Agent Pipeline
Agent missions run from **Agents-GMOS** (`E:\Code\Agents-GMOS`, a fork of the HiROM mission control). Agents: `gmos-ui`, `gmos-data`, `gmos-platform`, `gmos-docs`, `gmos-qa` (read-only) in `.claude/agents/`. Each step runs owner → `gmos-docs` → `gmos-qa` → commit. The lead follows `.gmos/lead.md` and keeps the plan in `.gmos/missions/<id>.json`; the tracker is `.gmos/tasks.json`.
- The **bridge** (not the agents) creates the `agent/<mission>` branch, pushes it, opens the PR, watches CI, and runs a FIX iteration if CI fails. GitHub merges.
- `.claude/settings.json` lets agents run npm/node/git locally and **denies** `git push`, `gh`, `supabase`, `vercel`, `stripe`, `.env*` reads, and the Supabase/Vercel/Stripe/GitHub MCP tools — agents never touch production.
- Run commands from the repo root, one per Bash call; use `git -C <folder>` rather than `cd`.
