import { describe, it, expect } from 'vitest';
import {
  parseLines, normalizeSecrets, toggleSecret, revealedCount, unrevealedSecrets, mergeSecrets,
  applyRevealed, goalsFromTexts, buildSessionPayload, prepListsFromSession,
} from './sessionPrep';
import { parseMarkdownToSession, exportSessionAsMarkdown } from './sessionMarkdown';

describe('sessionPrep', () => {
  it('parses lines and drops bullets and blanks', () => {
    expect(parseLines('- a\n\n* b\n• c\n  d  ')).toEqual(['a', 'b', 'c', 'd']);
  });

  it('reads old string secrets and new revealed objects', () => {
    const stored = ['one', { text: 'two', revealed: true }, '', { text: ' ' }];
    expect(normalizeSecrets(stored)).toEqual([
      { text: 'one', revealed: false },
      { text: 'two', revealed: true },
    ]);
    expect(revealedCount(stored)).toBe(1);
    expect(unrevealedSecrets(stored)).toEqual(['one']);
  });

  it('toggles a secret and keeps plain strings for unrevealed ones', () => {
    const a = toggleSecret(['x', 'y'], 1);
    expect(a).toEqual(['x', { text: 'y', revealed: true }]);
    expect(toggleSecret(a, 1)).toEqual(['x', 'y']);
  });

  it('merges carried secrets without duplicates', () => {
    const merged = mergeSecrets(['Keep', { text: 'Done', revealed: true }], ['keep', 'New', 'Done ']);
    expect(merged).toEqual(['Keep', { text: 'Done', revealed: true }, 'New']);
  });

  it('keeps revealed flags from the latest saved list when the Prep tab saves', () => {
    const latest = ['a', { text: 'b', revealed: true }];
    expect(applyRevealed(['a', 'b', 'c'], latest)).toEqual(['a', { text: 'b', revealed: true }, 'c']);
    expect(applyRevealed(['b edited'], latest)).toEqual(['b edited']);
  });

  it('keeps goal ticks by text', () => {
    const latest = [{ text: 'Find Harrow', completed: true }, { text: 'Escape', completed: false }];
    expect(goalsFromTexts(['Find Harrow', 'Escape', 'New'], latest)).toEqual([
      { text: 'Find Harrow', completed: true },
      { text: 'Escape', completed: false },
      { text: 'New', completed: false },
    ]);
  });

  it('builds the payload only for the lists the form carries', () => {
    const session = { secrets_and_clues: [{ text: 's', revealed: true }], session_goals: [] };
    expect(buildSessionPayload({ title: 't' }, session)).toEqual({ title: 't' });
    const p = buildSessionPayload({ potential_scenes: ['a', ''], secrets_and_clues: ['s', 't'], session_goals: ['g'] }, session);
    expect(p.potential_scenes).toEqual(['a']);
    expect(p.secrets_and_clues).toEqual([{ text: 's', revealed: true }, 't']);
    expect(p.session_goals).toEqual([{ text: 'g', completed: false }]);
  });

  it('loads wizard data into form lists', () => {
    expect(prepListsFromSession({
      potential_scenes: ['s1'], secrets_and_clues: ['k', { text: 'r', revealed: true }], session_goals: [{ text: 'g', completed: true }],
    })).toEqual({ potential_scenes: ['s1'], secrets_and_clues: ['k', 'r'], session_goals: ['g'] });
    expect(prepListsFromSession(null)).toEqual({ potential_scenes: [], secrets_and_clues: [], session_goals: [] });
  });
});

describe('sessionMarkdown', () => {
  it('round-trips the new list fields and the thread notes', () => {
    const form = {
      title: 'S1', strong_start: 'Bang', thread_notes: 'The ring',
      potential_scenes: ['Ambush', 'Chase'], secrets_and_clues: ['The duke lies'], session_goals: ['Find Harrow'],
    };
    const md = exportSessionAsMarkdown({ session_number: 1 }, form);
    const back = parseMarkdownToSession(md);
    expect(back.potential_scenes).toEqual(['Ambush', 'Chase']);
    expect(back.secrets_and_clues).toEqual(['The duke lies']);
    expect(back.session_goals).toEqual(['Find Harrow']);
    expect(back.thread_notes).toBe('The ring');
    expect(back.strong_start).toBe('Bang');
  });

  it('still imports an older export without the new sections', () => {
    const old = '---\ntitle: "S"\n---\n\n# S\n\n## Strong Start\n\nGo\n\n## Locations\n\nThe inn\n';
    expect(parseMarkdownToSession(old)).toMatchObject({ strong_start: 'Go', location_notes: 'The inn' });
  });
});
