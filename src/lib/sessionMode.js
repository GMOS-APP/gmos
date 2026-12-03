// The campaign's PREP / RUN / DEBRIEF mode, worked out from its sessions.
//
// campaigns.active_mode is a stored hint that can go stale (a session deleted or
// reset while live, a demo rebuilt, an older client), which left the taskbar saying
// RUN while no session was running. The sessions themselves are the truth:
//   RUN      a session is in progress
//   DEBRIEF  the campaign is in debrief and a played session still awaits its debrief
//   PREP     otherwise
// Session status runs planned → in_progress → completed → debriefed.

/**
 * @param {string | null | undefined} activeMode campaigns.active_mode
 * @param {Array<{ status?: string }>} sessions
 * @returns {'prep' | 'session' | 'debrief'}
 */
export function sessionMode(activeMode, sessions = []) {
  if (sessions.some((s) => s.status === 'in_progress')) return 'session';
  if (activeMode === 'debrief' && sessions.some((s) => s.status === 'completed')) return 'debrief';
  return 'prep';
}

/**
 * The session the mode badge should open: the live one, the one awaiting a
 * debrief, the next planned one, else the latest.
 * @template {{ status?: string, session_number?: number }} S
 * @param {'prep' | 'session' | 'debrief'} mode
 * @param {S[]} sessions
 * @returns {S | undefined}
 */
export function modeTargetSession(mode, sessions = []) {
  const byNumber = [...sessions].sort((a, b) => (a.session_number || 0) - (b.session_number || 0));
  const latest = byNumber[byNumber.length - 1];
  if (mode === 'session') return byNumber.find((s) => s.status === 'in_progress');
  if (mode === 'debrief') return [...byNumber].reverse().find((s) => s.status === 'completed') || latest;
  return byNumber.find((s) => s.status === 'planned') || latest;
}
