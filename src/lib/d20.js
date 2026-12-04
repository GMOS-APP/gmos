// Ask D20 — pure helpers shared by the assistant window, the Prep helper and the
// admin page. Network code lives in useD20.js; this file stays testable.

/** Quick actions shown as chips. `prompt` pre-fills the box (the GM can add detail). */
export const D20_MODES = [
  { id: 'npc', label: 'NPC on the fly', placeholder: 'e.g. a nervous dockhand who saw too much' },
  { id: 'encounter', label: 'Random encounter', placeholder: 'e.g. on the road to Saltmarsh, at night' },
  { id: 'ideas', label: 'Plot hooks', placeholder: 'e.g. something to pull the party back to the Guild' },
  { id: 'names', label: 'Names', placeholder: 'e.g. dwarven smiths, or a seedy tavern' },
  { id: 'chat', label: 'What do I know about…', placeholder: 'e.g. what does the party owe Mira?' },
];

export const D20_MAX_MESSAGE = 2000;
export const D20_MAX_HISTORY = 10;

/** Keep the last turns that have text, starting with a user turn. */
export function trimHistory(turns, max = D20_MAX_HISTORY) {
  const out = (turns || [])
    .filter((t) => t && (t.role === 'user' || t.role === 'assistant') && typeof t.text === 'string' && t.text.trim())
    .map((t) => ({ role: t.role, text: t.text.slice(0, 4000) }))
    .slice(-max);
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

/**
 * Incremental Server-Sent Events parser. Feed it decoded text chunks; it returns
 * the complete events found so far ({event, data}) and keeps any partial event.
 */
export function createSSEParser() {
  let buf = '';
  return function feed(chunk) {
    buf += chunk.replace(/\r\n/g, '\n');
    const events = [];
    let idx;
    while ((idx = buf.indexOf('\n\n')) !== -1) {
      const raw = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      let event = 'message';
      const data = [];
      for (const line of raw.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
      }
      if (!data.length) continue;
      let parsed;
      try { parsed = JSON.parse(data.join('\n')); } catch { parsed = data.join('\n'); }
      events.push({ event, data: parsed });
    }
    return events;
  };
}

// USD per million tokens (Anthropic list prices; Haiku 5.5's rate for prompts
// of 100K tokens or fewer, which every D20 ask is).
export const D20_PRICES = {
  'claude-haiku-5-5': { input: 0.10, output: 0.50, cache_read: 0.01, cache_write: 0.125 },
  'claude-sonnet-5-5': { input: 2, output: 10, cache_read: 0.10, cache_write: 2.5 },
  'claude-opus-5-5': { input: 4, output: 20, cache_read: 0.20, cache_write: 5 },
};

/** Estimated USD for token totals ({input, output, cache_read, cache_write}); null if the model has no price. */
export function estimateCost(usage, model) {
  const p = D20_PRICES[model];
  if (!p || !usage) return null;
  return ((usage.input || 0) * p.input + (usage.output || 0) * p.output +
    (usage.cache_read || 0) * p.cache_read + (usage.cache_write || 0) * p.cache_write) / 1e6;
}

/** "12 of 15 asks left this month" style copy. */
export function asksLeftLabel(used, limit) {
  const left = Math.max(0, (limit || 0) - (used || 0));
  return `${left} of ${limit || 0} ${limit === 1 ? 'ask' : 'asks'} left this month`;
}

/** Plain text for copying a card. */
export function cardToText(card) {
  if (!card) return '';
  if (card.kind === 'entities') {
    return (card.items || []).map((i) => [
      `${i.name}${i.summary ? `: ${i.summary}` : ''}`,
      i.description,
      ...(i.fields || []).map((f) => `${f.label || f.key}: ${f.value}`),
      ...(i.hooks || []).map((h) => `- ${h}`),
    ].filter(Boolean).join('\n')).join('\n\n');
  }
  if (card.kind === 'npc') {
    return [`${card.name}: ${card.summary}`, card.description, ...(card.hooks || []).map((h) => `- ${h}`)].filter(Boolean).join('\n\n');
  }
  return (card.items || []).map((i) => `${i.title}\n${i.body}`).join('\n\n');
}

/** `[[id|Name]]` entity mentions become just `Name` (for copying outside GM/OS). */
export function stripMentions(text) {
  return String(text || '').replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1');
}

/**
 * Card text from D20 often puts each part on its own line ("Who: …\nTwist: …").
 * Markdown joins single newlines into one paragraph, so keep them as line breaks.
 */
export function keepLineBreaks(text) {
  return String(text || '').replace(/([^\n])\n(?!\n)/g, '$1  \n');
}

// ── Entity proposals ──────────────────────────────────────────────────────────
// Fields D20 may fill on the built-in types (text-like extra_data keys the
// bespoke *Fields.jsx editors read). Select fields list their allowed values so
// a proposal can only store something the editor can show. Custom and
// system-pack types send their own `fields` schema instead.
const T = (key, label, kind = 'text', options) => ({ key, label, kind, ...(options ? { options } : {}) });
export const D20_BUILTIN_FIELDS = {
  npc: [T('race', 'Ancestry / race'), T('class', 'Class or role'), T('appearance', 'Appearance', 'textarea'), T('traits', 'Personality', 'textarea'), T('motives', 'Motives (GM only)', 'textarea'), T('sample_dialogue', 'Sample dialogue', 'textarea')],
  creature: [T('creature_type', 'Creature type'), T('size', 'Size'), T('cr', 'Challenge (CR or level)'), T('ac', 'Armor Class'), T('hp', 'Hit points'), T('speed', 'Speed'), T('traits', 'Traits', 'textarea'), T('actions', 'Actions', 'textarea'), T('tactics', 'Tactics', 'textarea')],
  location: [T('location_type', 'Type'), T('region', 'Region'), T('atmosphere', 'Atmosphere', 'textarea'), T('notable_features', 'Notable features', 'textarea'), T('inhabitants', 'Inhabitants', 'textarea'), T('secrets', 'Secrets (GM only)', 'textarea'), T('hooks', 'Adventure hooks', 'textarea')],
  faction: [T('faction_type', 'Type'), T('base', 'Base of operations'), T('goals', 'Goals & agenda', 'textarea'), T('structure', 'Structure & leadership', 'textarea'), T('resources', 'Resources & power', 'textarea'), T('relationships', 'Allies & enemies', 'textarea')],
  item: [T('item_type', 'Type'), T('rarity', 'Rarity', 'select', ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary', 'Artifact']), T('value', 'Value'), T('properties', 'Properties & mechanics', 'textarea'), T('appearance', 'Physical description', 'textarea'), T('history', 'History & lore', 'textarea')],
  shop: [T('shop_type', 'Type'), T('shopkeeper', 'Shopkeeper'), T('personality', 'Shopkeeper personality', 'textarea'), T('inventory', 'Standard inventory', 'textarea'), T('special_items', 'Special & rare items', 'textarea'), T('rumors', 'Rumors & hooks', 'textarea')],
  thread: [T('urgency', 'Urgency', 'select', ['Low', 'Medium', 'High', 'Critical']), T('situation', 'Situation & stakes', 'textarea'), T('key_npcs', 'Key NPCs', 'textarea'), T('clues', 'Clues & breadcrumbs', 'textarea'), T('outcomes', 'Potential outcomes', 'textarea')],
  deity: [T('domains', 'Domains (comma-separated)', 'chips'), T('alignment', 'Alignment'), T('holy_symbol', 'Holy symbol'), T('tenets', 'Tenets', 'textarea'), T('myths', 'Myths & legends', 'textarea')],
  event: [T('trigger', 'When / trigger'), T('scale', 'Scale'), T('participants', 'Key participants', 'textarea'), T('consequences', 'Consequences', 'textarea'), T('player_agency', 'Player agency', 'textarea')],
  lore: [T('category', 'Category'), T('era', 'Era'), T('common_knowledge', 'Common knowledge', 'textarea'), T('secret_info', 'Secret information (GM only)', 'textarea'), T('discovery', 'How to discover', 'textarea')],
  encounter: [T('difficulty', 'Difficulty', 'select', ['Trivial', 'Easy', 'Medium', 'Hard', 'Deadly']), T('xp', 'XP budget'), T('enemies', 'Enemy composition', 'textarea'), T('terrain', 'Terrain & environment', 'textarea'), T('tactics', 'Enemy tactics', 'textarea'), T('read_aloud', 'Read-aloud', 'textarea'), T('treasure', 'Treasure & rewards', 'textarea')],
};
const FILLABLE_KINDS = ['text', 'textarea', 'number', 'select', 'chips', 'url'];

/** The fields D20 may fill for a type (from useEntityTypes meta). */
export function d20FieldsFor(meta) {
  if (!meta) return [];
  const raw = Array.isArray(meta.fields) && meta.fields.length ? meta.fields : (D20_BUILTIN_FIELDS[meta.key] || []);
  return raw
    .filter((f) => f && typeof f.key === 'string' && FILLABLE_KINDS.includes(f.kind || 'text'))
    .slice(0, 24)
    .map((f) => ({ key: f.key, label: String(f.label || f.key).slice(0, 60), kind: f.kind || 'text', ...(Array.isArray(f.options) && f.options.length ? { options: f.options.slice(0, 20).map(String) } : {}) }));
}

/** What the function needs to know about the campaign's enabled types. Player characters are left out. */
export function d20EntityTypes(types) {
  return (types || [])
    .filter((t) => t?.key && !/(^player_character$|_investigator$|_scoundrel$|_hero$)/.test(t.key))
    .slice(0, 40)
    .map((t) => ({ key: t.key, label: String(t.labelSingular || t.label || t.key).slice(0, 60), fields: d20FieldsFor(t) }));
}

// Entity pages show text plainly (with [[id|Name]] links), so drop bold markers.
const plainText = (t) => String(t ?? '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').trim();

/** Snap a select value to one of its options: "Medium (4 level 2s)" -> "Medium". */
export function snapOption(value, options = []) {
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return null;
  return options.find((o) => o.toLowerCase() === v)
    || [...options].sort((a, b) => b.length - a.length).find((o) => v.startsWith(o.toLowerCase()))
    || null;
}

/** A world_entities row for a proposed entity, keeping only fields the type knows. */
export function entityRowFromProposal(item, meta, campaignId) {
  const fields = d20FieldsFor(meta);
  const extra = {};
  for (const { key, value } of item.fields || []) {
    const f = fields.find((x) => x.key === key);
    const v = plainText(value);
    if (!f || !v) continue;
    if (f.kind === 'select' && f.options) { const o = snapOption(v, f.options); if (o) extra[key] = o; continue; }
    if (f.kind === 'number') { const n = Number(v.replace(/[^0-9.-]/g, '')); if (Number.isFinite(n) && /\d/.test(v)) extra[key] = n; continue; }
    extra[key] = v;
  }
  const hooks = (item.hooks || []).filter(Boolean);
  return {
    campaign_id: campaignId,
    entity_type: item.entity_type,
    name: String(item.name || '').trim(),
    summary: plainText(item.summary),
    description: `${plainText(item.description)}${hooks.length ? `\n\nHooks:\n${hooks.map((h) => `- ${plainText(h)}`).join('\n')}` : ''}`.trim(),
    ...(Object.keys(extra).length ? { extra_data: extra } : {}),
  };
}

// ── Saved chat ────────────────────────────────────────────────────────────────
export const D20_SAVED_TURNS = 40;

/**
 * Turns read back from session storage. A turn that was still pending when the
 * page reloaded will never finish, so it settles: kept if it had content, else
 * shown as interrupted.
 */
export function restoreTurns(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((t) => t && (t.role === 'user' || t.role === 'assistant'))
    .slice(-D20_SAVED_TURNS)
    .map((t) => {
      const turn = { role: t.role, text: typeof t.text === 'string' ? t.text : '', cards: Array.isArray(t.cards) ? t.cards : [], status: '', error: t.error || null, pending: false };
      if (t.pending && !turn.text && !turn.cards.length && !turn.error) turn.error = { code: 'interrupted', message: 'D20 was interrupted. Ask again.' };
      return turn;
    });
}

/** Mark proposed entity [turn i, card j, item k] as added, so reopening shows Open, not Add. */
export function markAdded(turns, i, j, k, id) {
  return turns.map((t, ti) => ti !== i ? t : {
    ...t,
    cards: t.cards.map((c, cj) => cj !== j ? c : { ...c, items: c.items.map((it, ik) => ik !== k ? it : { ...it, added_id: id }) }),
  });
}

// ── Debrief ───────────────────────────────────────────────────────────────────
/** Text for a form field: no bold markers; [[id|Name]] links kept only where the field renders them. */
export function plainForField(text, { keepMentions = false } = {}) {
  const t = String(text ?? '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').trim();
  return keepMentions ? t : stripMentions(t);
}

const SEEN = { players_know: 'players now know about it', players_suspect: 'players now suspect it' };

/** The line logged to the session's key events when a world change is applied. */
export function debriefChangeLine(change) {
  const parts = [
    change.status && `now ${change.status}`,
    change.fact && `new fact: ${plainForField(change.fact).replace(/[.;\s]+$/, '')}`,
    change.visibility && SEEN[change.visibility],
  ].filter(Boolean);
  return `World change: ${change.name}: ${parts.join('; ')}`;
}
