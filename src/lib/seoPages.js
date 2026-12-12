// Shared content + metadata for the SEO landing pages (comparison + feature).
// Plain data only (no JSX, no browser APIs) so it can be imported by BOTH the
// Vite app (ComparisonPage/FeaturePage render from it) and the Node build-time
// prerender script (scripts/prerender-marketing.mjs bakes <title>/meta/JSON-LD).
//
// Keep copy honest and specific — Google penalises thin "doorway" pages, and the
// competitor-strength sections build trust. Every claim maps to a real feature.

import {
  PAID_TIERS, FREE_TIER, TRIAL_DAYS, LIFETIME_GUARANTEE_DAYS, BETA_PRICING_NOTE, RISK_REVERSAL, PLUS_BENEFITS,
} from './plans.js';

export const SITE = 'https://gmos.app';
export const DEFAULT_OG_IMAGE = `${SITE}/og.png`;
export const DEFAULT_OG_ALT = 'GM/OS wordmark on a dark background, with the line "A dedicated space for Game Masters" and the words Prep, NPCs, Sessions, Maps and Dice.';

// Per-page share images (1200x630 JPEG in public/og/, made by scripts/make-og-images.mjs).
export const ogImage = (name) => `${SITE}/og/${name}.jpg`;

// GM/OS's own plans, for feature and comparison pages and their FAQs. No prices here while GM/OS is in
// beta (the owner's rule): prices appear only in the price lists (/pricing, the homepage) and at checkout.
export const PRICING_BLURB = 'GM/OS is free for one campaign with every GM tool (no credit card). GM/OS+ adds unlimited campaigns and Ask D20, the AI co-GM, on a monthly, yearly or one-time lifetime plan. See the pricing page for current prices.';

// Hub-page metadata (shared by the hub components and the build prerender).
export const COMPARE_HUB = {
  path: '/compare',
  title: 'GM/OS vs Other Campaign Managers | Compare',
  description: 'See how GM/OS compares to other TTRPG campaign managers — World Anvil, Kanka, LegendKeeper, Notion, and Obsidian — for D&D 5e and any tabletop RPG. Free to start.',
  h1: 'How GM/OS compares',
  lede: 'Shopping for a TTRPG campaign manager? Here is an honest look at how GM/OS stacks up against the popular worldbuilding and dungeon master tools — built for D&D 5e and any tabletop RPG, and including where each rival is the better pick.',
  genericIntro: 'Most tools are a wiki you fill in before the game. GM/OS is built to run the game too.',
  image: ogImage('compare'),
  imageAlt: 'GM/OS compared with other campaign managers: the page title over a GM/OS screenshot.',
};
export const FEATURES_HUB = {
  path: '/features',
  title: 'Dungeon Master Tools & Features | GM/OS',
  description: 'Every tool GM/OS gives a game master: an initiative tracker, a live battle map, a relationship map, guided session prep, an online DM screen, NPC tracking, and a player view. Free to start.',
  h1: 'Game master tools, all in one place',
  lede: 'GM/OS bundles the dungeon master tools you would otherwise juggle across half a dozen tabs — worldbuilding, prep, and everything you need at the table.',
  image: ogImage('features'),
  imageAlt: 'GM/OS dungeon master tools: the page title over a GM/OS screenshot.',
};

// Public pages whose text lives in their own React page. They are prerendered
// to their own HTML (title, description, canonical, share tags) so the SPA
// catch-all no longer has to stand in for them with the homepage's tags.
export const PRICING_PAGE = {
  path: '/pricing',
  title: 'GM/OS Pricing: Free Plan, Monthly, Yearly and Lifetime',
  description: 'GM/OS is free for one campaign with every GM tool. GM/OS+ adds unlimited campaigns and Ask D20, the AI co-GM, on a monthly, yearly or lifetime plan. See every price and what each plan includes.',
  image: ogImage('pricing'),
  imageAlt: 'GM/OS pricing: the page title over a GM/OS screenshot.',
};
export const STATIC_PAGES = [
  {
    path: '/About',
    title: 'About GM/OS: a Game Master Operating System | GM/OS',
    description: 'What GM/OS is, who makes it, and the credits behind it: the Lazy GM method from Sly Flourish, the D&D 5e SRD, and Dyson Logos maps.',
    h1: 'About GM/OS',
  },
  {
    path: '/Help',
    title: 'GM/OS User Manual: How to Use GM/OS | GM/OS',
    description: 'The GM/OS user manual: building your world, prepping and running sessions, the battle map, sharing a player view, Ask D20 and managing your account.',
    h1: 'How to use GM/OS',
  },
  {
    path: '/Terms',
    title: 'Terms of Service | GM/OS',
    description: 'The terms for using GM/OS, including billing, your content, acceptable use and the third-party material credited in the app.',
    h1: 'Terms of Service',
  },
  {
    path: '/PrivacyPolicy',
    title: 'Privacy Policy | GM/OS',
    description: 'How GM/OS collects, uses and protects your data, and how to export or delete it.',
    h1: 'Privacy Policy',
  },
];
export const getStaticPage = (path) => STATIC_PAGES.find((p) => p.path === path);

export const BLOG_INDEX = {
  path: '/blog',
  title: 'Field notes — GM tips & deep dives | GM/OS',
  description: 'GM tips, prep methods, and feature deep-dives for running better tabletop RPG sessions, from the team behind GM/OS.',
};
export const BLOG_LD = {
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: 'GM/OS Field notes',
  description: BLOG_INDEX.description,
  url: `${SITE}/blog`,
  publisher: { '@type': 'Organization', name: 'GM/OS', url: SITE },
};

// Homepage ("/"): shown to signed-out visitors by LandingPage, prerendered into
// dist/index.html with the same tags and structured data.
export const HOME_PAGE = {
  path: '/',
  title: 'GM/OS — TTRPG & D&D Campaign Manager | Game Master OS',
  description: 'GM/OS is a TTRPG campaign manager and dungeon master toolkit — built for D&D 5e and any tabletop RPG: worldbuilding, guided session prep, a live battle map, initiative, dice, and a player view you control. Free to start.',
  h1: 'Prep less. Run better.',
  lede: "A TTRPG campaign manager and a full set of dungeon master tools in one — built for D&D 5e and any tabletop RPG. Unlike a wiki or a stack of docs, it's built for the table.",
};

// The homepage's Ask D20 section (LandingPage and its prerendered HTML).
export const HOME_D20 = {
  title: 'Ask D20',
  lede: "D20, the GM/OS mascot, is also your co-GM on GM/OS+. D20 knows your campaign's NPCs, places and sessions. Ask while you prep or mid-session, pick the idea you like and keep playing. D20 suggests; you decide.",
  items: [
    { title: 'NPCs on the fly', body: 'A name, a look and a hook that fit where the party is. One click adds the NPC to your campaign.' },
    { title: 'Random encounters', body: 'Built for your campaign and your system: CR in D&D 5e, creature levels in Pathfinder 2e.' },
    { title: 'Hooks, names and openings', body: 'Three short options at a time, including a strong start on the Prep tab. Pick one, or none.' },
    { title: 'Debrief drafts', body: 'After a session, D20 drafts the recap and the changes to your world. Apply them with a click, or undo.' },
  ],
  fine: "GM/OS+ only · opt-in · nothing is saved until you click · runs on Anthropic's Claude · 300 asks a month",
};

export const HOME_FAQ = [
  { id: 'free', q: 'Is the free plan really free?', a: 'Yes. Free gives you one campaign with every GM tool (prep, world, maps, initiative, the battle map and the player view), no limits within it, and no credit card to start.' },
  { id: 'systems', q: 'Which game systems does it support?', a: "It's built around D&D 5e and the Lazy GM prep method, but the world, notes, maps, and player-view tools are system-agnostic — they work for most tabletop RPGs." },
  { id: 'players', q: 'Do my players need an account?', a: 'No. The Player View is a private share link — your players just open it in a browser. Only you (the GM) need an account.' },
  { id: 'trial', q: 'Is there a free trial?', a: `Yes. Monthly and Yearly start with ${TRIAL_DAYS} days free (one trial per customer). We take a card at checkout and only charge it when the trial ends; cancel before then and you pay nothing. Lifetime has a ${LIFETIME_GUARANTEE_DAYS}-day money-back guarantee.` },
  { id: 'cancel', q: 'Can I cancel anytime?', a: 'Yes. Manage or cancel your plan from your account in a click. Monthly and yearly plans stay active until the end of the period you paid for.' },
  { id: 'data', q: 'Is my data mine to keep?', a: 'Always. You can export a complete backup of any campaign to a file at any time, and import it back whenever you like.' },
  { id: 'plans', q: "What's the difference between the plans?", a: 'Every plan has every GM tool. Free covers one campaign. GM/OS+ (Monthly, Yearly or Lifetime) removes the campaign limit and adds Ask D20, the AI co-GM. Lifetime is a one-time payment for all of it, forever.' },
  { id: 'd20', q: 'What is Ask D20?', a: "D20, the GM/OS mascot, doubles as an AI co-GM on GM/OS+. Ask for an NPC on the fly, a random encounter, plot hooks or names, and the answer fits your campaign. D20 suggests; nothing is added unless you click. It's opt-in and runs on Anthropic's Claude, with a fair-use allowance of 300 asks a month. Every ask costs real money to run, which is why it's the one part of GM/OS that's paid." },
];
export const PRICING_FAQ = HOME_FAQ.filter((f) => ['free', 'trial', 'cancel', 'plans', 'd20', 'data'].includes(f.id));

// Structured data. Organization + WebSite give search engines the brand name and
// a square logo; SoftwareApplication carries the offers (built from plans.js).
export const ORGANIZATION_LD = {
  '@context': 'https://schema.org', '@type': 'Organization',
  name: 'GM/OS', url: `${SITE}/`, logo: `${SITE}/icon-512.png`,
};
export const WEBSITE_LD = {
  '@context': 'https://schema.org', '@type': 'WebSite',
  name: 'GM/OS', url: `${SITE}/`,
};
export const SOFTWARE_LD = {
  '@context': 'https://schema.org', '@type': 'SoftwareApplication',
  name: 'GM/OS',
  alternateName: ['Game Master Operating System', 'GM OS', 'DM OS'],
  applicationCategory: 'GameApplication',
  operatingSystem: 'Web',
  url: `${SITE}/`,
  description: 'GM/OS is a TTRPG campaign manager and dungeon master toolkit — built for D&D 5e and any tabletop RPG: worldbuilding, guided session prep, a live battle map, an initiative tracker, dice, a relationship map, and a player view you control.',
  offers: [FREE_TIER, ...PAID_TIERS].map((t) => ({
    '@type': 'Offer', price: t.price.replace('$', ''), priceCurrency: 'USD', name: t.name,
  })),
};
export const faqLd = (faq) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
export const breadcrumbLd = (crumbs) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })),
});
export const homeJsonLd = () => [SOFTWARE_LD, ORGANIZATION_LD, WEBSITE_LD, faqLd(HOME_FAQ)];

// What the pricing page shows (all from plans.js).
export const PRICING_COPY = {
  tiers: [FREE_TIER, ...PAID_TIERS],
  benefits: PLUS_BENEFITS,
  betaNote: BETA_PRICING_NOTE,
  riskReversal: RISK_REVERSAL,
  h1: 'Pricing: free to start, GM/OS+ when you need more',
  intro: 'Every GM tool is on every plan. Free covers one campaign with no card. GM/OS+ lifts the campaign limit and adds Ask D20, the AI co-GM, because each ask has a real running cost.',
};

// Generic "GM/OS vs Others" comparison — a category-level table for the compare
// hub that does not single out one competitor. Rows describe how GM/OS differs
// from typical campaign managers / worldbuilding wikis as a whole.
export const GENERIC_COMPARISON = {
  competitorLabel: 'Typical tools',
  rows: [
    { feature: 'Worldbuilding wiki (NPCs, locations, lore)', gmos: 'Yes — 12 linked entity types', others: 'Usually' },
    { feature: 'System-agnostic (any tabletop RPG)', gmos: 'Yes — D&D 5e + custom types', others: 'Often D&D-only' },
    { feature: 'Guided session prep', gmos: 'Yes — Lazy GM method', others: 'Rarely' },
    { feature: 'Initiative / combat tracker', gmos: 'Built in', others: 'Separate tool' },
    { feature: 'Live shared battle map (VTT)', gmos: 'Built in — real-time', others: 'Separate VTT' },
    { feature: 'Dice at the table', gmos: 'Built in', others: 'Separate tool' },
    { feature: 'Player view with secrets hidden', gmos: 'Yes — per-entity control', others: 'Limited' },
    { feature: 'Focus', gmos: 'Prepping and running sessions', others: 'Mostly a wiki' },
    { feature: 'Free plan', gmos: 'Yes — 1 full campaign', others: 'Varies' },
    { feature: 'Lifetime option', gmos: 'Yes — pay once', others: 'Rare' },
  ],
};

// ---------------------------------------------------------------------------
// Comparison / "alternative to" pages — highest purchase intent.
// ---------------------------------------------------------------------------
export const COMPARISONS = [
  {
    slug: 'world-anvil-alternative',
    competitor: 'World Anvil',
    metaTitle: 'A World Anvil Alternative for Running Sessions | GM/OS',
    metaDescription:
      'Looking for a World Anvil alternative? GM/OS is a faster, table-first TTRPG campaign manager (D&D 5e and beyond) — worldbuilding plus a live battle map, initiative, dice, and a player view. Free to start.',
    h1: 'The World Anvil alternative built for the table',
    intro:
      "World Anvil is a deep worldbuilding and publishing suite — and that depth is also its reputation for a steep, button-heavy interface. GM/OS takes the opposite stance: keep your world organised, but put the tools you actually use while running a session one keystroke away. If you want less setup and more play, GM/OS is the World Anvil alternative to try.",
    rows: [
      { feature: 'Worldbuilding wiki (NPCs, locations, lore)', gmos: 'Yes — 12 linked entity types', competitor: 'Yes — very deep' },
      { feature: 'Guided session prep', gmos: 'Yes — Lazy GM 8-step method', competitor: 'Limited' },
      { feature: 'Initiative / combat tracker', gmos: 'Yes — live HP and conditions', competitor: 'Basic' },
      { feature: 'Live shared battle map (VTT)', gmos: 'Yes — real-time, no player account', competitor: 'No' },
      { feature: 'Player-facing view you control', gmos: 'Yes — per-entity visibility', competitor: 'Yes' },
      { feature: 'Interface', gmos: 'Focused desktop-style OS', competitor: 'Powerful but complex' },
      { feature: 'Free plan', gmos: 'Yes — 1 full campaign', competitor: 'Yes — limited' },
      { feature: 'Lifetime option', gmos: 'Yes — pay once', competitor: 'Yes' },
    ],
    gmosWins: [
      'Everything you need at the table — initiative, dice, a GM screen, and a live battle map — not just a wiki.',
      'A clean, fast, desktop-style workspace instead of dozens of nested settings panels.',
      'Guided prep based on the Lazy GM method, so a session comes together in minutes.',
      'Real-time battle map your players join from a browser link — no account, no install.',
    ],
    competitorWins: [
      'Unmatched worldbuilding depth, article templates, and timelines for lore-heavy settings.',
      'A huge, active community with worlds to explore and monthly worldbuilding events.',
      'Built-in novel-writing tools if you publish fiction alongside your campaign.',
    ],
    bestFor:
      'Choose GM/OS if your priority is prepping and running sessions with less friction. Choose World Anvil if exhaustive worldbuilding and publishing is the main event.',
  },
  {
    slug: 'kanka-alternative',
    competitor: 'Kanka',
    metaTitle: 'A Kanka Alternative with Battle Map & Prep | GM/OS',
    metaDescription:
      'A Kanka alternative that goes beyond the wiki: GM/OS adds guided session prep, an initiative tracker, a live battle map, and a player view — in a clean desktop-style workspace. Free to start.',
    h1: 'The Kanka alternative for prepping and running sessions',
    intro:
      "Kanka is a beloved, community-driven campaign wiki with excellent entity linking. GM/OS covers that same worldbuilding ground — NPCs, locations, factions, and the relationships between them — then adds the run-the-session layer Kanka leaves to other tools: a guided prep flow, an initiative tracker, inline dice, a GM screen, and a real-time battle map.",
    rows: [
      { feature: 'Campaign wiki + entity linking', gmos: 'Yes — mentions auto-link', competitor: 'Yes — excellent' },
      { feature: 'Relationship map', gmos: 'Yes — force-directed graph', competitor: 'Yes' },
      { feature: 'Guided session prep', gmos: 'Yes — Lazy GM method', competitor: 'No' },
      { feature: 'Initiative / combat tracker', gmos: 'Yes — live HP + conditions', competitor: 'No' },
      { feature: 'Live shared battle map (VTT)', gmos: 'Yes — real-time', competitor: 'No' },
      { feature: 'Player-facing view', gmos: 'Yes — you choose what shows', competitor: 'Limited' },
      { feature: 'Free plan', gmos: 'Yes — 1 full campaign', competitor: 'Yes — generous' },
      { feature: 'System-agnostic', gmos: 'Yes — D&D 5e + custom types', competitor: 'Yes' },
    ],
    gmosWins: [
      'At-the-table tools Kanka does not include: initiative, dice, GM screen, and a live battle map.',
      'A guided prep structure so you walk into a session ready, not staring at a blank wiki page.',
      'A desktop-style workspace with a ⌘K command palette to jump anywhere instantly.',
    ],
    competitorWins: [
      'A very generous free tier and a large, established community.',
      'Extremely flexible entity linking and custom relations, refined over years.',
      'Multi-language support and an open, self-host-friendly ethos.',
    ],
    bestFor:
      'Choose GM/OS if you want your world and your session-running tools in one app. Choose Kanka if a deep, free, community-driven wiki is all you need.',
  },
  {
    slug: 'legendkeeper-alternative',
    competitor: 'LegendKeeper',
    metaTitle: 'A LegendKeeper Alternative with a Free Plan | GM/OS',
    metaDescription:
      'A LegendKeeper alternative with a free plan and tools for running the game: GM/OS adds an initiative tracker, a live battle map, guided prep, and dice to fast worldbuilding. Free to start.',
    h1: 'The LegendKeeper alternative that runs the session too',
    intro:
      "LegendKeeper is a fast, polished worldbuilding tool with beautiful nested maps. GM/OS is just as focused on speed, and it starts free — then it carries you past worldbuilding into actually running the session: guided prep, initiative, dice, a GM screen, and a live, shared battle map your players can see in real time.",
    rows: [
      { feature: 'Fast worldbuilding wiki', gmos: 'Yes', competitor: 'Yes — very fast' },
      { feature: 'Interactive location maps', gmos: 'Yes — pins + Dyson Logos import', competitor: 'Yes — nested maps' },
      { feature: 'Guided session prep', gmos: 'Yes — Lazy GM method', competitor: 'No' },
      { feature: 'Initiative / combat tracker', gmos: 'Yes', competitor: 'No' },
      { feature: 'Live shared battle map (VTT)', gmos: 'Yes — real-time tokens + fog', competitor: 'No' },
      { feature: 'Player-facing view', gmos: 'Yes — per-entity control', competitor: 'Yes — share pages' },
      { feature: 'Free plan', gmos: 'Yes — 1 full campaign', competitor: 'Trial only' },
      { feature: 'Lifetime option', gmos: 'Yes — pay once', competitor: 'No' },
    ],
    gmosWins: [
      'A genuinely free plan — one full campaign, every GM tool, no credit card.',
      'Tools for running combat and encounters, not just building the world beforehand.',
      'A real-time battle map with tokens, fog of war, and a ruler that players join by link.',
      'A one-time lifetime purchase if you would rather not subscribe.',
    ],
    competitorWins: [
      'Exceptionally smooth, deeply nested interactive maps.',
      'A refined, distraction-free writing and worldbuilding experience.',
      'Real-time collaborative editing for co-GM worldbuilding.',
    ],
    bestFor:
      'Choose GM/OS if you want to prep and run for free, with combat and a battle map included. Choose LegendKeeper if map-first worldbuilding is your whole workflow.',
  },
  {
    slug: 'notion-for-dnd-alternative',
    competitor: 'Notion',
    metaTitle: 'A Notion Alternative Built for D&D DMs | GM/OS',
    metaDescription:
      'Using Notion for D&D? GM/OS is a purpose-built alternative — no template setup. Get NPCs, guided prep, an initiative tracker, a live battle map, dice, and a player view out of the box. Free to start.',
    h1: 'A Notion-for-D&D alternative, with the game tools built in',
    intro:
      "Plenty of DMs run their campaign in Notion — and then spend hours wiring up templates, databases, and relations that still can't roll a die or track initiative. GM/OS gives you all that structure on day one, purpose-built for tabletop RPGs, plus the things a general note tool never will: dice, an initiative tracker, a GM screen, a live battle map, and a player-safe share view.",
    rows: [
      { feature: 'Setup required', gmos: 'None — ready to use', competitor: 'Build your own templates' },
      { feature: 'Purpose-built entity types', gmos: 'Yes — NPCs, locations, factions…', competitor: 'DIY databases' },
      { feature: 'Guided session prep', gmos: 'Yes — Lazy GM method', competitor: 'DIY' },
      { feature: 'Initiative / dice', gmos: 'Yes — built in', competitor: 'No' },
      { feature: 'Live battle map (VTT)', gmos: 'Yes', competitor: 'No' },
      { feature: 'Player-facing view with secrets hidden', gmos: 'Yes — per-entity visibility', competitor: 'Manual share, all-or-nothing' },
      { feature: 'D&D 5e SRD content', gmos: 'Yes — stat blocks & rules', competitor: 'No' },
      { feature: 'Free plan', gmos: 'Yes — 1 full campaign', competitor: 'Yes' },
    ],
    gmosWins: [
      'Zero template-building — the campaign structure is already there and designed for GMs.',
      'Actual game tools: dice, initiative, a GM screen, and a real-time battle map.',
      'A player view that reveals only what you mark visible, so prep and secrets stay hidden.',
      'Bundled D&D 5e SRD stat blocks and rules for quick reference at the table.',
    ],
    competitorWins: [
      'Endless general-purpose flexibility for anything beyond your campaign.',
      "Free, and you may already live in it for the rest of your life's notes.",
      'A massive marketplace of community templates.',
    ],
    bestFor:
      'Choose GM/OS if you want a tool that already knows it is for running RPGs. Choose Notion if you love building your own system and only need notes.',
  },
  {
    slug: 'obsidian-for-dnd-alternative',
    competitor: 'Obsidian',
    metaTitle: 'An Obsidian Alternative for Dungeon Masters | GM/OS',
    metaDescription:
      'An Obsidian-for-D&D alternative with no plugin tinkering: GM/OS gives DMs linked NPCs, guided prep, an initiative tracker, a live battle map, and a shareable player view out of the box. Free to start.',
    h1: 'An Obsidian-for-D&D alternative — without the plugin tinkering',
    intro:
      "Obsidian is a superb local, markdown-first notes app, and with the right plugins it can manage a campaign. GM/OS is for GMs who would rather not assemble and maintain that plugin stack. You get the linked-notes feeling — mention an NPC anywhere and it connects — plus a relationship graph, guided prep, an initiative tracker, and a live battle map, all working the moment you sign in.",
    rows: [
      { feature: 'Linked notes / backlinks', gmos: 'Yes — @-mentions auto-link', competitor: 'Yes — core strength' },
      { feature: 'Relationship graph', gmos: 'Yes — built for characters & factions', competitor: 'Yes — generic graph' },
      { feature: 'Setup / plugins', gmos: 'None — works instantly', competitor: 'Install & configure plugins' },
      { feature: 'Guided session prep', gmos: 'Yes — Lazy GM method', competitor: 'Plugin-dependent' },
      { feature: 'Initiative / dice', gmos: 'Yes — built in', competitor: 'Plugin-dependent' },
      { feature: 'Live battle map (VTT)', gmos: 'Yes — real-time', competitor: 'No' },
      { feature: 'Share a player view', gmos: 'Yes — one link, secrets hidden', competitor: 'Requires Publish + manual' },
      { feature: 'Works on any device browser', gmos: 'Yes — nothing to install', competitor: 'Desktop app + sync' },
    ],
    gmosWins: [
      'No plugin hunting or config — the campaign tools are built and maintained for you.',
      'A relationship graph tuned to characters, factions, and plot threads, not generic notes.',
      'Run the game: initiative, dice, a GM screen, and a live shared battle map.',
      'Share a controlled player view with a single link — no publishing pipeline.',
    ],
    competitorWins: [
      'Your notes are local markdown files you fully own and can keep forever, offline.',
      'A vast plugin ecosystem to bend it into anything.',
      'Completely free for personal use.',
    ],
    bestFor:
      'Choose GM/OS if you want a ready-made GM toolkit with table tools included. Choose Obsidian if local files and total DIY control matter most.',
  },
];

// ---------------------------------------------------------------------------
// Feature landing pages — winnable long-tail, one keyword theme each.
// ---------------------------------------------------------------------------
export const FEATURE_PAGES = [
  {
    slug: 'initiative-tracker',
    metaTitle: 'D&D Initiative Tracker & Combat Manager | GM/OS',
    metaDescription:
      'A fast D&D initiative tracker built into your campaign: track turn order, HP and conditions for the PCs, NPCs and creatures you already made, beside your notes and battle map. Free to start.',
    h1: 'A D&D initiative tracker that lives with your campaign',
    intro:
      "Most initiative trackers are a blank list you re-type every fight. GM/OS keeps combat connected to your world: pull creatures and NPCs you have already statted, track initiative, HP, and conditions in one place, and see at a glance which rows are PCs, NPCs or monsters. Because it is part of your campaign, the monsters, the map, and the notes are all right there.",
    bullets: [
      { title: 'HP & conditions', body: 'Adjust hit points and add conditions on any combatant, round by round, right in the GM Screen: the 5e list, or the Pathfinder 2e conditions with their values.' },
      { title: 'Readable at a glance', body: 'Rows are tinted by kind (PC, NPC, creature) so a crowded initiative order stays readable mid-fight.' },
      { title: 'Pulls from your world', body: 'Add creatures and NPCs you have already created — no re-entering stat blocks for every encounter. An encounter page rolls d20 + Dex (or Perception in Pathfinder 2e) and keeps the fight if you reload.' },
      { title: 'Turn order on the battle map', body: 'Running a fight on the shared battle map? Its live turn order, sorted by the initiative you give each token, shows players who is up next.' },
    ],
    related: ['battle-map', 'dm-screen', 'session-prep'],
  },
  {
    slug: 'battle-map',
    metaTitle: 'Free Online Battle Map & VTT for D&D | GM/OS',
    metaDescription:
      'A free, real-time online battle map for tabletop RPGs: drop and move tokens with HP and conditions, fog of war, a ruler and ping — players join from a browser link, no account or install. Free to start.',
    h1: 'A live online battle map your players join by link',
    intro:
      "Run the tactical moments without leaving your campaign. GM/OS includes a real-time battle map — place and move tokens, track HP and conditions, hide the unexplored with fog of war, and measure with a ruler and ping. Your players open a single browser link and see every move instantly. No accounts, no installs, no separate VTT to wrangle.",
    bullets: [
      { title: 'Real-time tokens', body: 'Place, move, and resize tokens with HP and condition markers; every player sees updates live, and monster HP stays hidden unless you choose to show it.' },
      { title: 'Fog of war', body: 'Reveal the map as the party explores and keep what is ahead hidden until they get there.' },
      { title: 'Ruler & ping', body: 'Measure in squares and feet with your diagonal rule (5 ft, or alternating 5/10 ft), and ping a spot to point everyone at it. Players can measure too.' },
      { title: 'No player account needed', body: 'Share one link and players join in a browser — nothing to download or sign up for.' },
    ],
    related: ['initiative-tracker', 'player-view', 'dm-screen'],
  },
  {
    slug: 'relationship-map',
    metaTitle: 'TTRPG Relationship Map & NPC Web | GM/OS',
    metaDescription:
      'Visualize how your NPCs, factions, and plot threads connect with an interactive TTRPG relationship map. Click any node to jump to that character. Part of the GM/OS campaign manager — free to start.',
    h1: 'A relationship map for your NPCs, factions, and threads',
    intro:
      "Campaigns live in the connections — who serves whom, which faction hates which, and the threads tying it together. GM/OS draws it all as an interactive, force-directed relationship map. Allies, rivals, faction ties, and plot threads become a graph you can read at a glance, and clicking any node jumps straight to that character or place.",
    bullets: [
      { title: 'Force-directed graph', body: 'Every connection in your world laid out visually — no manual chart-drawing.' },
      { title: 'Click through to entities', body: 'Select any node to open that NPC, faction, or location and keep working.' },
      { title: 'Factions & threads included', body: 'Not just characters — model organizations and the plot threads that bind them.' },
      { title: 'Always up to date', body: 'The map is generated from your world, so it reflects relationships as you add them.' },
    ],
    related: ['npc-tracker', 'session-prep', 'player-view'],
  },
  {
    slug: 'dm-screen',
    metaTitle: 'Online DM Screen for Running Sessions | GM/OS',
    metaDescription:
      'A distraction-free online DM screen: your notes, initiative, dice, and quick reference in one fullscreen view for running the game. Part of the GM/OS game master toolkit — free to start.',
    h1: 'An online DM screen for running the game',
    intro:
      "When the session is live you do not want to hunt through tabs. GM/OS gives you a fullscreen, distraction-free DM screen that pulls together the things you reach for while running: your session notes, your prep, a search of your world, the combat tracker, dice and the party's stats — so you stay present at the table instead of clicking around.",
    bullets: [
      { title: 'Everything in one view', body: 'Notes, prep, combat and dice together in a focused screen made for mid-session use.' },
      { title: 'Inline dice', body: 'Roll from the screen or the ⌘K command palette without breaking focus.' },
      { title: 'Notes that link to your world', body: 'Jot as you go and mention any NPC or location to link it instantly.' },
      { title: 'Prep, Run, Debrief', body: 'The whole app follows where you are in the session cycle: before, during, and after the game.' },
    ],
    related: ['initiative-tracker', 'session-prep', 'battle-map'],
  },
  {
    slug: 'session-prep',
    metaTitle: 'D&D Session Prep Tool & Planner | GM/OS',
    metaDescription:
      'A guided D&D session prep tool based on the Lazy GM method: strong start, scenes, secrets, NPCs, monsters, and rewards — saved to the session and ready at the table. Free to start.',
    h1: 'Guided D&D session prep, the Lazy way',
    intro:
      "Great sessions do not need great piles of prep — they need the right prep. GM/OS walks you through the Lazy GM method by Michael E. Shea of Sly Flourish (from the Lazy GM's Resource Document, CC BY 4.0) step by step: review the characters, write a strong start, sketch potential scenes, seed secrets and clues, note fantastic locations, line up key NPCs and relevant monsters, and set rewards. It all saves to the session and is right there when you sit down to run.",
    bullets: [
      { title: 'The eight-step checklist', body: 'A proven structure — strong start, scenes, secrets, locations, NPCs, monsters, and rewards.' },
      { title: 'Pulls from your world', body: 'Drop in NPCs, monsters, and locations you have already created instead of retyping them.' },
      { title: 'Ready at the table', body: 'Your prep is attached to the session and one click away on the Run tab and in the GM Screen, with each secret ready to tick off as the players find it.' },
      { title: 'Debrief afterward', body: 'Capture what happened and what is next, and carry unrevealed secrets forward, so the following prep starts halfway done.' },
    ],
    related: ['dm-screen', 'initiative-tracker', 'npc-tracker'],
  },
  {
    slug: 'npc-tracker',
    metaTitle: 'D&D NPC Tracker & Campaign Manager | GM/OS',
    metaDescription:
      'Keep every NPC, location, faction, and item organized, linked, and searchable with the GM/OS NPC tracker and campaign manager. Mention one anywhere and it auto-links. Free to start.',
    h1: 'An NPC tracker that connects your whole campaign',
    intro:
      "Your NPCs do not exist in a vacuum, so your tracker should not either. GM/OS keeps NPCs alongside locations, factions, items, deities, lore, and more — twelve linked entity types in all — each with its own fields and tags. Mention any of them in a note or another entity and it auto-links, so your world becomes a connected web you can search in a keystroke.",
    bullets: [
      { title: 'Twelve linked entity types', body: 'NPCs, PCs, creatures, locations, factions, deities, items, shops, events, lore, encounters, and threads.' },
      { title: '@-mentions auto-link', body: 'Reference an NPC anywhere and GM/OS connects it — no manual cross-linking.' },
      { title: 'Fields, tags & search', body: 'Give each type its own fields, tag freely, and find anything from the ⌘K palette.' },
      { title: 'Control player visibility', body: 'Flag what players know versus suspect, and keep GM-only secrets out of the shared view.' },
    ],
    related: ['relationship-map', 'player-view', 'session-prep'],
  },
  {
    slug: 'player-view',
    metaTitle: 'Shareable Player View for Your Campaign | GM/OS',
    metaDescription:
      'Give players a private link that shows only what you choose — never your prep or secrets. The GM/OS player view reveals entities as your story unfolds. Free to start.',
    h1: 'A player view that shows only what you want',
    intro:
      "Players love a campaign wiki — but not your secrets. GM/OS gives you a separate, private player view: share one link and your table sees only the entities you have marked visible, plus a shared party inventory and notes they can add to. Flip characters and locations between “players know” and “players suspect” as the story turns, and keep every GM note and hidden twist to yourself.",
    bullets: [
      { title: 'One private link', body: 'Share a browser link — players need no account and never touch your GM workspace.' },
      { title: 'Per-entity visibility', body: 'Reveal exactly what you choose; everything else stays hidden by default.' },
      { title: '“Know” vs “suspect”', body: 'Model what the party has confirmed versus what they only suspect, and update it live.' },
      { title: 'Always current', body: 'The view reflects your world as you edit it — no separate site to maintain.' },
    ],
    related: ['npc-tracker', 'battle-map', 'relationship-map'],
  },
  {
    slug: 'lazy-dm-prep-tool',
    metaTitle: 'Lazy DM Prep Tool: Lazy GM Session Prep | GM/OS',
    metaDescription:
      'A Lazy DM prep tool: GM/OS turns the Lazy GM steps from Sly Flourish into a guided session prep flow, with a printable prep sheet and Markdown import/export. Free to start.',
    h1: 'A Lazy DM prep tool, from the first scene to the last reward',
    intro:
      "If you run your games the Lazy GM way, you already know the point: prep what you will actually use, and no more. GM/OS turns that method into a guided flow. Start a session with Lazy RPG Prep, and the New Session dialog walks you through your characters, a strong start, potential scenes, secrets and clues, locations, NPCs, monsters and rewards, then saves all of it to the session so it is waiting on the Prep tab.",
    bullets: [
      { title: 'Eight guided steps', body: 'Characters, strong start, scenes, secrets and clues, locations, NPCs, monsters and rewards, each with a short hint on what to write and how much of it you need.' },
      { title: 'Ten secrets, not a script', body: 'The secrets and clues step nudges you toward about ten short, abstract lines you can drop in wherever the party looks, instead of a plot you have to railroad. Tick each one as it is revealed at the table.' },
      { title: 'Link what you already built', body: 'On the Prep tab, attach the NPCs, locations, creatures and threads from your world so their notes and stat blocks are one click away at the table.' },
      { title: 'Take it with you', body: 'Print a clean prep sheet, export your prep as a Markdown file, or paste prep in from Obsidian or other notes and let the section headers map to the right fields.' },
    ],
    sections: [
      {
        title: 'What happens to the prep afterward',
        paragraphs: [
          'The prep is not a throwaway checklist. It is attached to the session, so on the Run tab and in the GM Screen your strong start, goals, scenes, secrets and clues, linked NPCs, locations, encounters and notes sit beside the dice, the combat tracker and your session notes. Tick secrets as the players find them and the count shows how many are still in play. After the game, the Debrief tab takes the summary and key events, which become the recap for next time, and lists the secrets nobody found so you can carry them to the next session.',
          'GM/OS also has a four-step Quick Wizard (goals, opening, scenes) and a blank manual session, for the weeks when even eight steps is too many.',
        ],
      },
      {
        title: 'Ideas on demand, only if you ask',
        paragraphs: [
          'On GM/OS+, the Strong Start step can offer three openings from D20, the in-app co-GM, for you to pick from. Nothing is filled in until you click one, and D20 is opt-in.',
        ],
      },
    ],
    credit: 'lazygm',
    faq: [
      { q: 'Is this the official Lazy GM tool?', a: "No. GM/OS is an independent app that adapts the Lazy GM prep method from Michael E. Shea's Lazy GM's Resource Document (Sly Flourish), which he released under a Creative Commons license. GM/OS is not made or endorsed by him." },
      { q: 'Does it work for systems other than D&D?', a: 'The prep flow does. Strong starts, scenes, secrets, locations and NPCs are system-neutral. Only the monster step mentions D&D challenge ratings in its hint.' },
      { q: 'Is the prep tool free?', a: PRICING_BLURB },
    ],
    related: ['session-prep', 'dm-screen', 'npc-tracker'],
  },
  {
    slug: 'pathfinder-2e-campaign-manager',
    metaTitle: 'Pathfinder 2e Campaign Manager for GMs | GM/OS',
    metaDescription:
      'A Pathfinder 2e campaign manager for the prep and the table: Pathfinder characters, creatures and conditions, the GM Core XP budget, linked NPCs, sessions, maps and a player view. Free to start.',
    h1: 'A Pathfinder 2e campaign manager for your world and your sessions',
    intro:
      "Pick Pathfinder 2e when you create a campaign and GM/OS sets it up for it: character pages use Pathfinder's words (ancestry, class, background), creatures have a level, Perception and attribute modifiers, combat uses the Pathfinder conditions and Perception for initiative, and you get the same twelve linked entity types, session prep, relationship map, campaign and battle maps and player view every campaign has. It is a campaign manager and a place to run the table, not a rules engine.",
    bullets: [
      { title: 'Pathfinder wording', body: 'Player characters and NPCs use ancestry, class and background instead of race, class and background, and carry ability scores.' },
      { title: 'Combat that fits the game', body: 'Pathfinder 2e conditions with values (frightened 2), initiative rolled with Perception, the GM Core XP budget by party level and size, and 5/10 ft diagonals on the battle map ruler.' },
      { title: 'Prep, run and debrief', body: 'Guided session prep, a GM screen with dice, notes and a combat tracker, then a debrief that feeds the next session.' },
      { title: 'Ask D20 speaks Pathfinder', body: 'On GM/OS+, D20 is told to use Pathfinder 2e terms (creature level instead of CR, threat levels, the three-action economy, traits) when it suggests creatures or encounters.' },
    ],
    sections: [
      {
        title: 'What it does not do for Pathfinder',
        paragraphs: [
          'GM/OS does not ship Pathfinder rules content: the SRD and D&D Beyond importers are for D&D 5e only, so creatures and items are entered by hand. It tracks the conditions and numbers you enter but does not apply their rules for you.',
          'If you want a different feel, a Custom / Other campaign has no ability scores or CR fields, and you can define your own entity types and fields.',
        ],
      },
    ],
    faq: [
      { q: 'Does GM/OS include Pathfinder 2e rules or stat blocks?', a: 'No. It ships no Pathfinder rules content and has no Pathfinder importer. You write creatures, items and rules notes yourself, and keep them linked to the rest of your campaign.' },
      { q: 'Can I run a Pathfinder 2e campaign on the free plan?', a: PRICING_BLURB },
      { q: 'Do my players need accounts?', a: 'No. The player view and the live battle map work from a browser link; only the GM needs an account.' },
    ],
    related: ['npc-tracker', 'session-prep', 'initiative-tracker'],
  },
  {
    slug: 'random-tables',
    metaTitle: 'Random Tables for GMs: Build and Roll Them | GM/OS',
    metaDescription:
      'Build random tables for your campaign (encounters, names, loot, plot hooks, events) and roll them with one click during play. Part of the GM/OS game master toolkit. Free to start.',
    h1: 'Random tables for GMs, one click from your campaign',
    intro:
      "Random tables are a GM's shortcut for the moment the party does something you did not plan. GM/OS keeps them inside the campaign: write a table once, tag it as encounters, names, loot, plot hooks, events or your own category, and press Roll when you need an answer. Each campaign has its own set, so a table of Harrowmere tavern names never mixes with your next game.",
    bullets: [
      { title: 'Six categories', body: 'Encounters, names, loot, plot hooks, events and custom, with a filter so you can find the right table mid-game.' },
      { title: 'Roll in one click', body: 'Press Roll for a result picked at random from the table\'s entries, and Roll Again for another.' },
      { title: 'Plain lists, easy to write', body: 'A table is a name, an optional description and a list of results. Add entries one at a time and edit or remove them whenever.' },
      { title: 'Part of the campaign', body: 'Tables travel with the campaign in its backup export, next to your NPCs, locations and sessions.' },
    ],
    sections: [
      {
        title: 'How rolling works',
        paragraphs: [
          'Every entry in a table is equally likely, so for a weighted result add the entry more than once. GM/OS does not currently use dice ranges such as d66 or weights.',
          'For rolling dice themselves, the GM screen has a dice roller with modifiers and advantage or disadvantage, and the command palette can roll inline.',
        ],
      },
    ],
    faq: [
      { q: 'Does GM/OS come with ready-made random tables?', a: 'No. Tables are ones you write for your own campaign, so they match your setting.' },
      { q: 'Can my players see my random tables?', a: 'No. Tables are part of your GM workspace and are not shown in the player view.' },
      { q: 'Are random tables free?', a: PRICING_BLURB },
    ],
    related: ['dm-screen', 'session-prep', 'npc-tracker'],
  },
  {
    slug: 'alongside-roll20-foundry-owlbear',
    metaTitle: 'GM/OS with Roll20, Foundry VTT or Owlbear Rodeo | GM/OS',
    metaDescription:
      'Use GM/OS alongside Roll20, Foundry VTT or Owlbear Rodeo: keep your world, prep and session notes in GM/OS and run the tabletop in the virtual tabletop you already use. Free to start.',
    h1: 'Use GM/OS alongside Roll20, Foundry or Owlbear Rodeo',
    intro:
      "GM/OS is not trying to replace your virtual tabletop. Roll20, Foundry VTT and Owlbear Rodeo are built to put maps, tokens and character sheets in front of your players. GM/OS is where the rest of the job lives: the world you have built, the prep for tonight, the notes you take mid-session and the debrief afterward. Keep it open in a second tab or on a second screen while the VTT runs the table.",
    bullets: [
      { title: 'World and prep in one place', body: 'NPCs, locations, factions and threads linked together, with guided session prep that is ready when you sit down.' },
      { title: 'A GM screen beside your VTT', body: 'Session notes with @-mentions, a dice roller, a combat tracker with HP and conditions, and entity lookup, all in one tab.' },
      { title: 'A player view for the rest', body: 'Share a link that shows only the NPCs, locations and lore you mark visible, without your secrets.' },
      { title: 'A battle map if you want one', body: 'GM/OS has its own simple token battle map, still in alpha. Use it for a quick fight, or ignore it and keep using your VTT.' },
    ],
    sections: [
      {
        title: 'How it fits together',
        paragraphs: [
          'There is no direct integration with Roll20, Foundry VTT or Owlbear Rodeo: GM/OS does not import from or export to them. They run side by side in separate browser tabs. Map images work in both, because you can upload an image or paste an image link in GM/OS and in your VTT.',
          'Roll20, Foundry VTT and Owlbear Rodeo are trademarks of their respective owners. GM/OS is not affiliated with or endorsed by any of them.',
        ],
      },
    ],
    faq: [
      { q: 'Is GM/OS a virtual tabletop?', a: 'Not a full one. It has a basic real-time battle map with tokens, but no character sheet automation or rules scripting. Use it for prep and for running the session around your VTT.' },
      { q: 'Does GM/OS connect to Roll20, Foundry or Owlbear Rodeo?', a: 'No. There is no import, export or sync with them. You keep both open and move what you need by hand.' },
      { q: 'Does it cost anything to use next to my VTT?', a: PRICING_BLURB },
    ],
    related: ['battle-map', 'dm-screen', 'player-view'],
  },
];

export const getComparison = (slug) => COMPARISONS.find((c) => c.slug === slug);
export const getFeaturePage = (slug) => FEATURE_PAGES.find((f) => f.slug === slug);

// Short feature-page label, e.g. "A D&D initiative tracker…" -> "D&D initiative tracker…".
export const featureLabel = (data) => data.h1.replace(/^A |^An /i, '');

// FAQ is derived from the page data so the React component and the build-time
// prerender (JSON-LD) stay in sync from one source.
export const comparisonFaq = (data) => [
  { q: `Is GM/OS a good ${data.competitor} alternative?`, a: data.bestFor },
  { q: 'Does GM/OS have a free plan?', a: PRICING_BLURB },
  { q: `What does GM/OS do that ${data.competitor} doesn't?`, a: data.gmosWins.slice(0, 2).join(' ') },
];

// Share image for a feature / comparison page (generated; see ogImage above).
export const featureImage = (data) => ogImage(`feature-${data.slug}`);
export const comparisonImage = (data) => ogImage(`compare-${data.slug}`);

const FEATURE_SHOTS = {
  'session-prep': 'session-prep',
  'lazy-dm-prep-tool': 'session-prep',
  'relationship-map': 'relationship-map',
  'npc-tracker': 'npc-tracker',
  'pathfinder-2e-campaign-manager': 'npc-tracker',
  'player-view': 'world',
};
export const ogAlt = (headline) => `${headline.replace(/\.$/, '')}: GM/OS page title over a GM/OS screenshot.`;

// Every OG image the site references, with the headline drawn on it and the
// product screenshot (public/marketing/<shot>-light.webp) behind it.
export const OG_TARGETS = [
  { name: 'features', headline: 'Dungeon master tools', kicker: 'FEATURES', shot: 'workspace' },
  { name: 'compare', headline: 'GM/OS vs other campaign managers', kicker: 'COMPARE', shot: 'workspace' },
  { name: 'pricing', headline: 'Free to start. GM/OS+ when you need more.', kicker: 'PRICING', shot: 'workspace' },
  ...FEATURE_PAGES.map((f) => ({ name: `feature-${f.slug}`, headline: f.h1, kicker: 'FEATURES', shot: FEATURE_SHOTS[f.slug] || 'workspace' })),
  ...COMPARISONS.map((c) => ({ name: `compare-${c.slug}`, headline: c.h1, kicker: 'COMPARE', shot: 'workspace' })),
];

export const featureFaq = (data) => data.faq || [
  { q: `Is the ${featureLabel(data).toLowerCase()} free?`, a: PRICING_BLURB },
  { q: 'Do my players need an account?', a: 'No. GM/OS shares a player-facing view and the live battle map through a browser link — only you, the GM, need an account.' },
  { q: 'Which game systems does it work with?', a: "GM/OS is built around D&D 5e and the Lazy GM prep method, and its world, notes, maps, and player tools are system-agnostic — they work for most tabletop RPGs, plus custom entity types you define." },
];
