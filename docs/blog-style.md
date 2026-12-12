# Field Notes: how we write the GM/OS blog

The blog lives at gmos.app/blog. Posts are Markdown files in `content/blog/<slug>.md`; they reach the
database through a migration (see "Publishing" at the end). `npm test` lints every post against the
rules marked **(lint)** below.

## Who we write for

Game masters who are prepping next week's session, starting a campaign, or stuck on a specific
problem at the table. Most run D&D 5e (2014 or 2024 rules); some run Pathfinder 2e, Call of Cthulhu,
Blades in the Dark, Vampire or Daggerheart. They came from a search, a Reddit link or a friend. They
want an answer they can use tonight, not an essay and not an ad.

## Voice

- Plain, specific and a little dry. Write like a GM explaining something to another GM after the
  game, not like a brand. Second person ("your table", "your players").
- Answer first. The first paragraph says what the post will give the reader, or answers the
  question outright. No scene-setting intro, no opening on a fantasy vignette.
- Show, don't assert. A worked example beats three adjectives. "Say the party ignores the missing
  miller and goes after the bandits instead…" is the house style for examples.
- No invented anecdotes. Never write "at my table" or "in my campaign" as if it happened; we don't
  make up experiences in the author's name. Use clearly framed examples, or the real demo campaign
  (The Village of Whitesparrow, adapted from Sly Flourish's *Fantastic Adventures*) when a concrete
  campaign helps. The owner may add real stories before a post goes live.
- Admit trade-offs and disagreements. GMs argue about sandbox vs. railroad, safety tools, XP vs.
  milestones. Lay out the options fairly and say who each suits; don't moralize.
- US English (color, organize, gray). Sentence-case headings.
- Humor is fine if it's dry and short. No exclamation-mark enthusiasm.

## Don't (lint where marked)

- **(lint)** These phrases: delve, tapestry, "in the realm of", embark, "elevate your", unleash,
  "dive into", "deep dive", game-changer, "seasoned DM/GM", "whether you're a…", "in conclusion",
  "it's important to note", "let's face it", "look no further", "buckle up", "without further ado",
  "in today's…", "navigate the…", "testament to", "treasure trove", "level up your".
- **(lint)** Emoji in the body. **(lint)** More than one em dash per ~200 words; use a period,
  comma, colon or parentheses instead.
- **(lint)** Prices. No dollar amounts anywhere while GM/OS is in beta; link to `/pricing`.
- **(lint)** `[YOUR STORY…]` placeholders left in.
- Stacked adjectives ("a rich, immersive, unforgettable…"), rule-of-three padding, every heading
  phrased as a question, a summary paragraph that repeats the post, "Happy gaming!" sign-offs.
- Listicle filler: if a list item is one generic sentence ("Communicate with your players"), cut it
  or make it specific (what to say, when, and what to do with the answer).

## Shape

- **Length.** Pillar guides (big search topics like session zero, prep, notes): 1,400 to 2,200
  words. Focused posts: 800 to 1,200. Short answer-first FAQs ("How long is a D&D session?"): 500
  to 800.
- **Title** carries the search phrase people type ("Session zero checklist: …", "How to speed up
  combat in D&D"). **Excerpt** (max 160 characters, **lint**) is the meta description: say what the
  reader gets.
- **Something to use.** Every post gives the reader a checklist, a fill-in template (in a code
  block or a list they can copy), a comparison table, or a fully worked example.
- **Headings** every 150 to 300 words, so a skimming GM finds their part.
- **System notes.** When rules differ, add a short note: 5e 2014 vs. 2024, and Pathfinder 2e where
  it matters. Keep the core advice system-neutral where possible.
- **Credit ideas by name with a link** (readers notice when you don't):
  - The Lazy GM method, strong starts, secrets and clues: Michael E. Shea, Sly Flourish
    (slyflourish.com). Posts that mention them get the full CC BY credit appended automatically;
    still name him in the text.
  - The three clue rule, "don't prep plots", node-based design: Justin Alexander, The Alexandrian
    (thealexandrian.net).
  - Lines and veils: Ron Edwards (Sex and Sorcery). X-Card: John Stavropoulos.
  - Rules: the Dungeon Master's Guide / Player's Handbook / Pathfinder GM Core; don't copy rules
    text, summarize and cite.
  - Paraphrase and link; never paste more than a short phrase from another site.
- **(lint)** At least one internal link, and every internal link must resolve. Aim for 2 or 3 links
  to related posts plus at most one feature page (`/features/<slug>`), comparison (`/compare/<slug>`)
  or `/pricing`. Manual sections: `/Help#<section>`.

## Mentioning GM/OS

The reader came for the advice. GM/OS earns a mention only where it really does the job.

- One short "Doing this in GM/OS" section near the end, or two or three inline mentions. Never both,
  never more. Roughly one post in four has no product mention at all (table manners, player
  problems, burnout).
- Describe what the app does in its own words (names below), and its limits honestly. If another
  tool does something better (a full VTT for complex maps), say so.
- Ask D20 is optional help: it suggests, the GM picks, nothing is saved until the GM clicks. Many
  GMs are hostile to AI-written content, so never present it as writing the campaign, and never
  suggest the post itself came from it.
- No prices; GM/OS+ is "the paid plan" and links to `/pricing`.

## What GM/OS can and can't do (check claims against this)

Names in **bold** are what the user sees. Source of truth is the code; if unsure, check it.

- **Modes**: the taskbar shows **PREP**, **RUN** or **DEBRIEF**; a session has **Prep / Run /
  Debrief** tabs. Never "Session mode". While a session is live, the **GM Screen** opens: session
  notes, Prep / Entities / World tabs, and Combat / Tools / Party tabs.
- **New Session** offers **Lazy RPG Prep** (Sly Flourish's eight steps: Characters, Strong Start,
  Scenes, Secrets & Clues, Locations, NPCs, Monsters, Rewards, after a Basics step), a 4-step **Quick
  Wizard**, or **Manual**. The **Prep** tab shows Recap, Strong Start (with **Ideas from D20**),
  Events, Locations, NPCs, Encounters and Creatures, Threads and Rewards; it imports and exports
  Markdown and prints. Not true: Scenes, Secrets & Clues and Goals are saved but not shown at the
  table, so don't promise ticking off clues during play.
- **Debrief** tab: Session Summary, Key Events, the notes taken during play, Next Session Primer.
  The next session's Recap is filled from the last Key Events. **Debrief with D20** (paid plan) can
  draft these.
- **Entities**: 12 built-in types in D&D 5e, Pathfinder 2e and Custom campaigns: PC, NPC, Deity,
  Location, Shop, Thread, Event, Faction, Lore, Creature, Encounter, Item. Call of Cthulhu, Blades in
  the Dark, Vampire V5 and Daggerheart campaigns get their own type packs. Custom types with your own
  fields on any plan (**Entity Types** page). Every entity has a summary, Key Facts, description,
  tags, relationships, status and visibility. Typing **@** in any text links an entity (or creates
  one). There is no "mentioned in" backlinks list.
- **Visibility**: GM Only (default), **Players Know**, **Players Suspect**, False Info (never shown
  to players). The **Player View** is a share link, no player account needed. Players see revealed
  entities (Known / Rumored), the recap and "Previously…", the next session date, the party, dice,
  the live battle map, and the **party inventory** and **Party Notes**, which they can edit. It is
  not read-only.
- **Combat**: the GM Screen's **Combat** tab (add PCs, NPCs, creatures; initiative typed in; HP;
  5e conditions; rounds) and the **Initiative Tracker** on Encounter pages (rolls d20 + DEX, rows
  tinted by type: PC, NPC, creature). Neither is shown to players. The only live turn order players
  see is on the **Battle Map**. Encounter pages have an **XP Budget Calculator** using the 2014 5e
  thresholds and group multiplier. There is no "encounter builder".
- **Battle Map** (labeled Alpha): image or Dyson Logos map, grid, tokens (from PCs, NPCs,
  creatures), HP and condition markers, fog of war, ruler (5 ft squares), pings, turn order, lock
  board. Players move tokens unless locked. Not a full VTT: no character sheets or rules automation.
- **Dice**: Dice Roller (d4 to d100, modifiers, advantage/disadvantage on a d20); ⌘K rolls like
  `2d6+3`. **Random Tables**: your own lists (Encounters, Names, Loot, Plot Hooks, Events, Custom),
  rolled evenly; no dice ranges, no built-in tables. Tray tools: Dice, Countdown, Names, Tables.
- **Campaign Map** with pins linked to locations (upload, URL or **Browse Dyson Logos**).
  **Relationship Map**: a graph of relationships (18 types, strength, status) plus a timeline.
  **Timeline**, **Campaign Notes**, **Quick Capture** (the + button, Alt+N), ⌘K search and create.
- **Imports**: **Import from D&D Beyond** (public characters, 5e, one-time); **Import from Open5e**
  (SRD 5.1 monsters, magic items, spells; 5e only). Campaign **Export Backup** and import.
- **Ask D20** (paid plan, opt-in): chips **NPC on the fly**, **Random encounter**, **Plot hooks**,
  **Names**, **What do I know about…**; reads the campaign the GM can see; system-aware (5e, PF2e,
  CoC, Blades, VtM, Daggerheart).
- **Pathfinder 2e** campaigns relabel character fields but have no PF2e content, imports or
  conditions, and the XP calculator is 5e math. Be honest about that.
- **Plans**: Free is every GM tool on one campaign (the demo doesn't count). The paid plan, GM/OS+,
  adds unlimited campaigns and Ask D20. Battle Map, Player View and imports are on Free.
- Works in the browser on desktop and phones; installable, but no offline editing.

Linkable pages: `/features/` + `initiative-tracker`, `battle-map`, `relationship-map`, `dm-screen`,
`session-prep`, `npc-tracker`, `player-view`, `lazy-dm-prep-tool`, `pathfinder-2e-campaign-manager`,
`random-tables`, `alongside-roll20-foundry-owlbear`; `/compare/` + `world-anvil-alternative`,
`kanka-alternative`, `legendkeeper-alternative`, `notion-for-dnd-alternative`,
`obsidian-for-dnd-alternative`.

## Post file format

```
---
title: "Session zero checklist: what to cover and what to do with the answers"
excerpt: "A session zero checklist you can copy, the questions worth asking, and how to keep the answers useful once the campaign starts."
category: GM Tips
author: Trisden
published_at: 2026-12-22T14:00:00Z
updated: true
---
Body in Markdown…
```

- Use "JSON strings" for any value with a colon or quote in it.
- `category` is the series on the blog (Running the Game, The First Three Sessions, Feature
  Spotlight, GM Tips). Series parts come from "Part N" in the title.
- `updated: true` only for a rewrite of a live post (it keeps its first publish date and shows
  "Updated").
- New posts: Tuesdays at 14:00 UTC, one a week; see `docs/blog-calendar.md`.

## Publishing

1. Write or edit `content/blog/<slug>.md`; run `npm test` (the lint) until it passes.
2. `node scripts/blog-migration.mjs <batch_name> <slug…>` writes
   `supabase/migrations/<timestamp>_blog_<batch_name>.sql` (an idempotent upsert per post).
3. Open a PR. Migrations are risk-gated: the owner reviews the posts and adds `owner-approved`.
   Merging applies the migration; posts dated in the future stay hidden until their date.
4. Before its date, a post can be edited, rescheduled or pulled in **Admin → Blog** (Scheduled
   badge, **Unschedule**). Edits made there aren't copied back to `content/blog`; if a post is
   edited in Admin, copy the change into its file before regenerating it.
5. `.github/workflows/blog-publish.yml` rebuilds the site the day a post goes live (needs the
   `VERCEL_DEPLOY_HOOK_URL` secret) so its prerendered page and share preview exist.
