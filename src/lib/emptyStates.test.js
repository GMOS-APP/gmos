import { describe, it, expect } from 'vitest';
import { emptyStateCopy } from './emptyStates';
import { ENTITY_TYPE_META } from './entityColors';

describe('emptyStateCopy', () => {
  it('has themed copy for every built-in entity type', () => {
    for (const key of Object.keys(ENTITY_TYPE_META)) {
      const copy = emptyStateCopy(key);
      expect(copy.title, key).not.toBe('Nothing here yet.');
      expect(copy.body.length, key).toBeGreaterThan(10);
    }
  });
  it('uses the all-entities copy when no type is picked', () => {
    expect(emptyStateCopy('').title).toBe('Your world is waiting.');
    expect(emptyStateCopy(null).title).toBe('Your world is waiting.');
  });
  it('builds a generic line for custom types from their label', () => {
    expect(emptyStateCopy('starships', 'Starships')).toEqual({ title: 'Nothing here yet.', body: 'No Starships yet. Add your first one.' });
    expect(emptyStateCopy('mystery').body).toBe('Add your first one to get started.');
  });
  it('covers the other campaign screens', () => {
    for (const k of ['campaigns', 'sessions', 'timeline', 'notes', 'maps', 'tables']) {
      expect(emptyStateCopy(k).title).not.toBe('Nothing here yet.');
    }
  });
});
