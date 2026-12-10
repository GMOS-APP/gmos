import { describe, it, expect } from 'vitest';
import { fetchAllPages } from './fetchAllPages';

function fakeTable(total) {
  const calls = [];
  const make = () => ({
    range(from, to) {
      calls.push([from, to]);
      const n = Math.max(0, Math.min(to, total - 1) - from + 1);
      return Promise.resolve({ data: Array.from({ length: n }, (_, i) => ({ id: from + i })), error: null });
    },
  });
  return { make, calls };
}

describe('fetchAllPages', () => {
  it('returns a single short page without a second request', async () => {
    const t = fakeTable(5);
    expect(await fetchAllPages(t.make)).toHaveLength(5);
    expect(t.calls).toEqual([[0, 999]]);
  });

  it('pages through more than 1000 rows', async () => {
    const t = fakeTable(2350);
    const rows = await fetchAllPages(t.make);
    expect(rows).toHaveLength(2350);
    expect(rows[2349].id).toBe(2349);
    expect(t.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it('makes one extra request when the total is an exact multiple', async () => {
    const t = fakeTable(2000);
    expect(await fetchAllPages(t.make)).toHaveLength(2000);
    expect(t.calls).toHaveLength(3);
  });

  it('throws query errors', async () => {
    const make = () => ({ range: () => Promise.resolve({ data: null, error: new Error('boom') }) });
    await expect(fetchAllPages(make)).rejects.toThrow('boom');
  });
});
