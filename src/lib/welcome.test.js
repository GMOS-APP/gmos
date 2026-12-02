import { describe, it, expect } from 'vitest';
import { greeting, displayName, relativeTime, pickResume, buildActivity, checklist } from './welcome';

describe('greeting', () => {
  it('picks the part of day', () => {
    expect(greeting(new Date(2026, 0, 1, 9), 'Ana')).toBe('Good morning, Ana');
    expect(greeting(new Date(2026, 0, 1, 14), 'Ana')).toBe('Good afternoon, Ana');
    expect(greeting(new Date(2026, 0, 1, 21), 'Ana')).toBe('Good evening, Ana');
    expect(greeting(new Date(2026, 0, 1, 2))).toBe('Good evening');
  });
});

describe('displayName', () => {
  it('uses the first name from metadata', () => {
    expect(displayName({ user_metadata: { full_name: 'Robin Hood' }, email: 'x@y.z' })).toBe('Robin');
  });
  it('falls back to the email local part', () => {
    expect(displayName({ email: 'sam.jones@example.com' })).toBe('Sam');
    expect(displayName(null)).toBe('');
  });
});

describe('relativeTime', () => {
  const now = new Date('2026-12-02T12:00:00Z');
  it('formats recent times', () => {
    expect(relativeTime('2026-12-02T11:59:30Z', now)).toBe('just now');
    expect(relativeTime('2026-12-02T11:30:00Z', now)).toBe('30m ago');
    expect(relativeTime('2026-12-02T09:00:00Z', now)).toBe('3h ago');
    expect(relativeTime('2026-12-01T11:00:00Z', now)).toBe('yesterday');
    expect(relativeTime('2026-11-28T12:00:00Z', now)).toBe('4d ago');
    expect(relativeTime(null, now)).toBe('');
  });
});

describe('pickResume', () => {
  const campaigns = [
    { id: 'a', name: 'A', updated_date: '2026-11-01' },
    { id: 'b', name: 'B', updated_date: '2026-10-01' },
  ];
  it('returns null with no campaigns', () => {
    expect(pickResume([], [], [])).toBeNull();
  });
  it('resumes the campaign with the newest activity', () => {
    const entities = [{ campaign_id: 'b', updated_date: '2026-12-01' }];
    expect(pickResume(campaigns, [], entities).campaign.id).toBe('b');
  });
  it('prefers an in-progress session', () => {
    const sessions = [
      { id: 's1', campaign_id: 'a', session_number: 1, status: 'completed' },
      { id: 's2', campaign_id: 'a', session_number: 2, status: 'in_progress' },
      { id: 's3', campaign_id: 'a', session_number: 3, status: 'planned' },
    ];
    const r = pickResume(campaigns, sessions, []);
    expect(r.kind).toBe('join');
    expect(r.session.id).toBe('s2');
  });
  it('offers the next planned session', () => {
    const sessions = [
      { id: 's1', campaign_id: 'a', session_number: 1, status: 'completed' },
      { id: 's2', campaign_id: 'a', session_number: 2, status: 'planned' },
      { id: 's3', campaign_id: 'a', session_number: 3, status: 'planned' },
    ];
    const r = pickResume(campaigns, sessions, []);
    expect(r.kind).toBe('prep');
    expect(r.session.id).toBe('s2');
  });
  it('falls back to planning with the last played session', () => {
    const sessions = [{ id: 's1', campaign_id: 'a', session_number: 1, status: 'debriefed' }];
    const r = pickResume(campaigns, sessions, []);
    expect(r).toMatchObject({ kind: 'plan', session: { id: 's1' } });
    expect(pickResume(campaigns, [], []).session).toBeNull();
  });
});

describe('buildActivity', () => {
  it('merges, sorts, limits and drops unknown campaigns', () => {
    const byId = new Map([['a', { id: 'a', name: 'A' }]]);
    const feed = buildActivity({
      entities: [{ id: 'e1', campaign_id: 'a', updated_date: '2026-12-01' }],
      sessions: [{ id: 's1', campaign_id: 'a', updated_date: '2026-12-02' }],
      notes: [
        { id: 'n1', campaign_id: 'a', created_date: '2026-11-30' },
        { id: 'n2', campaign_id: 'zzz', created_date: '2026-12-03' },
      ],
    }, byId, 2);
    expect(feed.map((r) => r.id)).toEqual(['s1', 'e1']);
    expect(feed[0].campaign.name).toBe('A');
  });
});

describe('checklist', () => {
  it('ignores the demo campaign', () => {
    const items = checklist({
      campaigns: [{ id: 'd', is_demo: true, is_shared: true }],
      sessions: [{ campaign_id: 'd', status: 'completed' }],
      ownEntityCount: 0,
    });
    expect(items.every((i) => !i.done)).toBe(true);
  });
  it('marks completed steps', () => {
    const items = checklist({
      campaigns: [{ id: 'c' }],
      sessions: [{ campaign_id: 'c', status: 'planned' }],
      ownEntityCount: 3,
    });
    const done = Object.fromEntries(items.map((i) => [i.key, i.done]));
    expect(done).toEqual({ campaign: true, entity: true, plan: true, run: false, share: false });
  });
});
