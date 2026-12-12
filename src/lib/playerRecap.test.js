import { describe, it, expect } from 'vitest';
import { selectPlayerRecaps } from './playerRecap';

const s = (n, status, recap, extra = {}) => ({ session_number: n, status, previous_session_recap: recap, ...extra });

describe('selectPlayerRecaps', () => {
  it('uses the next session recap as Previously when present', () => {
    const r = selectPlayerRecaps([s(3, 'planned', 'About session 2'), s(2, 'debriefed', 'About session 1'), s(1, 'completed', '')]);
    expect(r.previously).toBe('About session 2');
    expect(r.journal.map((j) => j.recap)).toEqual(['About session 2', 'About session 1']);
    expect(r.journal[0].isNext).toBe(true);
  });

  it('falls back to the latest played recap when the next session has none', () => {
    const r = selectPlayerRecaps([s(3, 'planned', '  '), s(2, 'debriefed', 'About session 1')]);
    expect(r.previously).toBe('About session 1');
    expect(r.journal).toHaveLength(1);
  });

  it('works without any planned session', () => {
    const r = selectPlayerRecaps([s(2, 'completed', 'R2'), s(1, 'debriefed', 'R1')]);
    expect(r.previously).toBe('R2');
    expect(r.journal.map((j) => j.recap)).toEqual(['R2', 'R1']);
  });

  it('ignores planned sessions older than the latest played one and in-progress sessions', () => {
    const r = selectPlayerRecaps([s(5, 'in_progress', 'live'), s(4, 'debriefed', 'R4'), s(2, 'planned', 'stale')]);
    expect(r.previously).toBe('R4');
    expect(r.journal.map((j) => j.recap)).toEqual(['R4']);
  });

  it('picks the lowest upcoming planned session and skips duplicate text', () => {
    const r = selectPlayerRecaps([s(6, 'planned', 'later'), s(5, 'planned', 'same'), s(4, 'debriefed', 'same')]);
    expect(r.previously).toBe('same');
    expect(r.journal).toHaveLength(1);
  });

  it('returns nothing when there are no played sessions or bad input', () => {
    expect(selectPlayerRecaps([s(1, 'planned', 'x')])).toEqual({ previously: '', journal: [] });
    expect(selectPlayerRecaps(undefined)).toEqual({ previously: '', journal: [] });
  });
});
