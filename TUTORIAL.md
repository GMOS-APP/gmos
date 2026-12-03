# GM-OS Tutorial

A step-by-step guide to using GM-OS for your tabletop RPG campaigns.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [The Campaign Dashboard](#the-campaign-dashboard)
3. [Building Your World (Entities)](#building-your-world-entities)
4. [Mapping Relationships](#mapping-relationships)
5. [Preparing a Session](#preparing-a-session)
6. [Running a Session](#running-a-session)
7. [After the Session (Debrief)](#after-the-session-debrief)
8. [Campaign Notes](#campaign-notes)
9. [Random Tables](#random-tables)
10. [The Campaign Map](#the-campaign-map)
11. [Campaign Timeline](#campaign-timeline)
12. [Player View](#player-view)
13. [Tips & Shortcuts](#tips--shortcuts)

---

## Getting Started

### Sign In

GM-OS uses Supabase Auth. From the landing page, click **Sign in** and choose **Continue with Google** or sign in with an email and password. All your data is private to your account.

### The Desktop

GM-OS is laid out like a small operating system:

- **Taskbar** (top) — a **Start** button, the current campaign's **mode badge** (**PREP** / **RUN** / **DEBRIEF**), the window strip, and a **system tray** and your **account menu** on the right.
- **Mode badge** — worked out from your sessions: **RUN** while a session is in progress, **DEBRIEF** while a played session is waiting for its debrief, otherwise **PREP**. Click it to open the matching session (the live one, the one awaiting debrief, or the next planned one).
- **System tray** — quick search, the **Manual**, a **window mode** toggle, quick tools (**Dice**, **Countdown**, **Names**, **Tables**), the **audio player**, the **notification center**, a **light/dark theme toggle**, and a clock. On phones the quick tools sit behind one **Tools** icon.
- **Account menu** — the avatar at the top right. It's the one place for your plan, **Account settings**, upgrading, and **Sign out**.
- **Sidebar** — your campaign navigation. Click the chevron (or the Start button) to **undock** it into a Start-menu dropdown; an icon docks it back to the left. Your preference is remembered.
- **Windows** — on desktop, each page opens as a movable, resizable window, and your layout is remembered per campaign. Turn **window mode** off (the tray window icon, or Settings → Preferences) for plain full-screen pages.
- **Command Palette** — press **⌘K / Ctrl+K** on any campaign page to search, create, jump to a page, or roll dice inline (type `2d6` and press Enter).

### The Home Screen

After you sign in you land on the home screen: a **Continue where you left off** card, your **Campaigns**, **Recent activity**, a **Get started** checklist, **What's new**, and **GM tips** from the blog.

### Take the Tour

The first time you open a campaign, a **"New here? Take a 30-second tour"** card appears. The tour spotlights each part of the interface — the Start button, the mode badge, the Command Palette, the system tray, your navigation, and Quick Capture. You can dismiss the card and relaunch the tour any time: press **?** and click **Take the interactive tour**, or open the Command Palette (**⌘K**) and type "tour".

### The Manual

The in-app Manual opens as a window on the campaign desktop. Use the **Manual** button in the tray, the Manual icon in the sidebar, the **?** overlay, or the Command Palette (**⌘K**, then type "manual"). Outside a campaign it opens as a full page.

### Music & Ambience

Open the **audio player** in the system tray and paste a YouTube link (an ambient track, a battle loop, a tavern playlist). It keeps playing as a tray app while you navigate and run the game.

### Create Your First Campaign

From the campaigns list, click **New Campaign** and fill in:

- **Game system** — D&D 5e (the default), Pathfinder 2e, Call of Cthulhu 7e, Blades in the Dark, Vampire: The Masquerade V5, Daggerheart, or Custom / Other
- **Campaign name** — your campaign title (required)
- **Background** — what led to now
- **Setting** — where and when; the world, region and tone
- **Hook** — the call to adventure that draws the party in

Everything except the name is optional. Click **Create** and you land on the new campaign's dashboard.

### Try the Demo First

New accounts get a demo campaign automatically. It's a fully-populated sample with entities, sessions, relationships, and prep notes you can explore before building your own. If you've deleted it, use **Import → Load Demo Campaign** on the campaigns list. **Import → Reset Demo Campaign** rebuilds it from scratch (it asks first, and discards any changes you made to it). The demo doesn't count toward the free plan's campaign limit.

### Plans

- **Free** — one fully-featured campaign of your own: every feature, including the Battle Map, Player View sharing and D&D Beyond import.
- **GM/OS+** — lifts the one-campaign limit. **Monthly** and **Yearly** start with a 14-day free trial. **Lifetime** is paid once and comes with a 14-day money-back guarantee.

Upgrade from the **GM/OS+** button or the account menu.

---

## The Campaign Dashboard

The dashboard is your at-a-glance campaign HQ. Click **Edit layout** to move and resize widgets, remove them, or **Add widget**; **Reset** restores the default layout. Each widget is independently useful:

| Widget | What it does |
|--------|-------------|
| **Next session** | Banner for your current session, with a button to open it |
| **Campaign brief** | The background, setting and hook from the New Campaign dialog (shows once you've written some) |
| **Party stats** | Passive scores for your player characters |
| **World entities** | A count per entity type, linking to each list, plus **Add New** |
| **Session calendar** | Calendar of your session dates |
| **Party inventory** | Item tracking (shows once you have Item entities) |
| **Active threads** | Lists your open plot arcs so you never lose the thread mid-campaign |
| **Quick actions** | Open the session, view the Relationship Map, add a world entity |
| **Share with players** | Turns the Player View share link on and off, and copies it |
| **Sessions list** | Your recent sessions and their status |

More widgets you can add on demand: **Scratchpad** (DM-only notes), **Dice roller**, **Timer**, **Weather**, **Rules reference**, **Recent entities**, and **Custom link**.

---

## Building Your World (Entities)

Entities are the core building block of GM-OS. Everything in your world — a villain, a haunted tavern, a cursed sword — is an entity.

### Entity Types

| Type | Use for |
|------|---------|
| **NPC** | Named characters the party interacts with (merchants, villains, allies) |
| **Player Character** | Your players' characters — import from D&D Beyond or fill manually |
| **Location** | Any place the party visits or knows about |
| **Faction** | Organizations, guilds, cults, governments |
| **Creature** | Monsters and combatants (has full stat block support) |
| **Item** | Notable gear, artifacts, quest items, MacGuffins |
| **Event** | World happenings tied to a date or trigger |
| **Encounter** | Pre-built combat or social challenges with linked creatures |
| **Shop** | Merchants and their inventory |
| **Lore** | Background facts, myths, histories, secrets |
| **Thread** | Active plot arcs and mysteries (great for linking to session Threads section) |
| **Deity** | Gods, patrons, cosmic forces with domains and portfolios |

### Creating an Entity

1. Click **All Entities** in the sidebar (or a specific type like **NPCs**)
2. Click **Add Entity** (top right), or **Add your first entry** if the list is empty
3. Choose **Create from scratch**, select the type, and fill in the fields
4. The **Summary** field is the most important — a 1-2 sentence description that helps you scan your world quickly

### D&D Beyond Import (Player Characters)

1. Go to **Player Characters** in the sidebar
2. Click **Add Entity** and choose **Import from D&D Beyond**
3. Enter a public D&D Beyond character ID (the character must be set to Public)
4. GM-OS fetches and maps the character's stats, abilities, and inventory automatically

### The Summary Field

Every entity has a Summary. Keep it punchy and useful:

- **Bad:** "An NPC"
- **Good:** "A disgraced knight hiding under a false name who secretly knows the location of the King's tomb"

A specific summary makes the entity easy to recognise in lists, quick-views and search.

---

## Mapping Relationships

The Relationship Map gives you a visual web of how your entities connect.

### Opening the Map

Click **Relationship Map** in the sidebar. All entities with relationships will appear as nodes in a force-directed graph.

### Creating a Relationship

1. On the Relationship Map, click **Add Relationship**
2. Pick the source and target entities
3. Choose a relationship type:

| Type | Example |
|------|---------|
| allied_with | The Thieves' Guild is allied_with the Harbor Master |
| enemy_of | The Paladin is enemy_of the Cult of the Undying |
| knows | The innkeeper knows the secret passage |
| member_of | Sera is member_of the Keeper's Order |
| employed_by | The spy is employed_by the Duke |
| located_in | The vault is located_in the Old Cathedral |
| owns | Lord Vance owns the docks |
| rivals | The two wizards are rivals |
| mentors | The archmage mentors the apprentice |
| betrayed_by | The captain was betrayed_by their lieutenant |

There are more: seeks, loves, hates, fears, owes, parent_of, sibling_of and married_to. You can also set a status (active, broken, secret, suspected, historical).

4. Add a **note** to capture the nuance of the relationship
5. Click **Save**

### Filtering the Map

Use the filter controls above the graph to focus on specific entity types or relationship types. This is especially useful mid-campaign when the web gets dense.

---

## Preparing a Session

Sessions have three tabs: **Prep**, **Run**, and **Debrief**. Start here before game night.

### Creating a Session

1. Click **Sessions** in the sidebar
2. Click **New Session**
3. Give it a title and session number

New Session offers three ways to start:

- **Lazy RPG Prep** — an 8-step guided prep (the Sly Flourish method)
- **Quick Wizard** — 4 steps: goals, opening, scenes
- **Manual** — a blank session

A session opens on the tab that fits it: **Run** while it's in progress, **Debrief** once it's been played, otherwise **Prep**.

### The 9-Section Prep Workflow

The Prep tab is structured around 9 sections. Work through them in order — each one feeds the next. You can also **Import Markdown**, **Export Markdown** or **Print** your prep from the top of the tab.

#### 1. Play Date
Set the date you're running. Used for the Session Calendar on the dashboard.

#### 2. Recap
Summarize what happened last session — the last major action, the most important discovery, and the cliffhanger where things ended.

#### 3. Strong Start
Draft a read-aloud opening scene. Something should already be in motion when the players arrive — a knock at the door, a fire on the horizon, an NPC who needs them *right now*.

#### 4. Events
World-level events that happen during this session *regardless of player action*. These are your timed triggers and environmental pressure:

- The city gates close at midnight
- The bounty hunters arrive at the inn by dawn
- The eclipse begins — the ritual can only happen now

Link event entities using the **+ Add** button, then add freeform notes for timing and context.

#### 5. Locations
Link the locations the party will visit tonight. Add a sensory detail note for each: one specific smell, sound, or quality of light that makes each place feel distinct when you describe it aloud.

#### 6. NPCs
Link the NPCs appearing tonight. For each, note their **immediate goal** (what do they want from this scene?) and a **roleplay quirk** (a consistent behavioral tell to keep their performance grounded).

#### 7. Encounters & Creatures
Link encounter and creature entities for combat and social challenges. Note quantities, brief context, and relevant DCs.

#### 8. Threads
Link the active plot threads and mysteries that are relevant tonight. Note the thread's current status, what players can learn tonight, and what to *withhold* for later.

#### 9. Rewards
List physical loot (items, currency, gear) and narrative boons (contacts, secrets, faction reputation) available this session.

---

## Running a Session

Click **Start Session** when game night starts. The mode badge switches to **RUN** and the session opens on the **Run** tab.

### The GM Screen

Starting a session opens the **GM Screen**, a full-screen panel with a session timer and an **End Session** button. Use the minimize button to get back to the page, and **Open GM Screen** on the Run tab to bring it back. It has three areas:

- **Session notes** (left) — capture notes during play
- **Prep, Entities and World** (center) — your prep notes, the entities linked to the session, and a search of your whole world
- **Combat, tools and party** (right) — the combat tracker and the party's resource tracking

### Quick Capture

The **+** button (floating, bottom-right corner) is available on every campaign page. Click it (or press **Alt/Option+N**) to jot a quick note or start creating an entity. Use this when something happens mid-combat and you don't want to navigate away.

### Command Palette

Press **Cmd/Ctrl+K** (or click the search icon in the tray) to open the Command Palette. Like the other keyboard shortcuts, it works on campaign pages. It searches all entities in the current campaign by name, offers quick **Create** and **Go to** actions, and rolls dice inline (type `2d6` and press Enter). Use it to pull up an NPC stat block or location detail when players go somewhere unexpected — without leaving the Run tab.

---

## After the Session (Debrief)

Click **End Session** when you're done. The badge switches to **DEBRIEF** and the session opens on its **Debrief** tab.

The **Debrief** tab captures:
- **Session Summary** — what actually happened
- **Key Events** — the moments that mattered
- **Your live notes** — the notes you captured during play
- **Next Session Primer** — a few lines for next time, which feed the next session's Recap

Click **Save Debrief** to finish; the badge returns to **PREP**.

---

## Campaign Notes

**Notes** (in the sidebar) is your campaign notebook — a single place for ideas, reminders, clues, and reveals.

### Writing a Note

Use the composer at the top of the page:

1. Type your note. Use **@** to link any world entity (it becomes a clickable mention).
2. Tag it (Combat, Clue, NPC, Item, Plot, Important) so you can filter later.
3. Choose where it lives: **Campaign note** (the default — not tied to any session) or link it to a specific session.
4. Press **⌘/Ctrl+Enter** or the send button to save.

Notes you capture mid-session (the GM Screen's Quick Notes, or the **+** Quick Capture button) also show up here, grouped under their session.

### Organizing Notes

- **Pin** the notes that matter most — they float to a **Pinned** band at the top, across every session.
- **Mark done** (the check) when a note is handled — it dims and strikes through, and you can **Hide done** to clear the clutter. Reopen it any time.
- **Edit** a note's text and tags inline, or delete it.
- **Search** across every note, and filter by tag.

Notes are grouped **Pinned → Campaign → by session** (newest first), so the page reads as a running log of your campaign.

---

## Random Tables

Random tables are great for improvising on the fly — wandering encounters, NPC names, weather, rumors.

### Creating a Table

1. Click **Random Tables** in the sidebar
2. Click **New Table**
3. Add a title and description
4. Add options — each option can have a weight (higher weight = more likely to roll)

### Rolling a Table

Open any table and click **Roll**. The result is highlighted. Roll again for a new result.

### Table Scope

Tables belong to the campaign they're created in. To reuse a table across campaigns, export/import campaigns (the tables are included in the export).

---

## The Campaign Map

### Setting Up

1. Click **Campaign Map** in the sidebar
2. Click **New Map** and upload an image or paste an image link (a region map, dungeon map, city plan, etc.), or browse **Dyson Logos** maps
3. The **Battle Map** (also in the sidebar) is a separate real-time token map for combat. It's in alpha and still rough in places.

### Pinning Locations

Once a map image is uploaded, switch to edit mode and click to place a pin. Search for a Location entity to attach to that pin. The pin displays the entity name.

### Using Pins

Click any pin to open a quick preview of the linked entity — name, summary, and a link to the full entity detail. Useful mid-session to quickly check what the party knows about a place.

---

## Campaign Timeline

Click **Timeline** in the sidebar to see a visual history of all sessions in chronological order. Each session appears as a node with its date, title, and status.

Use the Timeline to:
- Orient yourself before planning a new session ("where are we in the story?")
- Show players the arc of the campaign
- Spot gaps between sessions where time has passed in-world

---

## Player View

The Player View is a read-only, player-safe version of your campaign data.

### What Players Can See

Every entity has a **visibility** setting: **GM Only** (the default), **Players Know**, **Players Suspect** (shown as a rumor), or **False Info**. Entities set to Players Know or Players Suspect appear in the Player View.

To change an entity's visibility:
1. Open the entity detail page
2. Edit it and change **Visibility**
3. Save

### Sharing with Your Party

Turn on **Share with Players** on the dashboard (or Player View in the sidebar), then copy the share link and send it to your players. They don't need a GM-OS account to view it. Sharing is included in the Free plan.

---

## Tips & Shortcuts

| Action | How |
|--------|-----|
| **Command Palette** (search / create / go to / roll dice) | **Cmd/Ctrl+K**, or click the tray search icon |
| **Quick-create menu** | **Alt/Option+N** |
| **Keyboard shortcuts help** | Press **?** |
| **Close any palette / menu / overlay** | Press **Esc** |
| **Take the interactive tour** | Press **?** → "Take the interactive tour", or **⌘K** → "tour" |
| **Quick note from any campaign page** | Click the **+** button (bottom-right floating button) |
| **Open the Manual** | Tray Manual button, sidebar Manual icon, **?** overlay, or **⌘K** → "manual" |
| **Roll dice / countdown / names / tables** | Click the matching icon in the system tray |
| **Dock / undock the sidebar** | Click the chevron on the sidebar, or the **Start** button |
| **Open entity quick-view** | @mention an entity in any text field — click the mention to preview |
| **Switch light / dark theme** | Click the theme toggle in the system tray |
| **Play music** | Open the audio player in the tray and paste a YouTube link |

> The keyboard shortcuts (**⌘K / Ctrl+K**, **Alt/Option+N**, **?**) only work on campaign pages, not on the campaign list or account pages. They are suppressed while you're typing in a text field (except the palette toggle), so they won't fire mid-sentence. You can turn them off in Settings → Preferences.

### Workflow Tips

- **Fill the Summary field first.** A good summary is worth more than filling out every other field.
- **Create entities before prepping sessions.** The Prep tab's entity pickers search your existing entities.
- **Link everything.** Relationships, session entity links, map pins — the more connected your data is, the more useful the Relationship Map becomes.
- **Write debrief notes right after the session.** Memory fades fast. Even a few bullet points make next session's recap easier.
- **Use Threads as your plot tracker.** Create a Thread entity for each active mystery or quest arc, then link it in every session's Threads section. The Active Threads widget on the dashboard surfaces them automatically.
