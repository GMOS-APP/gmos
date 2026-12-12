// Pure helpers for the session prep lists the New Session wizards write:
//   potential_scenes  jsonb  ["scene", ...]
//   secrets_and_clues jsonb  ["secret", ...]; a revealed secret is saved as {text, revealed: true}
//   session_goals     jsonb  [{text, completed}, ...]
// No migration: the revealed flag lives inside secrets_and_clues, and plain strings (what the
// wizards write) stay valid. In the Prep tab form the three lists are plain arrays of text.

const BULLET = /^\s*(?:[-*•]\s+)/;

/** Text -> trimmed, non-empty lines (a leading "- ", "* " or bullet is dropped). */
export function parseLines(text) {
  return String(text ?? '')
    .split('\n')
    .map((l) => l.replace(BULLET, '').trim())
    .filter(Boolean);
}

const clean = (arr) => (Array.isArray(arr) ? arr : []);

export const secretText = (s) => String(typeof s === 'string' ? s : s?.text ?? '').trim();

/** Stored secrets -> [{ text, revealed }] (blank entries dropped). */
export function normalizeSecrets(arr) {
  return clean(arr)
    .map((s) => ({ text: secretText(s), revealed: typeof s === 'object' && !!s?.revealed }))
    .filter((s) => s.text);
}

/** [{ text, revealed }] -> stored form (unrevealed stay plain strings). */
export function serializeSecrets(items) {
  return items.map((s) => (s.revealed ? { text: s.text, revealed: true } : s.text));
}

export const secretTexts = (arr) => normalizeSecrets(arr).map((s) => s.text);

export function revealedCount(arr) {
  return normalizeSecrets(arr).filter((s) => s.revealed).length;
}

/** Flip one secret (by position in normalizeSecrets order); returns the stored form. */
export function toggleSecret(arr, index) {
  const items = normalizeSecrets(arr).map((s, i) => (i === index ? { ...s, revealed: !s.revealed } : s));
  return serializeSecrets(items);
}

/** Texts of the secrets not yet revealed. */
export const unrevealedSecrets = (arr) => normalizeSecrets(arr).filter((s) => !s.revealed).map((s) => s.text);

const key = (t) => t.trim().toLowerCase();

/** Add texts to a stored list without duplicating what is already there; returns the stored form. */
export function mergeSecrets(existing, add) {
  const items = normalizeSecrets(existing);
  const seen = new Set(items.map((s) => key(s.text)));
  for (const t of clean(add)) {
    const text = secretText(t);
    if (text && !seen.has(key(text))) {
      seen.add(key(text));
      items.push({ text, revealed: false });
    }
  }
  return serializeSecrets(items);
}

/**
 * Edited texts + the latest stored list -> stored form. A secret keeps its revealed flag when the
 * same text was revealed in the stored list (so saving the Prep tab never un-reveals play progress).
 */
export function applyRevealed(texts, latestStored) {
  const revealed = new Set(normalizeSecrets(latestStored).filter((s) => s.revealed).map((s) => key(s.text)));
  return serializeSecrets(clean(texts).map(secretText).filter(Boolean).map((text) => ({ text, revealed: revealed.has(key(text)) })));
}

export const goalTexts = (goals) => clean(goals).map((g) => secretText(g)).filter(Boolean);

/** Goal texts + the latest stored goals -> [{ text, completed }], keeping ticks for unchanged text. */
export function goalsFromTexts(texts, latestGoals) {
  const done = new Set(clean(latestGoals).filter((g) => g && typeof g === 'object' && g.completed).map((g) => key(secretText(g))));
  return clean(texts).map(secretText).filter(Boolean).map((text) => ({ text, completed: done.has(key(text)) }));
}

/** Turn the Prep tab form into what is saved (only touches the list fields the form carries). */
export function buildSessionPayload(formData, session) {
  const out = { ...formData };
  if ('potential_scenes' in out) out.potential_scenes = clean(out.potential_scenes).map(secretText).filter(Boolean);
  if ('secrets_and_clues' in out) out.secrets_and_clues = applyRevealed(out.secrets_and_clues, session?.secrets_and_clues);
  if ('session_goals' in out) out.session_goals = goalsFromTexts(out.session_goals, session?.session_goals);
  return out;
}

/** The three lists as the Prep tab form holds them (plain text arrays). */
export function prepListsFromSession(session) {
  return {
    potential_scenes: clean(session?.potential_scenes).map(secretText).filter(Boolean),
    secrets_and_clues: secretTexts(session?.secrets_and_clues),
    session_goals: goalTexts(session?.session_goals),
  };
}
