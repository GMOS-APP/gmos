// Which entity types count as "combatants" and which types an @-mention may
// create, per game system. D&D 5e / Pathfinder 2e / custom use the built-in
// types; the system packs (systemPacks.js) use their own namespaced keys.
//
// Both helpers take `system` (a system config, a campaign, or a system id) and
// `enabledKeys` (the campaign's enabled type keys, e.g. useEntityTypes().types
// mapped to keys; null/undefined = no filtering).

import { getSystem } from '@/lib/systems';

const BUILTIN_COMBAT = ['player_character', 'npc', 'creature'];

// Character / NPC / adversary types of each pack, in display order.
const PACK_COMBAT = {
  coc: ['coc_investigator', 'coc_npc', 'coc_entity'],
  blades: ['blades_scoundrel', 'blades_npc'],
  vtm: ['vtm_vampire', 'vtm_mortal', 'vtm_npc'],
  daggerheart: ['dh_hero', 'dh_npc', 'dh_adversary'],
};

// The NPC type that @-create defaults to in each pack.
const PACK_NPC = { coc: 'coc_npc', blades: 'blades_npc', vtm: 'vtm_npc', daggerheart: 'dh_npc' };

// A system config (has packId) is used as is; a campaign or a system id goes through
// getSystem(), which reads campaign.system.
const packIdOf = (system) => (system && typeof system === 'object' && 'packId' in system
  ? system.packId
  : getSystem(system)?.packId) || null;
const isEnabled = (enabledKeys, key) => !Array.isArray(enabledKeys) || enabledKeys.includes(key);

/** Entity type keys that can be searched / added as combatants. */
export function combatantTypes(system, enabledKeys) {
  const packId = packIdOf(system);
  if (!packId || !PACK_COMBAT[packId]) return [...BUILTIN_COMBAT];
  const keys = PACK_COMBAT[packId].filter((k) => isEnabled(enabledKeys, k));
  // Built-in character types may still be enabled on an old/hand-edited campaign.
  if (Array.isArray(enabledKeys)) {
    for (const k of BUILTIN_COMBAT) if (enabledKeys.includes(k) && !keys.includes(k)) keys.push(k);
  }
  return keys.length ? keys : [...PACK_COMBAT[packId]];
}

/**
 * Type keys that typing @ in a note may create. The first is the default. Non-pack systems
 * keep the original behavior: only 'npc'.
 */
export function mentionCreateTypes(system, enabledKeys) {
  const packId = packIdOf(system);
  if (!packId || !PACK_NPC[packId]) return ['npc'];
  const def = PACK_NPC[packId];
  const all = Array.isArray(enabledKeys) ? enabledKeys : PACK_COMBAT[packId];
  if (!all.length) return [def];
  return all.includes(def) ? [def, ...all.filter((k) => k !== def)] : [...all];
}
