// Which entity fields the public Player View can show once an entity is
// revealed (Players Know / Players Suspect).
//
// KEEP IN SYNC with BUILTIN_SAFE in functions/playerView.ts, the allowlist the
// player-view edge function composes its payload from.
// src/lib/playerVisibleFields.test.js reads that file and fails on drift.
//
// Custom and system-pack types are schema-driven: their non-gmOnly fields are
// shown when the type is player-visible (see isSchemaFieldPlayerVisible).

export const PLAYER_VISIBLE_FIELDS = {
  npc: ['race', 'class', 'gender', 'appearance', 'traits'],
  location: ['location_type', 'region', 'atmosphere', 'notable_features', 'inhabitants'],
  faction: ['faction_type', 'base', 'structure', 'joining'],
  item: ['item_type', 'rarity', 'value', 'properties', 'appearance'],
  deity: ['domains', 'alignment', 'holy_symbol', 'tenets', 'clergy', 'temples', 'myths'],
  event: ['trigger', 'scale', 'description', 'participants'],
  lore: ['category', 'era', 'common_knowledge'],
  thread: ['situation', 'key_npcs'],
};

/** Is this built-in type's field shown to players once the entity is revealed? */
export function isPlayerVisibleField(entityType, fieldKey) {
  return !!PLAYER_VISIBLE_FIELDS[entityType]?.includes(fieldKey);
}

/** Schema-driven (custom / system-pack) field: shown when the type is player-visible and the field isn't GM-only. */
export function isSchemaFieldPlayerVisible(typePlayerVisible, field) {
  return !!typePlayerVisible && !!field && !field.gmOnly;
}

/** Tooltip / screen-reader wording, shared by every marker. */
export const PLAYER_SEES_HINT = 'Players see this field once the entry is revealed (Players Know or Suspect).';
