import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { track } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import Panel from './Panel';

const DISMISS_KEY = 'gmos_welcome_checklist_dismissed';

const readDismissed = () => {
  try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
};

// Where each step happens. `campaign` is the user's first own campaign (or null).
const hrefFor = (key, campaign) => {
  if (!campaign) return null;
  const id = campaign.id;
  switch (key) {
    case 'entity': return createPageUrl('EntityBrowser') + `?campaign_id=${id}`;
    case 'plan':
    case 'run': return createPageUrl('SessionBrowser') + `?campaign_id=${id}`;
    case 'share': return createPageUrl('CampaignDashboard') + `?id=${id}`;
    default: return null;
  }
};

/**
 * Getting-started checklist. Hidden once every step is done or after dismissal.
 * @param {{ items: Array<{key: string, label: string, done: boolean, campaign: any}>, onNewCampaign: () => void }} props
 */
export default function GettingStarted({ items, onNewCampaign }) {
  const [dismissed, setDismissed] = useState(readDismissed);
  const doneCount = items.filter((i) => i.done).length;
  if (dismissed || doneCount === items.length) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* storage unavailable */ }
    setDismissed(true);
  };

  return (
    <Panel
      title={<>Get started · {doneCount}/{items.length}</>}
      action={(
        <button type="button" onClick={dismiss} aria-label="Hide checklist" title="Hide checklist"
          className="p-1 -m-1 rounded-sm text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    >
      <div className="h-1 rounded-full bg-zinc-200 dark:bg-zinc-800 mb-3 overflow-hidden">
        <div className="h-full bg-amber-500 transition-all" style={{ width: `${(doneCount / items.length) * 100}%` }} />
      </div>
      <ul className="space-y-1">
        {items.map((item) => {
          const href = item.done ? null : hrefFor(item.key, item.campaign);
          const onClick = () => track('welcome_checklist_item', { key: item.key });
          const body = (
            <>
              <span className={cn(
                'w-4 h-4 shrink-0 rounded-full border flex items-center justify-center',
                item.done ? 'bg-amber-500 border-amber-500 text-zinc-950' : 'border-zinc-300 dark:border-zinc-600',
              )}>
                {item.done && <Check className="w-3 h-3" strokeWidth={3} />}
              </span>
              <span className={cn('text-sm', item.done ? 'text-zinc-400 line-through' : 'text-zinc-800 dark:text-zinc-200')}>{item.label}</span>
            </>
          );
          const rowClass = 'flex w-full items-center gap-2.5 py-1 -mx-1.5 px-1.5 rounded-sm text-left';
          return (
            <li key={item.key}>
              {item.key === 'campaign' && !item.done ? (
                <button type="button" onClick={() => { onClick(); onNewCampaign(); }} className={cn(rowClass, 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60')}>{body}</button>
              ) : href ? (
                <Link to={href} onClick={onClick} className={cn(rowClass, 'hover:bg-zinc-100 dark:hover:bg-zinc-800/60')}>{body}</Link>
              ) : (
                <div className={rowClass}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
