// Copy for empty screens, where D20 keeps new GMs company. Each kind gets a short
// themed headline and one practical line; custom entity types get a generic line
// built from their label. Keep these short and pronoun-free.

const COPY = {
  // World entity types (built-ins in src/lib/entityColors.js)
  all: { title: 'Your world is waiting.', body: 'Add the people, places and things your players will meet. One NPC and the place they hang out is a great start.' },
  npc: { title: 'The tavern is empty.', body: 'No NPCs yet. Add your first and start building the cast.' },
  creature: { title: 'Nothing lurks here yet.', body: 'No creatures yet. Add a monster worth fearing.' },
  location: { title: 'The map is blank.', body: 'No locations yet. Add the first place your players will visit.' },
  faction: { title: "No one's pulling the strings.", body: 'No factions yet. Add a guild, a cult or a crown.' },
  player_character: { title: "The party hasn't arrived.", body: "No player characters yet. Add your players' heroes." },
  item: { title: 'The treasure chest is empty.', body: 'No items yet. Add a relic worth fighting over.' },
  event: { title: 'Nothing has happened yet.', body: 'No events yet. Record the moments that shaped your world.' },
  lore: { title: 'The library shelves are bare.', body: 'No lore yet. Write down the legends and the secrets.' },
  deity: { title: 'The heavens are quiet.', body: 'No deities yet. Add the powers your world believes in.' },
  encounter: { title: 'All quiet on the road.', body: 'No encounters yet. Plan a fight, a chase or a tense negotiation.' },
  shop: { title: 'The market is closed.', body: 'No shops yet. Add a merchant with something to sell.' },
  thread: { title: 'No loose ends yet.', body: 'No plot threads yet. Track the hooks your players might pull.' },

  // Other campaign screens
  campaigns: { title: 'Every story starts somewhere.', body: 'Create your first campaign, or explore the demo to see how it all fits together.' },
  sessions: { title: 'The table is set.', body: 'No sessions yet. Plan your first: a strong start, a few scenes and some secrets to reveal.' },
  timeline: { title: 'No story to tell yet.', body: 'Sessions will appear here as you play.' },
  notes: { title: 'A blank page.', body: 'Write your first note above: anything from a stray idea to a hidden reveal.' },
  maps: { title: 'The world is unmapped.', body: 'Import a map from Dyson Logos or add your own image.' },
  tables: { title: 'Nothing to roll on yet.', body: 'Create a table and roll on it during your session.' },
};

/**
 * @param {string | null | undefined} kind an entity type key or a screen name above
 * @param {string} [label] the type's display label, for custom entity types
 * @returns {{ title: string, body: string }}
 */
export function emptyStateCopy(kind, label) {
  if (!kind) return COPY.all;
  if (COPY[kind]) return COPY[kind];
  const name = (label || '').trim();
  return name
    ? { title: 'Nothing here yet.', body: `No ${name} yet. Add your first one.` }
    : { title: 'Nothing here yet.', body: 'Add your first one to get started.' };
}
