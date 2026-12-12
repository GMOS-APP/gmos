import { describe, it, expect } from 'vitest';
import { filterByStatus } from './entityFilters';

const list = [{ id: 1, status: 'dead' }, { id: 2 }, { id: 3, status: 'active' }];

describe('filterByStatus', () => {
  it('returns everything for All', () => {
    expect(filterByStatus(list, '')).toHaveLength(3);
  });
  it('filters by status and treats a missing status as active', () => {
    expect(filterByStatus(list, 'active').map((e) => e.id)).toEqual([2, 3]);
    expect(filterByStatus(list, 'dead').map((e) => e.id)).toEqual([1]);
  });
});
