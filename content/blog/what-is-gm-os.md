---
title: "What Is GM/OS? A Campaign Manager for Prep, Play and Debrief"
excerpt: "What GM/OS does, what it doesn't, which game systems it supports and how, and who it's for. A plain overview of the campaign manager for GMs."
category: Behind the Screen
author: Trisden
published_at: 2026-06-05T01:39:35Z
updated: true
---
GM/OS is a campaign manager for game masters. It keeps your world (NPCs, places, factions, threads), your session prep, your notes from the table and what you've shared with players in one place, in the browser. It is not a virtual tabletop and not a rules engine. It's the binder behind your screen, with a few table tools attached.

This post covers what it does, how it handles different game systems, what's on the free plan, and who should use something else.

## The problem it's built for

Most GMs run a campaign out of four or five places: a document for prep, a wiki or notebook for NPCs, a separate initiative app, a chat channel for recaps, maybe a VTT for maps. Each one works. The trouble is the gaps between them. The innkeeper's name is in the wiki, the clue you planned is in the prep doc, and the promise a player made to her is in a chat log from three weeks ago.

Whatever tool you use, the fix is the same idea: one entry per person, place and thread, a session record that links to those entries, and a habit of updating the entries after each game. GM/OS is built around that idea. If you'd rather do it with paper or a notes app, the same structure works there.

## Prep, Run, Debrief

Every session in GM/OS has three tabs, and the taskbar shows which stage the campaign is in: **PREP**, **RUN** or **DEBRIEF**.

- **Prep.** **New Session** offers three ways in: **Lazy RPG Prep**, which walks through Sly Flourish's eight steps; a four-step **Quick Wizard**; or **Manual**, a blank session. The **Prep** tab holds the recap, goals, strong start, scenes, events, locations, NPCs, encounters and creatures, threads, secrets and clues, and rewards. It can print a prep sheet and import or export Markdown.
- **Run.** **Start Session** opens the **GM Screen**: session notes on the left (tag them Clue, NPC, Combat and so on), your prep in the middle (tick each secret as the players find it) with a world search, and **Combat**, **Tools** and **Party** tabs on the right for initiative, dice and party HP.
- **Debrief.** After the game: **Session Summary**, **Key Events**, the notes you took during play, and a **Next Session Primer**. Secrets the players didn't find are listed with **Carry to next session**. The next session's recap is filled in from the key events, so next week's prep starts with last week's ending.

The [session prep spotlight](/blog/feature-spotlight-session-prep) has the details.

## Your world as linked entries

Everything in your world is an entry. D&D 5e, Pathfinder 2e and Custom campaigns get twelve built-in types: PC, NPC, Deity, Location, Shop, Thread, Event, Faction, Lore, Creature, Encounter and Item. Every entry has a one-line summary, **Key Facts**, a description, tags, a status (active, dead, resolved and so on) and a visibility setting.

Type **@** in a description, a session note or the debrief and you can link another entry, or create a new one on the spot. ⌘K (Ctrl+K on Windows) searches names, summaries and tags, jumps to any page, creates entries and rolls dice. On top of that sit a **Relationship Map** (who is allied with, owes, fears or betrayed whom), a **Campaign Map** with pins linked to locations, a **Timeline**, **Campaign Notes**, **Random Tables** you write yourself, and **Quick Capture** (the + button, or Alt+N) for the thought you have mid-session.

If none of the built-in types fit, the **Entity Types** page lets you define your own, with your own fields, on any plan.

## The Player View

Each entry starts as **GM Only**. Set it to **Players Know** or **Players Suspect** and it appears on the **Player View**, a share link your players open in a browser with no account. They see revealed entries (the editor marks which fields they see with **Players see**), the party, the next session date, the "Previously…" recap, a dice roller and the live battle map. They can also add to the shared **Party inventory** and **Party Notes**, so it isn't a read-only page. A fourth setting, **False Info**, marks something in your notes as untrue and is never shown to players.

## Combat and the Battle Map

There are two combat trackers, both for the GM only. The GM Screen's **Combat** tab takes PCs, NPCs and creatures, initiative you type in, HP, the system's conditions and a round counter. Encounter entries have an **Initiative Tracker** that rolls d20 plus Dex (d20 plus Perception in Pathfinder 2e) and keeps the fight if you reload, and an **XP Budget Calculator** for 5e (2014 or 2024 rules) and Pathfinder 2e.

The **Battle Map** (labeled Alpha) is a shared board: an uploaded image or a Dyson Logos map, a grid, tokens with HP and condition markers, fog of war, a ruler, pings, a turn order and a lock. Players join from the Player View link and can move tokens unless you lock the board; they see monster HP only if you turn it on. It's the only turn order players see. It has no character sheets and no rules automation.

## What "supported" means for each system

You pick a system when you create a campaign. Here's what that choice changes.

| System | What you get | What you don't |
|---|---|---|
| D&D 5e | 5e stat blocks, CR and the XP Budget Calculator (2014 or 2024 rules), **Import from Open5e** (SRD 5.1 monsters, magic items, spells), **Import from D&D Beyond** (public characters, one-time) | Live sync with D&D Beyond |
| Pathfinder 2e | Pathfinder wording on characters (ancestry, class, background), creatures with Level, Perception and attribute modifiers, PF2e conditions with values, d20 + Perception initiative, the PF2e XP budget, the twelve built-in types | Any PF2e content or imports: no monster library, no character import |
| Call of Cthulhu 7e, Blades in the Dark, Vampire: The Masquerade V5, Daggerheart | Their own entry types (Investigators, Clues and Tomes; Scoundrels, Crews and Scores; Vampires, Coteries and Domains; Heroes, Adversaries and Environments) | Stat automation, rules content, built-in conditions or an encounter calculator |
| Custom / Other | A lean starter set of types and your own custom types | Ability scores, CR or anything system-specific |

Everything else (sessions, notes, maps, the Player View) works the same in every system. If you run Pathfinder, you'll be typing creatures in yourself.

## Ask D20, on the paid plan

**Ask D20** is an optional assistant on the paid plan. You turn it on yourself. It offers a few short suggestions based on your campaign: **NPC on the fly**, **Random encounter**, **Plot hooks**, **Names**, or **What do I know about…** to look something up in your notes. It knows which system you run. Nothing it suggests is saved until you click to add it, and it never opens by itself. It also shows up as **Ideas from D20** on the strong start and **Debrief with D20** on the Debrief tab, which drafts a summary from the notes you took. If you don't want AI anywhere near your campaign, leave it off; every other part of GM/OS works without it.

## Free and paid

The free plan is every GM tool on one campaign: prep, the GM Screen, the Battle Map, the Player View and the imports. A demo campaign, The Village of Whitesparrow (adapted from Sly Flourish's *Fantastic Adventures*), is set up when you sign up and doesn't count toward that one. The paid plan, GM/OS+, adds unlimited campaigns and Ask D20. Current prices are on [the pricing page](/pricing).

You can export any campaign as a backup file, or your whole account, at any time.

## Who it's for

- GMs running a long campaign who keep losing track of names, promises and threads.
- GMs who prep with the Lazy GM method, or want a structure to start from.
- In-person tables that want a shared page for recaps and party loot without making players sign up for anything.
- Online tables that already have a VTT and want their prep and notes in a second tab.

## Who it isn't for

- **You want a full VTT.** If you want character sheets, automated attacks, dynamic lighting and spell templates, use Foundry VTT or Roll20 and keep GM/OS for prep and notes alongside them. There's no sync between them; see [using GM/OS alongside Roll20, Foundry or Owlbear Rodeo](/features/alongside-roll20-foundry-owlbear).
- **You want a public world wiki.** The Player View shows players what you reveal. It isn't built for publishing a setting to readers outside your table.
- **You want rules content for Pathfinder or other systems.** GM/OS organizes your campaign; it doesn't ship Pathfinder or Call of Cthulhu rules.
- **You need offline editing.** It runs in a browser on desktop and phones and can be installed, but it needs a connection to save.

## Where to start

Open the demo campaign and click around before you build your own; it has NPCs, locations, threads and relationships already filled in. Then, if you're starting a new game, the [Running the Game series](/blog/running-the-game-the-idea) walks through it from premise to [session zero](/blog/running-the-game-session-zero), and [comparing prep methods](/blog/comparing-prep-methods) helps you pick a prep style before your first session.

Feature Spotlight: [Live Battle Map](/blog/feature-spotlight-live-battle-map) · [Session Prep](/blog/feature-spotlight-session-prep) · [Linked World](/blog/feature-spotlight-linked-world) · [Relationship Map](/blog/feature-spotlight-relationship-map) · [Player View](/blog/feature-spotlight-player-view) · [Initiative Tracker](/blog/feature-spotlight-initiative-tracker)
