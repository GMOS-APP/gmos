import { describe, it, expect } from 'vitest';
import { trimHistory, createSSEParser, estimateCost, asksLeftLabel, cardToText, stripMentions, keepLineBreaks, snapOption, restoreTurns, markAdded, plainForField, debriefChangeLine, d20FieldsFor, d20EntityTypes, entityRowFromProposal } from './d20';

describe('trimHistory', () => {
  it('keeps the last turns, drops empties and starts on a user turn', () => {
    const turns = [
      { role: 'assistant', text: 'hi' },
      { role: 'user', text: 'a' },
      { role: 'assistant', text: '' },
      { role: 'assistant', text: 'b' },
      { role: 'system', text: 'nope' },
      { role: 'user', text: 'c' },
    ];
    expect(trimHistory(turns)).toEqual([
      { role: 'user', text: 'a' }, { role: 'assistant', text: 'b' }, { role: 'user', text: 'c' },
    ]);
    expect(trimHistory(turns, 2)).toEqual([{ role: 'user', text: 'c' }]);
    expect(trimHistory(null)).toEqual([]);
  });
});

describe('createSSEParser', () => {
  it('parses events split across chunks', () => {
    const feed = createSSEParser();
    expect(feed('event: text\ndata: {"d":"Hel')).toEqual([]);
    expect(feed('lo"}\n\nevent: done\r\ndata: {"used":1}\r\n\r\nevent: te')).toEqual([
      { event: 'text', data: { d: 'Hello' } },
      { event: 'done', data: { used: 1 } },
    ]);
    expect(feed('xt\ndata: {"d":"!"}\n\n')).toEqual([{ event: 'text', data: { d: '!' } }]);
  });
  it('falls back to raw data and default event name', () => {
    const feed = createSSEParser();
    expect(feed('data: not json\n\n: comment\n\n')).toEqual([{ event: 'message', data: 'not json' }]);
  });
});

describe('estimateCost', () => {
  it('prices Haiku 5.5 usage', () => {
    const usd = estimateCost({ input: 1_000_000, output: 1_000_000, cache_read: 1_000_000, cache_write: 1_000_000 }, 'claude-haiku-5-5');
    expect(usd).toBeCloseTo(0.10 + 0.50 + 0.01 + 0.125, 6);
  });
  it('returns null for unknown models', () => {
    expect(estimateCost({ input: 1 }, 'gpt-x')).toBeNull();
  });
});

describe('labels', () => {
  it('counts asks left and never goes negative', () => {
    expect(asksLeftLabel(3, 15)).toBe('12 of 15 asks left this month');
    expect(asksLeftLabel(20, 15)).toBe('0 of 15 asks left this month');
  });
  it('turns cards into copyable text', () => {
    expect(cardToText({ kind: 'npc', name: 'Mira', summary: 'A fence', description: 'Sharp.', hooks: ['Owes the Guild'] }))
      .toBe('Mira: A fence\n\nSharp.\n\n- Owes the Guild');
    expect(cardToText({ kind: 'encounter', items: [{ title: 'Bandits', body: 'At the bridge.' }] })).toBe('Bandits\nAt the bridge.');
  });
});

describe('card text helpers', () => {
  it('stripMentions keeps only the names', () => {
    expect(stripMentions('Ask [[abc-123|Sheriff Ruth]] at [[x|The Evershady Tavern]].'))
      .toBe('Ask Sheriff Ruth at The Evershady Tavern.');
    expect(stripMentions('No mentions here.')).toBe('No mentions here.');
  });
  it('keepLineBreaks turns single newlines into markdown line breaks', () => {
    expect(keepLineBreaks('**Who:** kobolds\n**Twist:** they fled')).toBe('**Who:** kobolds  \n**Twist:** they fled');
    expect(keepLineBreaks('one\n\ntwo')).toBe('one\n\ntwo');
  });
});

describe('entity proposals', () => {
  const custom = { key: 'ship', label: 'Ships', labelSingular: 'Ship', fields: [
    { key: 'captain', label: 'Captain', kind: 'text' },
    { key: 'crew', label: 'Crew size', kind: 'number' },
    { key: 'class', label: 'Class', kind: 'select', options: ['Sloop', 'Frigate'] },
    { key: 'flag', label: 'Flag', kind: 'image' },
  ] };

  it('uses a custom type schema, or the built-in list', () => {
    expect(d20FieldsFor(custom).map((f) => f.key)).toEqual(['captain', 'crew', 'class']);
    expect(d20FieldsFor({ key: 'encounter' }).map((f) => f.key)).toContain('difficulty');
    expect(d20FieldsFor(null)).toEqual([]);
  });

  it('sends enabled types without player characters', () => {
    const out = d20EntityTypes([{ key: 'npc', label: 'NPCs', labelSingular: 'NPC' }, { key: 'player_character', label: 'PCs' }, { key: 'coc_investigator', label: 'Investigators' }, custom]);
    expect(out.map((t) => t.key)).toEqual(['npc', 'ship']);
    expect(out[0].label).toBe('NPC');
  });

  it('builds a row with only known, valid field values', () => {
    const row = entityRowFromProposal({
      entity_type: 'ship', name: ' The Gull ', summary: 'A fast sloop', description: 'Patched sails.', hooks: ['Smuggles for Mira'],
      fields: [
        { key: 'captain', value: 'Ada Brine' },
        { key: 'crew', value: '12 sailors' },
        { key: 'class', value: 'Galleon' },
        { key: 'unknown', value: 'x' },
        { key: 'flag', value: 'http://x' },
      ],
    }, custom, 'c1');
    expect(row).toEqual({
      campaign_id: 'c1', entity_type: 'ship', name: 'The Gull', summary: 'A fast sloop',
      description: 'Patched sails.\n\nHooks:\n- Smuggles for Mira',
      extra_data: { captain: 'Ada Brine', crew: 12 },
    });
  });

  it('snaps select values and stores plain text', () => {
    expect(snapOption('Medium (4 level 2 characters)', ['Easy', 'Medium', 'Hard'])).toBe('Medium');
    expect(snapOption('very rare', ['Rare', 'Very Rare'])).toBe('Very Rare');
    expect(snapOption('Brutal', ['Easy', 'Hard'])).toBeNull();
    const row = entityRowFromProposal({
      entity_type: 'encounter', name: 'Bog', description: '**Who:** bullywugs\n**Twist:** fleeing',
      fields: [{ key: 'difficulty', value: 'Medium (4 level 2 characters)' }, { key: 'enemies', value: '3 **bullywugs**' }],
    }, { key: 'encounter' }, 'c1');
    expect(row.description).toBe('Who: bullywugs\nTwist: fleeing');
    expect(row.extra_data).toEqual({ difficulty: 'Medium', enemies: '3 bullywugs' });
  });

  it('omits extra_data when no fields apply and copies all types as text', () => {
    const row = entityRowFromProposal({ entity_type: 'thread', name: 'Lost bell', fields: [] }, { key: 'thread' }, 'c1');
    expect(row.extra_data).toBeUndefined();
    expect(cardToText({ kind: 'entities', items: [{ name: 'Lost bell', summary: 'It rang', fields: [{ key: 'urgency', label: 'Urgency', value: 'High' }], hooks: ['Find it'] }] }))
      .toBe('Lost bell: It rang\nUrgency: High\n- Find it');
  });
});

describe('saved chat', () => {
  it('restores turns and settles ones left pending', () => {
    const out = restoreTurns([
      { role: 'user', text: 'Random encounter', cards: [] },
      { role: 'assistant', text: '', cards: [], pending: true, status: 'Looking up Mira…' },
      { role: 'assistant', text: 'Half an answer', cards: [], pending: true },
      { role: 'system', text: 'x' },
      null,
    ]);
    expect(out).toHaveLength(3);
    expect(out[1]).toMatchObject({ pending: false, status: '', error: { code: 'interrupted' } });
    expect(out[2]).toMatchObject({ pending: false, text: 'Half an answer', error: null });
    expect(restoreTurns('nope')).toEqual([]);
  });

  it('marks one proposed entity as added', () => {
    const turns = [{ role: 'user', text: 'a', cards: [] }, { role: 'assistant', text: '', cards: [{ kind: 'entities', items: [{ name: 'A' }, { name: 'B' }] }] }];
    const next = markAdded(turns, 1, 0, 1, 'id-b');
    expect(next[1].cards[0].items.map((x) => x.added_id)).toEqual([undefined, 'id-b']);
    expect(turns[1].cards[0].items[1].added_id).toBeUndefined();
  });
});

describe('debrief helpers', () => {
  it('cleans text for form fields', () => {
    expect(plainForField('**Mira** met [[e1|Ruth]]')).toBe('Mira met Ruth');
    expect(plainForField('**Mira** met [[e1|Ruth]]', { keepMentions: true })).toBe('Mira met [[e1|Ruth]]');
  });
  it('logs a world change as one line', () => {
    expect(debriefChangeLine({ name: 'Gavun', status: 'dead', fact: 'Fell at the **mill**', visibility: 'players_know' }))
      .toBe('World change: Gavun: now dead; new fact: Fell at the mill; players now know about it');
    expect(debriefChangeLine({ name: 'The ledger', status: 'resolved', fact: '', visibility: '' })).toBe('World change: The ledger: now resolved');
    expect(debriefChangeLine({ name: 'Gavun', status: '', fact: 'Killed by wolves.', visibility: 'players_know' }))
      .toBe('World change: Gavun: new fact: Killed by wolves; players now know about it');
  });
});
