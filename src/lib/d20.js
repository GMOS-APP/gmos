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
