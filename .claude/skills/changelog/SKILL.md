---
name: changelog
description: Write the user-facing changelog entry for a GM/OS change (changelog/<date>-<slug>.json powering the in-app "What's new" dialog). Use when shipping any end-user or customer-impacting change.
---

# GM/OS changelog entries

Whenever you ship an **end-user / customer-impacting** change, add a curated entry to the `changelog` table — it powers the in-app "What's new" dialog (`ChangelogDialog.jsx`). Treat this as part of shipping, not an afterthought.
- **Skip purely internal changes** (refactors, admin-only tooling, infra, tests) — they don't get an entry.
- **One release per ship-day**: `version` = ISO date `YYYY-MM-DD` (sorts the dialog); `date` = friendly label like `Jun 27, 2026`. If a row already exists for today, append to its `entries` instead of creating a second.
- `entries` is `[{type, text}]` where `type` is `new` | `improved` | `fixed`. Write **for users**: plain language, benefit-first, no jargon or internal names.
- **Author it as a file:** `changelog/<YYYY-MM-DD>-<slug>.json` containing `{ "entries": [{ "type": "new", "text": "..." }] }`. The release version is the date in the file name; all files for one day merge into one row. `deploy-supabase.yml` publishes it on merge, and `npm run check:repo` validates it. (Admin → Changelog at `/admin/changelog` still works for edits.) Keep it easy to read and digest.
