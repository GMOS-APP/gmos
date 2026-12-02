import React from 'react';
import { Link } from 'react-router-dom';
import { Play, NotebookPen, CalendarPlus, ArrowRight } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { track } from '@/lib/analytics';

const fmtDate = (d) => {
  if (!d) return '';
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

const sessionUrl = (campaignId, sessionId) => createPageUrl('SessionPage') + `?id=${campaignId}&session_id=${sessionId}`;

/**
 * "Continue where you left off": the most recently touched campaign and the
 * session to pick up (join / prep / plan the next one).
 * @param {{ resume: { campaign: any, kind: 'join'|'prep'|'plan', session: any } | null }} props
 */
export default function ResumeCard({ resume }) {
  if (!resume) return null;
  const { campaign, kind, session } = resume;

  let headline;
  let primary;
  if (kind === 'join') {
    headline = <>Session {session.session_number} is in progress{session.title ? <> · <em className="not-italic">{session.title}</em></> : null}</>;
    primary = { to: sessionUrl(campaign.id, session.id), label: 'Join session', Icon: Play };
  } else if (kind === 'prep') {
    const when = fmtDate(session.date);
    headline = <>Next: Session {session.session_number}{session.title ? <> · {session.title}</> : null}{when ? <> · {when}</> : null}</>;
    primary = { to: sessionUrl(campaign.id, session.id), label: 'Prep session', Icon: NotebookPen };
  } else {
    headline = session ? <>Last played Session {session.session_number}{session.title ? <> · {session.title}</> : null}</> : <>No sessions yet</>;
    primary = { to: createPageUrl('SessionBrowser') + `?campaign_id=${campaign.id}`, label: session ? 'Plan next session' : 'Plan a session', Icon: CalendarPlus };
  }

  return (
    <section className="rounded-sm border border-zinc-900 dark:border-zinc-700 bg-white dark:bg-zinc-900/60 border-l-[3px] border-l-amber-500 dark:border-l-amber-500 px-5 py-4 sm:px-6 sm:py-5">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">Continue where you left off</p>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-100 truncate">{campaign.name}</h2>
          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">{headline}</p>
          {kind !== 'plan' && session?.strong_start && (
            <p className="mt-1 text-sm text-zinc-500 line-clamp-1">{session.strong_start}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to={primary.to}
            onClick={() => track('welcome_resume_clicked', { kind })}
            className="gm-btn-solid inline-flex items-center gap-1.5 h-9 px-4 rounded-sm bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold transition-colors"
          >
            <primary.Icon className="w-4 h-4" /> {primary.label}
          </Link>
          <Link
            to={createPageUrl('CampaignDashboard') + `?id=${campaign.id}`}
            onClick={() => track('welcome_resume_clicked', { kind: 'open' })}
            className="gm-btn-flat inline-flex items-center gap-1.5 h-9 px-4 rounded-sm border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-medium transition-colors"
          >
            Open campaign <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
