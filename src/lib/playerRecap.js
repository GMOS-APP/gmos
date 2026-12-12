// Which session recap the public Player View shows as "Previously…" and in
// "The story so far".
//
// A session's `previous_session_recap` describes the session BEFORE it. So the
// recap of the latest played session sits on the NEXT, not-yet-played session.
// When that next session has a recap, it is the freshest "Previously…". When
// it doesn't, we fall back to the latest played session's own recap (one
// session behind, the old behavior).
//
// Session statuses: planned, in_progress, completed, debriefed.

const PLAYED = new Set(['completed', 'debriefed']);
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * @param {Array<{session_number:number,title?:string,date?:string,status?:string,previous_session_recap?:string}>} sessions any order
 * @returns {{ previously: string, journal: Array<{key:string,session_number:number,title?:string,date?:string,recap:string,isNext:boolean}> }}
 */
export function selectPlayerRecaps(sessions) {
  const list = Array.isArray(sessions) ? sessions : [];
  const played = list
    .filter((s) => PLAYED.has(s.status))
    .sort((a, b) => b.session_number - a.session_number);
  const latestPlayed = played[0] || null;

  // The next upcoming session: the lowest planned number after the latest played one.
  const upcoming = latestPlayed
    ? list
        .filter((s) => s.status === 'planned' && s.session_number > latestPlayed.session_number)
        .sort((a, b) => a.session_number - b.session_number)[0] || null
    : null;
  const nextRecap = upcoming ? text(upcoming.previous_session_recap) : '';

  const previously = nextRecap || text(latestPlayed?.previous_session_recap);

  const journal = [];
  const seenRecaps = new Set();
  const push = (s, isNext) => {
    const recap = text(s.previous_session_recap);
    if (!recap || seenRecaps.has(recap)) return;
    seenRecaps.add(recap);
    journal.push({ key: `s${s.session_number}`, session_number: s.session_number, title: s.title, date: s.date, recap, isNext });
  };
  if (upcoming) push(upcoming, true);
  for (const s of played) push(s, false);

  return { previously, journal };
}
