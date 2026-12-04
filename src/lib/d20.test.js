import { describe, it, expect } from 'vitest';
import { trimHistory, createSSEParser, estimateCost, asksLeftLabel, cardToText, stripMentions, keepLineBreaks } from './d20';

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
