import { describe, it, expect } from 'vitest';
import { buildFieldNotes, shortTitle, titlePart, coverStyle, isoDay } from './fieldNotes';

const post = (slug, title, category, day) => ({ slug, title, category, published_at: `2026-06-${day}T12:00:00Z` });

const POSTS = [
  post('what', 'What Is GM/OS?', 'Behind the Screen', '05'),
  post('map', 'Feature Spotlight: The Live Battle Map', 'Feature Spotlight', '18'),
  post('pv', 'Feature Spotlight: The Player View', 'Feature Spotlight', '25'),
  post('rg2', 'Running the Game, Part 2: Building the World Skeleton', 'Running the Game', '26'),
  post('rg1', 'Running the Game, Part 1: From a Spark to a Premise', 'Running the Game', '26'),
];

describe('titlePart / shortTitle', () => {
  it('reads the part number', () => {
    expect(titlePart('Running the Game, Part 4: Hooks')).toBe(4);
    expect(titlePart('Feature Spotlight: The Player View')).toBeNull();
  });
  it('strips series prefixes', () => {
    expect(shortTitle('Running the Game, Part 2: Building the World Skeleton', 'Running the Game')).toBe('Building the World Skeleton');
    expect(shortTitle('Feature Spotlight: The Player View', 'Feature Spotlight')).toBe('The Player View');
    expect(shortTitle('What Is GM/OS?', 'Behind the Screen')).toBe('What Is GM/OS?');
  });
});

describe('buildFieldNotes', () => {
  const { notes, series } = buildFieldNotes(POSTS);

  it('codes series by first publish date so codes stay stable', () => {
    expect(series.map((s) => [s.name, s.code, s.count])).toEqual([
      ['Behind the Screen', 'FN-01', 1],
      ['Feature Spotlight', 'FN-02', 2],
      ['Running the Game', 'FN-03', 2],
    ]);
  });

  it('uses title parts when every post has one, publish order otherwise', () => {
    const by = Object.fromEntries(notes.map((n) => [n.slug, n.fn]));
    expect(by.rg1).toMatchObject({ part: 1, parts: 2, code: 'FN-03.1', short: 'From a Spark to a Premise' });
    expect(by.rg2.code).toBe('FN-03.2');
    expect(by.map.code).toBe('FN-02.1');
    expect(by.pv).toMatchObject({ code: 'FN-02.2', short: 'The Player View' });
    expect(series[2].posts.map((p) => p.slug)).toEqual(['rg1', 'rg2']);
  });

  it('returns notes newest first and tolerates empty input', () => {
    expect(notes[notes.length - 1].slug).toBe('what');
    expect(buildFieldNotes(null)).toEqual({ notes: [], series: [] });
  });
});

describe('coverStyle', () => {
  it('is deterministic per part', () => {
    expect(coverStyle({ part: 1, parts: 3 })).toBe('accent');
    expect(coverStyle({ part: 2, parts: 3 })).toBe('number');
    expect(coverStyle({ part: 3, parts: 3 })).toBe('ink');
    expect(coverStyle({ part: 1, parts: 1 })).toBe('ink');
    expect(coverStyle(undefined)).toBe('accent');
  });
  it('formats index dates', () => {
    expect(isoDay('2026-06-26T22:00:00Z')).toBe('2026-06-26');
  });
});
