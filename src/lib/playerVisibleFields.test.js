import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PLAYER_VISIBLE_FIELDS, isPlayerVisibleField, isSchemaFieldPlayerVisible } from './playerVisibleFields';
import { SYSTEM_PACKS } from './systemPacks';

const src = fs.readFileSync(path.resolve(__dirname, '../../functions/playerView.ts'), 'utf8');

function sliceBetween(text, startMarker, endMarker) {
  const a = text.indexOf(startMarker);
  const b = text.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error(`markers not found: ${startMarker}`);
  return text.slice(a, b);
}

describe('player-visible field list vs functions/playerView.ts', () => {
  it('built-in allowlist matches BUILTIN_SAFE', () => {
    const block = sliceBetween(src, 'const BUILTIN_SAFE', '\n};');
    const parsed = {};
    let current = null;
    for (const line of block.split('\n')) {
      const t = line.match(/^ {2}(\w+): \[/);
      if (t) { current = t[1]; parsed[current] = []; continue; }
      const f = line.match(/\{ key: '(\w+)'/);
      if (f && current) parsed[current].push(f[1]);
    }
    const norm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v].sort()]));
    expect(norm(PLAYER_VISIBLE_FIELDS)).toEqual(norm(parsed));
  });

  it('system-pack player types match the non-GM fields in systemPacks.js', () => {
    const block = sliceBetween(src, 'const PACK_PLAYER_TYPES', '\n};');
    const parsed = {};
    let current = null;
    for (const m of block.matchAll(/key: '(\w+)', label: '[^']*', label_singular|\{ key: '(\w+)', label: '[^']*'(?:, spec: true)? \}/g)) {
      if (m[1]) { current = m[1]; parsed[current] = []; } else if (current) parsed[current].push(m[2]);
    }
    const expected = {};
    for (const types of Object.values(SYSTEM_PACKS)) {
      for (const t of types) {
        if (t.playerVisible) expected[t.key] = t.fields.filter((f) => !f.gmOnly).map((f) => f.key);
      }
    }
    const norm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v].sort()]));
    expect(norm(parsed)).toEqual(norm(expected));
  });
});

describe('helpers', () => {
  it('knows built-in player-visible fields', () => {
    expect(isPlayerVisibleField('npc', 'traits')).toBe(true);
    expect(isPlayerVisibleField('npc', 'motives')).toBe(false);
    expect(isPlayerVisibleField('creature', 'traits')).toBe(false);
  });
  it('schema fields need a player-visible type and no gmOnly', () => {
    expect(isSchemaFieldPlayerVisible(true, { key: 'a' })).toBe(true);
    expect(isSchemaFieldPlayerVisible(true, { key: 'a', gmOnly: true })).toBe(false);
    expect(isSchemaFieldPlayerVisible(false, { key: 'a' })).toBe(false);
  });
});
