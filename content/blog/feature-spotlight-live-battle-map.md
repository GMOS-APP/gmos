---
title: "Feature Spotlight: Theater of the Mind vs. a Grid, and the Live Battle Map"
excerpt: "When theater of the mind works, when a grid earns its setup time, tips for both, and what GM/OS's Alpha battle map does (and doesn't) do."
category: Feature Spotlight
author: Trisden
published_at: 2026-06-18T01:39:35Z
updated: true
---
Use theater of the mind for fights that are small, fast or mostly about the story. Use a grid when position decides the outcome: lots of combatants, terrain that matters, area spells, or players who love tactics. Many tables do both in the same night, and the choice is per fight, not per campaign.

Below is how to tell which one a fight needs, how to run each well, and what GM/OS's Battle Map does when you want a shared grid without setting up a full virtual tabletop.

## Which one does this fight need?

| | Theater of the mind | Grid |
|---|---|---|
| Combatants | A handful | Many, or several groups |
| Terrain | Simple, or flavor only | Chokepoints, cover, hazards, elevation |
| Spells and abilities | Single targets, few areas | Fireballs, walls, auras, reach |
| Pace | Fast, cinematic | Slower, more deliberate |
| Prep | None | A map and tokens |
| Best for | Ambushes, brawls, chases, a fight you want over in fifteen minutes | Set-piece battles, boss lairs, defending a position |

A quick test: if you'd have to sketch the room to answer "can I reach him?", use the grid.

## Running theater of the mind well

The common complaint about theater of the mind is "I didn't know where anything was." These habits fix most of it:

- **Use a few distance words and stick to them.** "Next to you", "nearby" (a move away), "far" (a move and a dash, or a ranged attack). Players don't need feet, they need to know what they can reach this turn.
- **Ask for intent, then rule generously.** "I want to get behind the pillar and shoot the cultist." If it's plausible, it happens.
- **Say who's next to whom.** At the top of each round, one sentence: "The ogre is between you and the door; the two wolves are on Mira."
- **Have a rule for areas.** The 2014 *Dungeon Master's Guide* has a table that turns an area's size into a number of creatures caught in it. Use it, or decide "about half the group" and move on.
- **Sketch when it gets complicated.** A few boxes on scrap paper is still theater of the mind. Zones (the bar, the stairs, the balcony) work well and skip the counting.

## Running a grid well

The cost of a grid is setup and slow turns. Keep both down:

- **Prep the map before the session**, not while the players watch. Have it ready with monsters placed and fog over anything unexplored.
- **Know your diagonal rule.** 5e's standard grid rule (2014 *Player's Handbook*) counts every square as 5 feet, diagonals included; the 2014 *Dungeon Master's Guide* offers an optional rule where every second diagonal counts as 10. Pathfinder 2e always alternates 5 and 10 feet. Pick one and say it out loud.
- **Label tokens.** "Goblin 3" beats three identical green circles.
- **Let players move their own tokens** and only step in when it matters. It's faster and they're more engaged.
- **Don't map the whole dungeon.** Map the room where the fight is. Everything else can stay in description.

## A pre-fight checklist (grid)

```
[ ] Map image loaded, grid lined up with the map's squares
[ ] Monsters placed, labeled, HP noted
[ ] Party tokens added
[ ] Fog over the parts they can't see
[ ] Turn order ready (or initiative written down)
[ ] Diagonal rule decided
[ ] Board locked until it's time to move
```

## Doing this in GM/OS

GM/OS has a shared **Battle Map**, labeled **Alpha** because it's still new and rough in places. It's meant for the fights where you want a grid but don't want to open a full VTT. Players join from the campaign's Player View link in a browser, no account needed.

### Setting up a map

- **New map** creates a board; you can keep several per campaign and choose which one is live with **Show to players**.
- **Background** sets the image: upload one (PNG, JPEG, WebP or GIF, up to 10 MB), paste an image link, or **Browse Dyson Logos maps**.
- **Grid** toggles the overlay. Set the number of columns (2 to 40) so the grid lines up with the squares on your map.
- Add tokens with **+ Token** (a blank marker), **Import party** (every PC at once) or **From entity** (any PC, NPC or creature, taking its name, color and image).

The Dyson Logos maps are by the cartographer Dyson Logos, offered under his commercial map license; GM/OS shows "Cartography by Dyson Logos" under any of them, for you and your players. His full archive is at [dysonlogos.blog](https://dysonlogos.blog).

### During the fight

- Click a token to rename it, resize it (S, M, L, H), recolor it, set **HP** and a max, and add condition markers such as Prone, Poisoned, Restrained, Frightened, Unconscious or Dead.
- **Fog on** covers the map. The **Reveal** tool uncovers it as you drag (hold Alt, or drag with the right mouse button, to hide it again), and **Reveal all** and **Hide all** do the whole board. On your screen fog is a dim overlay; for players it's solid, and tokens under it are hidden.
- The **Ruler** measures in squares and feet, 5 feet per square.
- Double-click the map to **ping** a spot. Players can ping too.
- **Turn order** puts a strip of tokens above the board with the current one highlighted and a round counter. Players see the same strip.
- **Lock board** stops players from moving tokens.

Everything is live: a token you drag moves on every player's screen as you drag it.

### What to know before you rely on it

Some honest limits, so they don't surprise you mid-fight:

- **It's not a full VTT.** No character sheets, no dice built into the map, no rules automation, no dynamic lighting or walls, no spell templates. If you want those, run Foundry VTT or Roll20 and keep GM/OS open for your notes and prep.
- **Players see token HP as a bar.** If you'd rather keep a monster's health secret, leave HP off its token and track it in your combat tracker.
- **The turn order follows the order tokens were added**, not anyone's initiative roll, and it can't be reordered yet. Plain **+ Token** markers are left out when there are character tokens, and so are tokens added after you start it (press **End** and start again to include them). You can click any token in the strip to make it the active one. Add tokens in initiative order if you want the strip to match.
- **The ruler measures a straight line**, and it's on your screen only. It won't match a count-every-diagonal-as-5-feet rule exactly near 45 degrees, so count squares when it matters.
- **Unlocked means anyone can move anything.** Players can drag any token, not just their own, until you lock the board.

### Where it fits with combat tracking

The Battle Map's strip is the only turn order your players see in GM/OS. HP for the whole fight, initiative numbers and conditions with full detail live in the GM Screen's **Combat** tab, which players don't see. The [initiative tracker spotlight](/blog/feature-spotlight-initiative-tracker) covers that side, and if your group already plays in a VTT, [using GM/OS alongside Roll20, Foundry or Owlbear Rodeo](/features/alongside-roll20-foundry-owlbear) explains how the two fit.

## The short version

Default to theater of the mind and reach for the grid when position becomes the question. When you do use a grid, do the setup before the players arrive and keep the rules for movement simple. For the rest of a first evening of play, see [The First Three Sessions](/blog/first-three-sessions-session-one).

Feature Spotlight: Live Battle Map · [Session Prep](/blog/feature-spotlight-session-prep) · [Linked World](/blog/feature-spotlight-linked-world) · [Relationship Map](/blog/feature-spotlight-relationship-map) · [Player View](/blog/feature-spotlight-player-view) · [Initiative Tracker](/blog/feature-spotlight-initiative-tracker)
