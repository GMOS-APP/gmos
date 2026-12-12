// Entity status values (same list as the Entity Detail page's status picker).
export const ENTITY_STATUSES = ['active', 'inactive', 'dead', 'destroyed', 'resolved', 'unknown'];

/** Filter entities by status; '' / null means all. A missing status counts as active. */
export function filterByStatus(entities, status) {
  if (!status) return entities;
  return entities.filter((e) => (e.status || 'active') === status);
}
