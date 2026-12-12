import { parseLines } from '@/lib/sessionPrep';

// Markdown import/export of a session's prep (the Prep tab's Import / Export buttons).
// Text fields are strings; the list fields (scenes, secrets, goals) are arrays of lines.

export const LIST_FIELDS = ['potential_scenes', 'secrets_and_clues', 'session_goals'];

// Order matters: the first matching header wins.
const PREP_FIELD_MAP = [
  // Threads first: its export header "Threads & Plot Hooks" also contains "hook".
  { keys: ['thread', 'threads', 'plot', 'hooks'],                         field: 'thread_notes' },
  { keys: ['strong start', 'opening', 'hook', 'inciting'],                field: 'strong_start' },
  { keys: ['npc', 'npcs', 'npc notes', 'characters', 'character'],        field: 'npc_notes' },
  { keys: ['monster', 'monsters', 'encounter', 'encounters', 'combat'],   field: 'monster_notes' },
  { keys: ['location', 'locations', 'location notes'],                    field: 'location_notes' },
  { keys: ['secret', 'clue'],                                             field: 'secrets_and_clues' },
  { keys: ['scene', 'scenes'],                                            field: 'potential_scenes' },
  { keys: ['goal'],                                                       field: 'session_goals' },
  { keys: ['reward', 'rewards', 'treasure', 'loot'],                      field: 'treasure_notes' },
  { keys: ['event', 'events', 'world events', 'timed events'],            field: 'event_notes' },
  { keys: ['recap', 'previous', 'last session'],                          field: 'previous_session_recap' },
];

export function parseMarkdownToSession(raw) {
  const result = {};
  let text = raw;

  // Strip YAML frontmatter
  const fm = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fm) {
    const block = fm[1];
    const t = block.match(/^title:\s*["']?(.+?)["']?\s*$/m);
    const d = block.match(/^date:\s*["']?(.+?)["']?\s*$/m);
    if (t) result.title = t[1].trim();
    if (d) { try { result.date = new Date(d[1].trim()).toISOString(); } catch { /* keep going without a date */ } }
    text = text.slice(fm[0].length);
  }

  // Drop leading h1 (treated as title)
  text = text.replace(/^# .+\n?/, '');

  // Convert Obsidian [[Name|Alias]] / [[Name]] wikilinks to plain text
  const stripWikilinks = (s) => s
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1');

  const overflow = [];
  const sections = text.split(/^(?=## )/m);

  for (const sec of sections) {
    if (!sec.startsWith('## ')) {
      const c = sec.trim();
      if (c) overflow.push(c);
      continue;
    }
    const nl = sec.indexOf('\n');
    const header = sec.slice(3, nl < 0 ? undefined : nl).trim().toLowerCase();
    const content = nl < 0 ? '' : stripWikilinks(sec.slice(nl + 1).trim());

    let matched = false;
    for (const { keys, field } of PREP_FIELD_MAP) {
      if (keys.some(k => header.includes(k))) {
        if (LIST_FIELDS.includes(field)) {
          const lines = parseLines(content);
          if (lines.length) result[field] = lines;
        } else {
          result[field] = content;
        }
        matched = true;
        break;
      }
    }
    if (!matched && content) overflow.push(`## ${sec.slice(3, nl).trim()}\n\n${content}`);
  }

  if (overflow.length) result.raw_notes = overflow.join('\n\n');
  return result;
}

const TEXT_FIELDS = [
  { field: 'previous_session_recap', header: 'Previous Session Recap' },
  { field: 'strong_start',           header: 'Strong Start' },
  { field: 'potential_scenes',       header: 'Scenes', list: true },
  { field: 'npc_notes',              header: 'NPCs' },
  { field: 'monster_notes',          header: 'Monsters & Encounters' },
  { field: 'location_notes',         header: 'Locations' },
  { field: 'event_notes',            header: 'World Events' },
  { field: 'thread_notes',           header: 'Threads & Plot Hooks' },
  { field: 'secrets_and_clues',      header: 'Secrets & Clues', list: true },
  { field: 'session_goals',          header: 'Goals', list: true },
  { field: 'treasure_notes',         header: 'Treasure & Rewards' },
];

const asLines = (v) => (Array.isArray(v) ? v.map((x) => String(typeof x === 'string' ? x : x?.text ?? '').trim()).filter(Boolean) : []);

export function exportSessionAsMarkdown(session, formData) {
  const title = formData.title || session?.title || `Session ${session?.session_number || ''}`;
  const dateStr = (formData.date || session?.date || '').slice(0, 10);
  const lines = ['---', `title: "${title}"`];
  if (session?.session_number) lines.push(`session: ${session.session_number}`);
  if (dateStr) lines.push(`date: ${dateStr}`);
  lines.push('---', '', `# ${title}`, '');

  for (const { field, header, list } of TEXT_FIELDS) {
    const raw = formData[field] ?? session?.[field];
    if (list) {
      const items = asLines(raw);
      if (!items.length) continue;
      lines.push(`## ${header}`, '', ...items.map((i) => `- ${i}`), '');
      continue;
    }
    const value = raw;
    if (typeof value !== 'string' || !value.trim()) continue;
    // Convert [[entity_id|entity_name]] -> [[entity_name]] for Obsidian
    const converted = value.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '[[$1]]');
    lines.push(`## ${header}`, '', converted, '');
  }

  return lines.join('\n');
}

export const IMPORT_FIELD_LABELS = {
  title: 'Title', date: 'Date',
  strong_start: 'Strong Start', npc_notes: 'NPCs',
  monster_notes: 'Monsters & Encounters', location_notes: 'Locations',
  treasure_notes: 'Treasure', event_notes: 'World Events',
  thread_notes: 'Threads', previous_session_recap: 'Previous Recap',
  potential_scenes: 'Scenes', secrets_and_clues: 'Secrets & Clues', session_goals: 'Goals',
  raw_notes: 'Unmatched sections → Raw Notes',
};
