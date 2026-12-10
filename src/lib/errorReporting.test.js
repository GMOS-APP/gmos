import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  parseDsn, parseStack, stripQuery, scrub, buildEvent, buildEnvelope, captureError,
  _resetForTests, MAX_EVENTS_PER_PAGE,
} from './errorReporting';

const DSN = 'https://abc123@o42.ingest.us.sentry.io/987';

describe('parseDsn', () => {
  it('builds the envelope url', () => {
    expect(parseDsn(DSN)).toEqual({
      key: 'abc123',
      project: '987',
      host: 'o42.ingest.us.sentry.io',
      envelopeUrl: 'https://o42.ingest.us.sentry.io/api/987/envelope/?sentry_key=abc123&sentry_version=7',
    });
  });
  it('rejects junk', () => {
    expect(parseDsn('')).toBeNull();
    expect(parseDsn(undefined)).toBeNull();
    expect(parseDsn('not a url')).toBeNull();
    expect(parseDsn('https://o42.ingest.sentry.io/987')).toBeNull();
    expect(parseDsn('https://k@o42.ingest.sentry.io/abc')).toBeNull();
  });
});

describe('payload building', () => {
  it('strips query strings and hashes', () => {
    expect(stripQuery('https://x.app/a/b?token=1#h')).toBe('https://x.app/a/b');
  });
  it('scrubs emails and tokens', () => {
    expect(scrub('fail for me@x.com')).toBe('fail for [email]');
    expect(scrub('bad ' + 'a'.repeat(40))).toBe('bad [token]');
  });
  it('parses V8 and Firefox stacks, oldest frame first', () => {
    const v8 = 'Error: x\n    at foo (https://gmos.app/assets/a.js?v=1:10:5)\n    at https://gmos.app/assets/a.js:20:7';
    const frames = parseStack(v8);
    expect(frames).toEqual([
      { function: '?', filename: 'https://gmos.app/assets/a.js', lineno: 20, colno: 7 },
      { function: 'foo', filename: 'https://gmos.app/assets/a.js', lineno: 10, colno: 5 },
    ]);
    expect(parseStack('bar@https://gmos.app/a.js:3:4')[0].function).toBe('bar');
  });
  it('builds an event and envelope with no user data', () => {
    const err = new TypeError('oops me@x.com');
    const ev = buildEvent(err, { release: '1.2', environment: 'production', url: 'https://gmos.app/p?secret=1', type: 'window.error' });
    expect(ev.exception.values[0].type).toBe('TypeError');
    expect(ev.exception.values[0].value).toBe('oops [email]');
    expect(ev.request.url).toBe('https://gmos.app/p');
    expect(ev.user).toBeUndefined();
    const lines = buildEnvelope(ev, DSN).split('\n');
    expect(lines).toHaveLength(3);
    expect(JSON.parse(lines[0]).dsn).toBe(DSN);
    expect(JSON.parse(lines[1])).toEqual({ type: 'event' });
    expect(JSON.parse(lines[2]).event_id).toBe(ev.event_id);
  });
  it('handles non-Error values', () => {
    expect(buildEvent('plain string').exception.values[0].value).toBe('plain string');
  });
});

describe('captureError', () => {
  beforeEach(() => _resetForTests());

  it('is a no-op without a DSN', () => {
    const f = vi.fn(() => Promise.resolve());
    expect(captureError(new Error('a'), {}, { dsn: '', fetch: f })).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it('posts once and dedupes repeats', () => {
    const f = vi.fn(() => Promise.resolve());
    const o = { dsn: DSN, fetch: f, url: 'https://gmos.app/x' };
    const err = new Error('same');
    expect(captureError(err, {}, o)).toBe(true);
    expect(captureError(err, {}, o)).toBe(false);
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][0]).toContain('/api/987/envelope/');
  });
  it('caps events per page load', () => {
    const f = vi.fn(() => Promise.resolve());
    for (let i = 0; i < MAX_EVENTS_PER_PAGE + 5; i++) captureError(new Error('e' + i), {}, { dsn: DSN, fetch: f });
    expect(f).toHaveBeenCalledTimes(MAX_EVENTS_PER_PAGE);
  });
  it('never throws when fetch fails', () => {
    const f = vi.fn(() => { throw new Error('net'); });
    expect(() => captureError(new Error('z'), {}, { dsn: DSN, fetch: f })).not.toThrow();
  });
});
