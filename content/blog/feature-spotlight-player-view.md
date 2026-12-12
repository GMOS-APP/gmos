---
title: "Feature Spotlight: Sharing Campaign Info with Players Without Spoilers"
excerpt: "How to give players a campaign page without leaking secrets: known vs. rumored, a pre-reveal checklist, and what GM/OS's Player View shows."
category: Feature Spotlight
author: Trisden
published_at: 2026-06-25T14:00:00Z
updated: true
---
Players remember more and engage more when they have somewhere to look things up: who the sheriff is, what the party owes the temple, what happened last session. The risk is that the same page leaks something you're saving. The fix is a rule more than a tool: keep what players know in a separate place from what's true, make everything hidden by default, and reveal one thing at a time on purpose.

Here's how to set that up in any tool, a checklist to run before you reveal anything, and how the Player View works in GM/OS.

## Why spoilers leak

Almost every accidental spoiler comes from one of three habits:

1. **Sharing your own notes.** A shared document or wiki page that started as player-facing, then gained a "GM notes" section at the bottom.
2. **Screen-sharing the wrong window.** Showing a map or an NPC portrait with your prep one tab away.
3. **Copying a whole entry.** Pasting the NPC's description into the group chat, including the line about who she's really working for.

All three go away if the player-facing text is written separately from your notes and lives somewhere players can't scroll past.

## Four levels of knowing

It helps to sort every fact into one of four buckets, even on paper:

| Level | What it means | Example |
|---|---|---|
| Secret | Only you know it | The sheriff's deputy is taking bribes |
| Known | The party has confirmed it | The deputy runs the night watch |
| Suspected | The party has heard it or guessed it, unconfirmed | Someone says the deputy is "always around when cargo goes missing" |
| False | Untrue, whether or not anyone believes it | The rumor that the sheriff is the one taking bribes |

The suspected column is where the fun is. Players love chasing a rumor, and showing it as a rumor (not a fact) keeps you from being "wrong" later. A false rumor works the same way: players see the rumor, you keep the truth.

## Write the player version separately

For each thing you share, write one or two sentences the way the party would describe it, not the way your notes do. "Amanda Jess, owner of the Evershady and the Summerspring Inn. Asks a lot of questions." Not "Amanda Jess, possibly a retired spy who has Philcock report on every guest."

That's the whole technique. If your tool has a separate field for the player-facing line, use it. If it doesn't, keep a separate document.

## Checklist before you reveal anything

```
[ ] Is this what the party actually learned, in their words?
[ ] Does any visible field mention a secret, a name they haven't met,
    or a place they haven't found?
[ ] Is a rumor marked as a rumor, not a fact?
[ ] Did I check the summary line, not just the description?
[ ] If it's a recap: is it written to be read aloud?
```

## Doing this in GM/OS

In GM/OS, every entry has a visibility setting, and new entries start hidden:

- **GM Only**, the default. Never shown to players.
- **Players Know**. Shown on the Player View, labeled Known.
- **Players Suspect**. Shown on the Player View, labeled Rumored.
- **False Info**. Never shown to players; it marks something in your notes as untrue so you don't mix it up with the real story.

Turn sharing on from the **Share with players** card on the campaign dashboard, copy the link and send it to your table. Players open it in any browser. There's no player account to create.

### What players see

- **Revealed** entries, filterable by type, each with its name, image, summary and a few safe fields for its type.
- **The party**: every player character, with name, image and a line like race and class.
- **Previously…**: the latest recap you've written (the next session's, once you've written it), and once there are a few, **The story so far** with all of them.
- **Next session**: the date of the next planned session.
- A **Dice** roller.
- The **Battle Map**, when you've set one live.
- Any **Pinned notice for players** you write on the **Player View** page in your sidebar ("Next game starts at 7").

Reveals are live. Switch an entry to Players Know and it shows up on your players' screens within a few seconds, without a refresh.

### What players can edit

The Player View isn't read-only. Players share a **Party inventory** (currency plus items with quantity, who carries each and whether it's equipped) and **Party Notes**, a shared notebook with an optional name on each note. They can also add a revealed item straight to the inventory. On the Battle Map, they can move tokens unless you lock the board.

### What players never see

GM Only and False Info entries; any entry's **Description** or **Key Facts**; Creatures, Encounters and Shops (even if marked Players Know); your prep, session notes, random tables and the Relationship Map.

### The fields that do show

This is the part to check, because the **Summary** and a few type fields go to players with the entry. In the editor, each of these fields carries a small eye and **Players see**, so you can spot them without this table:

| Type | Shown to players besides name, image and summary |
|---|---|
| NPC | Race, Class / Role, Gender, Appearance, Personality Traits |
| Location | Type, Region / Area, Atmosphere & Sensory Details, Notable Features & POIs, Inhabitants |
| Faction | Faction Type, Base of Operations, Structure & Leadership, Joining Requirements |
| Thread | Current Situation & Stakes, Key NPCs Involved |
| Item | Type, Rarity, Value / Price, Properties & Mechanics, Physical Description |
| Lore | Lore Category, Era / Time Period, Common Knowledge (Players Know) |

Fields like Motives & Goals, Rumors, Quest Hooks, Potential Outcomes, Clues & Breadcrumbs and a location's Secrets & Hidden Elements stay with you. For your own custom types, you choose: mark a field **GM only** and it's never sent.

### A worked example

The demo campaign, The Village of Whitesparrow (adapted from Sly Flourish's *Fantastic Adventures*), shows why the summary matters. Say the party has met Amanda Jess and you want her on the Player View. Her summary reads "possibly a retired spy," which the party hasn't heard. Before setting her to Players Know, rewrite it as something they'd say: "Owns the Evershady Tavern and the Summerspring Inn. Asks sharp questions." Her traits field mentions that she protects Philcock for reasons she won't explain; decide whether the party has noticed that yet.

Now say they start digging into The Mystery of the Cyclopean Hand. That thread's **Key NPCs Involved** field notes that Amanda has bought three maps of the hollow wrist and doesn't think they're all fake, and that the sheriff keeps the old excavation reports locked up. Reveal the thread as-is and you've handed them two leads. Trim that field to who they've actually talked to first, or reveal the thread as Players Suspect with a summary that's only the rumor.

### Two more things to know

- **The recap is shared.** The **Recap** on a session's Prep tab (marked **Players see this**) becomes "Previously…" for players as soon as the session before it has been played. Write it as you'd read it aloud, and keep "don't reveal Harrow yet" notes in the Threads box instead.
- **The link is the key.** Anyone with the link can see the Player View. Turning sharing off closes it immediately; turning it back on reuses the same link. If the link gets out, **Make a new link** on the dashboard replaces it, and the old one stops working at once.

## Where this fits

A shared page is most useful from session zero onward: put the table agreements in a Lore entry set to Players Know, as [the session zero guide](/blog/running-the-game-session-zero) suggests. For how secrets and clues come out during play in the first place, see [hooks and threads](/blog/running-the-game-hooks-and-threads), and for the sessions right after session zero, [The First Three Sessions](/blog/first-three-sessions-session-two).

Feature Spotlight: [Live Battle Map](/blog/feature-spotlight-live-battle-map) · [Session Prep](/blog/feature-spotlight-session-prep) · [Linked World](/blog/feature-spotlight-linked-world) · [Relationship Map](/blog/feature-spotlight-relationship-map) · Player View · [Initiative Tracker](/blog/feature-spotlight-initiative-tracker)
