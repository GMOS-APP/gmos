// PostgREST returns at most 1,000 rows per request. This pages through a query
// with .range() until a short page comes back, so big campaigns don't silently
// lose rows. `makeQuery` must return a FRESH builder on every call (builders
// are mutable). Sorting should be set on it; add a stable tiebreaker upstream.
export const PAGE_SIZE = 1000;
const MAX_PAGES = 200; // safety valve: 200k rows

export async function fetchAllPages(makeQuery, pageSize = PAGE_SIZE) {
  const rows = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * pageSize;
    const { data, error } = await makeQuery().range(from, from + pageSize - 1);
    if (error) throw error;
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < pageSize) break;
  }
  return rows;
}
