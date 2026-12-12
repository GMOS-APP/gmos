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
  Wizard** (collects goals and scenes), or **Manual**. The **Prep** tab shows Recap (marked as
  player-visible), Goals, Strong Start (with **Ideas from D20**), Scenes, Events, Locations, NPCs,
  Encounters and Creatures, Threads, Secrets & Clues and Rewards; all editable there. It imports and
  exports Markdown and prints, goals, scenes and secrets included.
- **At the table** (the **Run** tab and the GM Screen's Prep tab): Goals (tick them off), Scenes,
  and **Secrets & Clues**, each ticked as revealed when the players find it; the heading counts them
  ("3 of 10 revealed").
- **Debrief** tab: Session Summary, Key Events, the notes taken during play, Next Session Primer,
  and the secrets not revealed, with **Carry to next session** (pre-filled into the next session if
  it doesn't exist yet). The next session's Recap is filled from the last Key Events (or the
  primer, then the summary). **Debrief with D20** (paid plan) can draft these.
- **Entities**: 12 built-in types in D&D 5e, Pathfinder 2e and Custom campaigns: PC, NPC, Deity,
  Location, Shop, Thread, Event, Faction, Lore, Creature, Encounter, Item. Call of Cthulhu, Blades in
  the Dark, Vampire V5 and Daggerheart campaigns get their own type packs. Custom types with your own
  fields on any plan (**Entity Types** page). Every entity has a summary, Key Facts, description,
  tags, relationships, status and visibility. Typing **@** in any text links an entity (or creates
  one: an NPC in 5e, PF2e and Custom campaigns; any of the pack's types in the other systems). The
  **World Entities** list filters by type and status. There is no "mentioned in" backlinks list.
- **Visibility**: GM Only (default), **Players Know**, **Players Suspect**, False Info (never shown
  to players). The **Player View** is a share link, no player account needed. Players see revealed
  entities (Known / Rumored), the recap and "Previously…" (the latest recap written), the next
  session date, the party, dice, the live battle map, and the **party inventory** and **Party
  Notes**, which they can edit. It is not read-only. Editors mark the fields players see once an
  entry is revealed (**Players see**); the rest stays hidden. **Make a new link** on the dashboard
  replaces the share link (the old one stops working).
- **Combat**: the GM Screen's **Combat** tab (add PCs, NPCs, creatures, or a system pack's
  characters and adversaries; initiative typed in; HP; the system's conditions: 5e, or PF2e with
  values like Frightened 2; other systems type their own; rounds; survives a reload) and the
  **Initiative Tracker** on Encounter pages (rolls d20 + DEX in 5e, d20 + Perception in PF2e; rows
  tinted by type; saved per encounter on that device). Neither is shown to players. The only live
  turn order players see is on the **Battle Map**. The **Party** tab's **Short Rest** resets only
  short-rest counters (no HP); **Long Rest** restores everything.
- **XP Budget Calculator** on Encounter pages, 5e and PF2e only: 5e has a **2014 rules** /
  **2024 rules** toggle (2014: thresholds, monster-count multiplier and party-size shift; 2024:
  Low / Moderate / High budgets), mixed-level parties, settings saved per encounter. PF2e uses the
  GM Core budget by party level and size (Trivial to Extreme). Other systems have no CR and no
  calculator. There is no "encounter builder" (no monster search inside it).
- **PF2e creatures** have Level, Perception and attribute modifiers (+4, not 18) instead of CR and
  ability scores.
- **Battle Map** (labeled Alpha): image or Dyson Logos map, grid, tokens (from PCs, NPCs,
  creatures), HP and condition markers, fog of war, pings, lock board. Turn order includes every
  token, sorts by an optional initiative per token, can be reordered by hand; tokens added later
  join the end. Players see PC HP only unless **Show monster HP to players** is on. The ruler counts
  squares, diagonals 5 ft or alternating 5/10 ft (PF2e defaults to 5/10); players can use it unless
  the board is locked. Players move tokens unless locked. Not a full VTT: no character sheets or
  rules automation.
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
- **Pathfinder 2e** campaigns relabel character fields (Ancestry, Class, Background) and have PF2e
  creatures, a Perception field on PCs, conditions, Perception initiative, the PF2e XP budget and 5/10 ft ruler diagonals. No
  PF2e content or imports (no monster or spell library, no Pathbuilder import): you type creatures
  in. Be honest about that.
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
