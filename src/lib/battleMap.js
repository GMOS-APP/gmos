// Pure helpers for the Battle Map: turn order, monster-HP visibility and ruler
// distance. Board settings live inside the existing `fog` jsonb column (no
// migration): { enabled, revealed, show_monster_hp?, ruler_rule? }. Old boards
// without those keys keep working (HP hidden for non-PCs, rule from the system).

// ── Board settings ───────────────────────────────────────────────────────────
export const RULER_RULES = ['5', '5-10'];

/** Default diagonal rule for a campaign system id: PF2e alternates, others 5 ft. */
export const defaultRulerRule = (systemId) => (systemId === 'pf2e' ? '5-10' : '5');

export const rulerRuleOf = (fog, systemId) =>
  (RULER_RULES.includes(fog?.ruler_rule) ? fog.ruler_rule : defaultRulerRule(systemId));

export const showMonsterHpOf = (fog) => fog?.show_monster_hp === true;

/** Merge a settings patch into fog without disturbing fog state. */
export function withBoardSettings(fog, patch) {
  return { enabled: false, revealed: [], ...(fog || {}), ...patch };
}

// ── Monster HP visibility ────────────────────────────────────────────────────
/** Strip HP from non-PC tokens unless the GM allows it. Used for anything players receive. */
export function tokensForPlayers(tokens, showMonsterHp) {
  const list = Array.isArray(tokens) ? tokens : [];
  if (showMonsterHp) return list;
  return list.map((t) => {
    if (t?.kind === 'pc' || (t?.hp === undefined && t?.maxHp === undefined)) return t;
    // eslint-disable-next-line no-unused-vars
    const { hp, maxHp, ...rest } = t;
    return rest;
  });
}

/** Should the HP bar be drawn? (GM always; players only for PCs unless allowed.) */
export const canShowHp = (token, { isGm = false, showMonsterHp = false } = {}) =>
  token?.maxHp != null && (isGm || showMonsterHp || token.kind === 'pc');

// ── Turn order ───────────────────────────────────────────────────────────────
const initOf = (t) => (Number.isFinite(t?.initiative) ? t.initiative : null);

/**
 * Sort ids by initiative (high first). Tokens without a number keep their
 * relative order and go after those with one.
 */
export function sortOrderByInitiative(order, tokens) {
  const byId = new Map(tokens.map((t) => [t.id, t]));
  return order
    .map((id, i) => ({ id, i, init: initOf(byId.get(id)) }))
    .sort((a, b) => {
      if (a.init == null && b.init == null) return a.i - b.i;
      if (a.init == null) return 1;
      if (b.init == null) return -1;
      return b.init - a.init || a.i - b.i;
    })
    .map((x) => x.id);
}

/** A fresh turn: every token on the board (plain markers too), sorted by initiative. */
export function startTurn(tokens) {
  const order = sortOrderByInitiative(tokens.map((t) => t.id), tokens);
  return order.length ? { order, active: 0, round: 1 } : null;
}

/** Re-sort the order by initiative, keeping the same token active. */
export function sortTurn(turn, tokens) {
  if (!turn?.order?.length) return turn;
  const activeId = turn.order[turn.active];
  const order = sortOrderByInitiative(turn.order, tokens);
  return { ...turn, order, active: Math.max(0, order.indexOf(activeId)) };
}

/** Move the entry at `index` by `dir` (-1 up, +1 down); the active token stays active. */
export function moveInTurn(turn, index, dir) {
  const to = index + dir;
  if (!turn?.order || index < 0 || index >= turn.order.length || to < 0 || to >= turn.order.length) return turn;
  const activeId = turn.order[turn.active];
  const order = [...turn.order];
  [order[index], order[to]] = [order[to], order[index]];
  return { ...turn, order, active: Math.max(0, order.indexOf(activeId)) };
}

/** Remove a token from the order (the active pointer follows its token). Null when empty. */
export function removeFromTurn(turn, id) {
  if (!turn?.order?.includes(id)) return turn;
  const activeId = turn.order[turn.active];
  const order = turn.order.filter((x) => x !== id);
  if (!order.length) return null;
  const active = activeId === id
    ? Math.min(turn.active, order.length - 1)
    : order.indexOf(activeId);
  return { ...turn, order, active };
}

/** Add a token to the end of a running order (no-op if already in it). */
export function appendToTurn(turn, id) {
  if (!turn?.order || turn.order.includes(id)) return turn;
  return { ...turn, order: [...turn.order, id] };
}

/** Token ids on the board that are not in the order (so the GM can add them back). */
export const tokensOutsideTurn = (turn, tokens) =>
  (turn?.order ? tokens.filter((t) => !turn.order.includes(t.id)) : []);

// ── Ruler ────────────────────────────────────────────────────────────────────
/**
 * Distance in feet for a straight drag measured in grid squares.
 * rule '5'    : every square, diagonal or not, costs 5 ft.
 * rule '5-10' : diagonals alternate 5 / 10 ft (2014 DMG variant, PF2e).
 */
export function rulerFeet(dxSquares, dySquares, rule = '5') {
  const ax = Math.round(Math.abs(dxSquares));
  const ay = Math.round(Math.abs(dySquares));
  const major = Math.max(ax, ay);
  const minor = Math.min(ax, ay);
  const squares = rule === '5-10' ? major + Math.floor(minor / 2) : major;
  return squares * 5;
}
