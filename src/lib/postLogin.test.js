import { describe, it, expect, beforeEach } from 'vitest';
import { safeNext, rememberNext, consumeNext, loginHref } from './postLogin';

describe('postLogin', () => {
  beforeEach(() => sessionStorage.clear());

  it('accepts only same-site paths', () => {
    expect(safeNext('/Upgrade?plan=monthly')).toBe('/Upgrade?plan=monthly');
    expect(safeNext('//evil.example')).toBeNull();
    expect(safeNext('/\\evil.example')).toBeNull();
    expect(safeNext('https://evil.example')).toBeNull();
    expect(safeNext(null)).toBeNull();
  });

  it('remembers a target once and ignores home and login', () => {
    rememberNext('/blog/some-post');
    expect(consumeNext()).toBe('/blog/some-post');
    expect(consumeNext()).toBeNull();
    rememberNext('/');
    rememberNext('/login?next=/x');
    expect(consumeNext()).toBeNull();
  });

  it('builds login links that come back', () => {
    expect(loginHref('/Upgrade?plan=yearly')).toBe('/login?next=%2FUpgrade%3Fplan%3Dyearly');
    expect(loginHref('/')).toBe('/login');
    expect(loginHref('https://evil.example')).toBe('/login');
  });
});
