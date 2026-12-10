import { describe, it, expect, vi } from 'vitest';

vi.mock('@/api/supabaseClient', () => ({ supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'k' }));

const { enabledProviders, providerLabel, DEFAULT_PROVIDERS } = await import('./authProviders');

describe('enabledProviders', () => {
  it('reads the external map from /auth/v1/settings', () => {
    expect(enabledProviders({ external: { google: true, discord: true, github: false } }))
      .toEqual({ google: true, discord: true });
    expect(enabledProviders({ external: { google: true, discord: false } }))
      .toEqual({ google: true, discord: false });
  });

  it('falls back to Google only when the reply is missing or odd', () => {
    expect(enabledProviders(null)).toEqual(DEFAULT_PROVIDERS);
    expect(enabledProviders({})).toEqual(DEFAULT_PROVIDERS);
    expect(enabledProviders('nope')).toEqual(DEFAULT_PROVIDERS);
  });

  it('only treats a literal true as enabled', () => {
    expect(enabledProviders({ external: { google: 'yes', discord: 1 } })).toEqual({ google: false, discord: false });
  });
});

describe('providerLabel', () => {
  it('names known providers and capitalizes others', () => {
    expect(providerLabel('google')).toBe('Google');
    expect(providerLabel('discord')).toBe('Discord');
    expect(providerLabel(undefined)).toBe('Email');
    expect(providerLabel('github')).toBe('Github');
  });
});
