---
title: "Feature Spotlight: Tracking Initiative and HP Without Slowing the Table"
excerpt: "How to track initiative, hit points and conditions fast, with a paper template, the tie rules for 5e and PF2e, and the combat tools in GM/OS."
category: Feature Spotlight
author: Trisden
published_at: 2026-06-26T14:00:00Z
updated: true
---
Most slow combats aren't slow because of the rules. They're slow because of bookkeeping: collecting initiative one player at a time, hunting for whose turn it is, and doing subtraction on a monster's hit points while five people wait.

The short answer: collect initiative in one pass, write it on a single list everyone can see, roll once per group of identical monsters, track damage taken instead of HP left, and always say who's next. Below is how to do each of those, a paper template, the tie rules for 5e and Pathfinder 2e, and then the combat tools in GM/OS.

## Before the fight

- **Pre-roll monster initiative during prep.** Write it next to the monster in your notes. With 2024 5e stat blocks you don't need to roll at all: the 2024 *Monster Manual* prints an initiative score in parentheses after the modifier, and you can use that number as-is.
- **Group identical monsters.** The 2014 *Player's Handbook* suggests one roll for a group of identical creatures, so six goblins act on one count. It cuts the list in half and players won't mind.
- **Know who has what.** Write each PC's AC and passive Perception on your tracker before the session. You'll check both more often than anything else.

## Collecting initiative

Calling on players one at a time is the slowest way to do it. Two faster options:

- **Count down.** Everyone rolls at once. You call "25 or higher?", "20 to 24?", and so on, writing names as hands go up.
- **Shout and scribble.** Everyone rolls and says their number; you write them as they come. Fine for small tables, noisy for big ones.

### Ties

The rules differ by edition and game, so settle it once:

- **5e (2014):** the DM orders tied monsters, the players order tied PCs, and the DM decides a tie between a monster and a PC.
- **5e (2024):** much the same, and surprise now means rolling initiative with disadvantage instead of losing a turn.
- **Pathfinder 2e:** initiative is usually a Perception check (or a skill like Stealth if you were sneaking). If a PC ties with an enemy, the enemy goes first; tied PCs choose their own order (*Player Core*).

## Running the rounds

- **Call the next two names.** "Mira, you're up. Tomas, you're on deck." The player on deck plans their turn while Mira takes hers, which saves more time than any tool.
- **Count damage up on monsters.** Write "took 14" rather than subtracting from 52. It's easier to add than subtract under pressure, and you can decide the monster drops when the fight feels done.
- **Mark "bloodied."** Tell players when a monster is below half. It's useful information and stops "how hurt does it look?" questions.
- **Write conditions with an end.** "Frightened, until end of its next turn (round 3)" beats "Frightened." Most condition mistakes are forgetting when they end.
- **Let players see the order.** A whiteboard, index cards draped over the screen, or a shared screen. Players who can see the order are ready on time.

## A paper template

```
ROUND: 1  2  3  4  5  6

INIT  NAME            AC   HP / DMG TAKEN    CONDITIONS (ends)
22    Mira (PC)       16   -
19    Goblins x6      15   7 each: ////      
15    Tomas (PC)      18   -
12    Goblin boss     17   took 0
 8    Wolf x2         13   11 each: 
```

PCs track their own HP; you track the monsters'. Cross out each goblin as it drops.

## Doing this in GM/OS

GM/OS has two combat trackers, for different moments. Neither is shown to players.

| | GM Screen **Combat** tab | **Initiative Tracker** on Encounter entries |
|---|---|---|
| Where | The GM Screen, right column, while a session is running | Any **Encounter** entry's page |
| Adding combatants | Search your PCs, NPCs and creatures, or type a name | Pick from **PCs**, **NPCs** or **Creatures** tabs, or **+ Add manually** |
| Initiative | Typed in; click a number to change it | Rolls d20 + Dex from the stat block (d20 + Perception in Pathfinder 2e); **reroll** before the fight starts |
| HP | Plus and minus buttons or type the value; PCs show as "PC" | Type an amount, then damage or heal; shows AC |
| Conditions | The campaign's conditions (5e, or Pathfinder 2e with values like Frightened 2), added and removed per combatant | The same list |
| Turns | Next and previous turn, round counter, **Reset combat** | **Start Combat**, **Next Turn**, round counter, **Reset** |
| Saved? | Yes, on that device, if you minimize or reload | Yes, per encounter on that device; **Clear all** starts over |

### The Combat tab, for live play

Press **Start Session** and the GM Screen opens with **Combat**, **Tools** and **Party** tabs on the right. In **Combat**, add each combatant with a name, initiative and HP. The list sorts itself highest first and highlights whoever's up. Click a monster's name to see its summary and key facts without leaving the screen.

PCs show as "PC" instead of an HP bar, on purpose: party hit points live on the **Party** tab next door, which tracks each character's HP and any counters you add (Inspiration, spell slots, ki).

### The Initiative Tracker, for planning a fight

An **Encounter** entry is where you plan a set piece: enemies, terrain, tactics, read-aloud text and treasure. Its **Initiative Tracker** pulls from your entries and rolls d20 plus Dex for PCs and for creatures whose ability scores are filled in (Open5e and D&D Beyond imports included), and reads their HP and AC from the entry. NPC entries have no ability scores, so an NPC rolls a plain d20 unless its description includes something like "DEX 14". In a Pathfinder 2e campaign it rolls d20 plus Perception instead, and you can type a PC's Perception on its row if the entry doesn't store it. Rows are labeled and colored by type (PC, NPC, Creature), and a creature at 0 HP is struck through.

The fight is saved per encounter on that device, so a reload or a break doesn't lose it. If your players roll their own initiative, add them with **+ Add manually** and type the roll, or nudge a rolled number with the arrows beside it.

### The XP Budget Calculator

Encounter entries also have an **XP Budget Calculator**. In D&D 5e you describe the party (a mixed-level group is fine), add monsters by CR, and pick **2014 rules** (Easy to Deadly thresholds, the encounter multiplier and the party-size shift) or **2024 rules** (Low, Moderate and High budgets, no multiplier). In Pathfinder 2e it uses the *GM Core* budget by party level and size, from Trivial to Extreme. Each encounter remembers its settings. Other systems don't show it.

### What players see

The only live turn order players see is on the **Battle Map**. Press **Turn order** there and a strip of tokens appears for you and your players, with the current one highlighted and a round counter. Give each token an initiative number and the strip sorts by it; **Edit order** lets you reorder by hand. It doesn't read your trackers, so you'll run both: the tracker for numbers and HP, the map strip so players know who's up. The [Battle Map spotlight](/blog/feature-spotlight-live-battle-map) covers it.

## A quick checklist

- Monster initiative pre-rolled (or 2024 scores) in your prep.
- Identical monsters grouped.
- PC AC and passive Perception on your tracker.
- Initiative collected in one pass.
- "You're up, you're on deck" every turn.
- Damage counted up; bloodied announced.
- Conditions written with when they end.

None of this needs software. If you're about to run a first session with a new group, [The First Three Sessions](/blog/first-three-sessions-session-one) covers the rest of the evening. For the feature summary, see the [initiative tracker page](/features/initiative-tracker).

Feature Spotlight: [Live Battle Map](/blog/feature-spotlight-live-battle-map) · [Session Prep](/blog/feature-spotlight-session-prep) · [Linked World](/blog/feature-spotlight-linked-world) · [Relationship Map](/blog/feature-spotlight-relationship-map) · [Player View](/blog/feature-spotlight-player-view) · Initiative Tracker
