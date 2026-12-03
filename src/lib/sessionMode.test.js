import { describe, it, expect } from 'vitest';
import { sessionMode, modeTargetSession } from './sessionMode';

const s = (n, status) => ({ id: `s${n}`, session_number: n, status });

describe('sessionMode', () => {
  it('is RUN only while a session is in progress', () => {
    expect(sessionMode('prep', [s(1, 'in_progress')])).toBe('session');
    expect(sessionMode('session', [s(1, 'in_progress')])).toBe('session');
  });
  it('ignores a stale stored "session" mode when nothing is live', () => {
    expect(sessionMode('session', [s(1, 'planned')])).toBe('prep');
    expect(sessionMode('session', [])).toBe('prep');
  });
  it('is DEBRIEF while a played session awaits its debrief', () => {
    expect(sessionMode('debrief', [s(1, 'completed')])).toBe('debrief');
  });
  it('drops a stale debrief once everything is debriefed', () => {
    expect(sessionMode('debrief', [s(1, 'debriefed'), s(2, 'planned')])).toBe('prep');
  });
  it('defaults to PREP', () => {
    expect(sessionMode(undefined, undefined)).toBe('prep');
  });
});

describe('modeTargetSession', () => {
  const list = [s(3, 'planned'), s(1, 'debriefed'), s(2, 'completed'), s(4, 'planned')];
  it('opens the live session in RUN', () => {
    expect(modeTargetSession('session', [...list, s(5, 'in_progress')])?.id).toBe('s5');
  });
  it('opens the latest session awaiting debrief in DEBRIEF', () => {
    expect(modeTargetSession('debrief', list)?.id).toBe('s2');
  });
  it('opens the next planned session in PREP', () => {
    expect(modeTargetSession('prep', list)?.id).toBe('s3');
  });
  it('falls back to the latest session, or nothing', () => {
    expect(modeTargetSession('prep', [s(1, 'debriefed'), s(2, 'debriefed')])?.id).toBe('s2');
    expect(modeTargetSession('prep', [])).toBeUndefined();
  });
});
