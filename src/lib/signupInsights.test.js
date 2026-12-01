import { describe, it, expect } from 'vitest';
import {
  normalizeEmail, emailDomain, parseUserAgent, countryFlag, isActivated, normalizeAdminUser, freshSignups, signInsRecorded,
  assessUsers, buildSignupTrend, summarizeSignups,
} from './signupInsights';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const daysAgo = (n, extraMs = 0) => new Date(NOW - n * 86400000 + extraMs).toISOString();
const CHROME_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let seq = 0;
const user = (over = {}) => ({
  id: `u${seq++}`,
  email: `person${seq}@example.com`,
  provider: 'google',
  email_confirmed_at: daysAgo(10),
  created_at: daysAgo(10),
  is_admin: false,
  signup_ip: null,
  signup_user_agent: CHROME_WIN,
  active_days: 4,
  own_campaigns: 1, own_entities: 3, own_sessions: 1,
  ...over,
});

describe('normalizeEmail', () => {
  it('collapses gmail dots, +tags and googlemail', () => {
    expect(normalizeEmail('Jo.Hn.Doe+gmos@Gmail.com')).toBe('johndoe@gmail.com');
    expect(normalizeEmail('johndoe@googlemail.com')).toBe('johndoe@gmail.com');
  });
  it('keeps dots for other providers but drops +tags', () => {
    expect(normalizeEmail('jo.hn+x@example.com')).toBe('jo.hn@example.com');
  });
  it('extracts the domain', () => {
    expect(emailDomain('a@Mailinator.com')).toBe('mailinator.com');
    expect(emailDomain('nope')).toBe('');
  });
});

describe('parseUserAgent', () => {
  it('summarizes a normal browser', () => {
    expect(parseUserAgent(CHROME_WIN)).toMatchObject({ browser: 'Chrome', os: 'Windows', label: 'Chrome · Windows', isBot: false });
  });
  it('flags headless and scripted clients', () => {
    expect(parseUserAgent('Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/120.0 Safari/537.36').isBot).toBe(true);
    expect(parseUserAgent('python-requests/2.31').isBot).toBe(true);
  });
  it('handles a missing user agent', () => {
    expect(parseUserAgent(null)).toEqual({ browser: null, os: null, label: null, isBot: false });
  });
});

describe('countryFlag', () => {
  it('turns a code into a flag and ignores junk', () => {
    expect(countryFlag('us')).toBe('🇺🇸');
    expect(countryFlag('USA')).toBe('');
    expect(countryFlag(null)).toBe('');
  });
});

describe('assessUsers', () => {
  it('marks an engaged, clean account as real', () => {
    const u = user();
    expect(assessUsers([u], { now: NOW }).get(u.id)).toEqual({ status: 'real', flags: [] });
  });

  it('sends throwaway domains to review', () => {
    const u = user({ email: 'x@mailinator.com' });
    const r = assessUsers([u], { now: NOW }).get(u.id);
    expect(r.status).toBe('review');
    expect(r.flags.map((f) => f.key)).toContain('disposable');
  });

  it('catches gmail aliases of one inbox', () => {
    const a = user({ email: 'john.doe@gmail.com' });
    const b = user({ email: 'johndoe+2@gmail.com' });
    const res = assessUsers([a, b], { now: NOW });
    expect(res.get(a.id).flags.map((f) => f.key)).toContain('alias');
    expect(res.get(b.id).status).toBe('review');
  });

  it('treats two accounts on one IP as low and three as high', () => {
    const two = [user({ signup_ip: '1.1.1.1' }), user({ signup_ip: '1.1.1.1' })];
    expect(assessUsers(two, { now: NOW }).get(two[0].id)).toMatchObject({ status: 'real' });
    expect(assessUsers(two, { now: NOW }).get(two[0].id).flags[0].key).toBe('ip-shared');
    const three = [...two, user({ signup_ip: '1.1.1.1' })];
    expect(assessUsers(three, { now: NOW }).get(three[2].id).status).toBe('review');
  });

  it('flags a signup burst', () => {
    const burst = [0, 60000, 120000].map((ms) => user({ created_at: daysAgo(5, ms) }));
    const r = assessUsers(burst, { now: NOW }).get(burst[1].id);
    expect(r.flags.map((f) => f.key)).toContain('burst');
  });

  it('calls demo-only accounts that never returned inactive, not fake', () => {
    const u = user({ own_campaigns: 0, own_entities: 0, own_sessions: 0, active_days: 1 });
    expect(assessUsers([u], { now: NOW }).get(u.id).status).toBe('inactive');
  });

  it('gives brand-new accounts time before judging them', () => {
    const u = user({ created_at: daysAgo(1), own_campaigns: 0, own_entities: 0, own_sessions: 0, active_days: 1 });
    expect(assessUsers([u], { now: NOW }).get(u.id)).toEqual({ status: 'new', flags: [] });
  });

  it('flags unconfirmed email signups only for the email provider', () => {
    const e = user({ provider: 'email', email_confirmed_at: null });
    const g = user({ provider: 'google', email_confirmed_at: null });
    const res = assessUsers([e, g], { now: NOW });
    expect(res.get(e.id).flags.map((f) => f.key)).toContain('unconfirmed');
    expect(res.get(g.id).flags).toEqual([]);
  });

  it('never flags admins', () => {
    const u = user({ is_admin: true, email: 'x@mailinator.com', own_campaigns: 0, own_entities: 0, own_sessions: 0, active_days: 0 });
    expect(assessUsers([u], { now: NOW }).get(u.id)).toEqual({ status: 'real', flags: [] });
  });
});

describe('signup trend', () => {
  it('buckets signups per day and splits activated', () => {
    const users = [
      user({ created_at: daysAgo(0) }),
      user({ created_at: daysAgo(0), own_campaigns: 0, own_entities: 0, own_sessions: 0 }),
      user({ created_at: daysAgo(2) }),
      user({ created_at: daysAgo(40) }),
    ];
    const trend = buildSignupTrend(users, { days: 7, now: NOW });
    expect(trend).toHaveLength(7);
    const last = trend[trend.length - 1];
    expect(last).toMatchObject({ signups: 2, activated: 1, notActivated: 1 });
    expect(trend.reduce((n, b) => n + b.signups, 0)).toBe(3);
  });

  it('summarizes a window with an activation rate', () => {
    const users = [user({ created_at: daysAgo(1) }), user({ created_at: daysAgo(2), own_campaigns: 0, own_entities: 0, own_sessions: 0 }), user({ created_at: daysAgo(20) })];
    expect(summarizeSignups(users, { days: 7, now: NOW })).toEqual({ signups: 2, activated: 1, rate: 0.5 });
    expect(summarizeSignups([], { days: 7, now: NOW }).rate).toBeNull();
    expect(isActivated({})).toBe(false);
  });
});

describe('normalizeAdminUser', () => {
  it('fills gaps from an older admin-api response', () => {
    const n = normalizeAdminUser({ id: 'x', campaigns: 2, entities: 5, sessions: 1, last_sign_in_at: '2026-11-01T00:00:00Z' });
    expect(n).toMatchObject({ own_campaigns: 2, own_entities: 5, own_sessions: 1, login_count: null, active_days: null, insights: false, last_active_at: '2026-11-01T00:00:00Z' });
  });
  it('keeps real insight fields', () => {
    const n = normalizeAdminUser({ id: 'x', insights: true, campaigns: 2, own_campaigns: 1, login_count: 3, active_days: 2 });
    expect(n).toMatchObject({ own_campaigns: 1, login_count: 3, active_days: 2, insights: true });
  });
});

describe('freshSignups', () => {
  it('announces each signup once, even if a poll returns it again', () => {
    const first = freshSignups([{ id: 'b' }, { id: 'a' }], []);
    expect(first.fresh.map((s) => s.id)).toEqual(['b', 'a']);
    const again = freshSignups([{ id: 'b' }], first.ids);
    expect(again.fresh).toEqual([]);
    const next = freshSignups([{ id: 'c' }, { id: 'b' }], again.ids);
    expect(next.fresh.map((s) => s.id)).toEqual(['c']);
    expect(next.ids).toEqual(['c', 'b', 'a']);
  });
  it('caps the remembered ids', () => {
    const { ids } = freshSignups([{ id: 'n' }], ['a', 'b', 'c'], 2);
    expect(ids).toEqual(['n', 'a']);
  });
});

describe('signInsRecorded', () => {
  it('is false when every count is zero or missing (audit log not stored)', () => {
    expect(signInsRecorded([{ login_count: 0 }, { login_count: null }, {}])).toBe(false);
    expect(signInsRecorded([])).toBe(false);
  });
  it('is true once anyone has a recorded sign-in', () => {
    expect(signInsRecorded([{ login_count: 0 }, { login_count: 2 }])).toBe(true);
  });
});
