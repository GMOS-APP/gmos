import React, { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { createPageUrl } from '@/utils';
import EntityQuickViewModal from '@/components/common/EntityQuickViewModal';
import { GoalsChecklist, ScenesList, SecretsChecklist, secretsHeading } from '@/components/session/PrepChecklists';
import { normalizeSecrets } from '@/lib/sessionPrep';

function preprocessMentions(text, entityMap, campaignId) {
  if (!text) return text;
  return text.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, (_, id, name) => {
    const path = createPageUrl('EntityDetail') + `?id=${id}&campaign_id=${campaignId}`;
    return `[@${name}](${path})`;
  });
}

function Section({ title, children }) {
  if (!children) return null;
  return (
    <div className="py-5 border-b border-zinc-100 dark:border-zinc-800/60 last:border-b-0">
      <h3 className="text-[10px] font-bold uppercase tracking-widest text-amber-500 dark:text-amber-400 mb-3">
        {title}
      </h3>
      {children}
    </div>
  );
}

function MentionButton({ entity, campaignId, children }) {
  const [open, setOpen] = useState(false);
  const [anchorRect, setAnchorRect] = useState(null);
  const btnRef = useRef(null);
  return (
    <>
      <button
        ref={btnRef}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAnchorRect(btnRef.current?.getBoundingClientRect()); setOpen(true); }}
        className="text-amber-600 dark:text-amber-400 hover:text-amber-500 dark:hover:text-amber-300 underline decoration-dotted underline-offset-2 font-medium cursor-pointer"
      >
        {children}
      </button>
      <EntityQuickViewModal entity={entity} campaignId={campaignId} open={open} onOpenChange={setOpen} anchorRect={anchorRect} />
    </>
  );
}

export function MDText({ text, entityMap, campaignId }) {
  if (!text) return null;
  const processed = preprocessMentions(text, entityMap, campaignId);
  return (
    <ReactMarkdown
      components={{
        p: ({ children }) => <p className="mb-2 last:mb-0 dark:text-zinc-300 text-zinc-700 leading-relaxed text-sm">{children}</p>,
        ul: ({ children }) => <ul className="list-disc list-outside pl-4 mb-3 dark:text-zinc-300 text-zinc-700 text-sm space-y-1.5">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal list-outside pl-4 mb-3 dark:text-zinc-300 text-zinc-700 text-sm space-y-1.5">{children}</ol>,
        li: ({ children }) => <li className="leading-relaxed pl-0.5">{children}</li>,
        strong: ({ children }) => <strong className="dark:text-white text-zinc-900 font-semibold">{children}</strong>,
        em: ({ children }) => <em className="dark:text-zinc-400 text-zinc-500 italic">{children}</em>,
        h1: ({ children }) => <h1 className="text-base font-bold dark:text-zinc-100 text-zinc-900 mb-2 mt-3 first:mt-0">{children}</h1>,
        h2: ({ children }) => <h2 className="text-sm font-bold dark:text-zinc-200 text-zinc-800 mb-1.5 mt-3 first:mt-0">{children}</h2>,
        h3: ({ children }) => <h3 className="text-xs font-semibold dark:text-zinc-300 text-zinc-700 mb-1 mt-2 first:mt-0">{children}</h3>,
        a: ({ href, children }) => {
          const params = href ? new URLSearchParams(href.split('?')[1]) : null;
          const entityId = params?.get('id');
          const entity = entityId ? entityMap[entityId] : null;
          if (entity) return <MentionButton entity={entity} campaignId={campaignId}>{children}</MentionButton>;
          return <a href={href} className="text-amber-600 dark:text-amber-400 underline decoration-dotted underline-offset-2 font-medium">{children}</a>;
        },
      }}
    >
      {processed}
    </ReactMarkdown>
  );
}

function EntityChips({ ids, entityMap }) {
  const entities = (ids || []).map(id => entityMap[id]).filter(Boolean);
  if (!entities.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mb-3">
      {entities.map(e => (
        <span
          key={e.id}
          className="text-xs px-2.5 py-1 rounded-full border dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300 bg-zinc-100 border-zinc-200 text-zinc-700 font-medium"
        >
          {e.name}
        </span>
      ))}
    </div>
  );
}

export default function SessionNotesDisplay({ session, entities = [], campaignId }) {
  if (!session) return null;

  const entityMap = Object.fromEntries(entities.map(e => [e.id, e]));

  const scenes = (session.potential_scenes || []).filter(Boolean);
  const secrets = normalizeSecrets(session.secrets_and_clues);
  const goals = (session.session_goals || []).filter((g) => g && (typeof g === 'string' ? g : g.text));

  const hasContent = scenes.length > 0 || secrets.length > 0 || goals.length > 0 || session.strong_start || session.previous_session_recap ||
    session.location_notes || session.npc_notes || session.monster_notes ||
    session.event_notes || session.thread_notes || session.treasure_notes ||
    (session.npc_ids?.length > 0) || (session.creature_ids?.length > 0) ||
    (session.planned_locations?.length > 0) || (session.planned_encounters?.length > 0) ||
    (session.planned_events?.length > 0) || (session.thread_ids?.length > 0);

  if (!hasContent) {
    return (
      <div className="flex flex-col items-center justify-center h-48 dark:text-zinc-500 text-zinc-400 gap-2">
        <p className="text-sm">No prep data yet.</p>
        <p className="text-xs dark:text-zinc-600 text-zinc-400">Fill in the Prep tab to see your session notes here.</p>
      </div>
    );
  }

  return (
    <div className="px-5">

      {session.previous_session_recap && (
        <Section title="📜 Previously…">
          <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
            <MDText entityMap={entityMap} campaignId={campaignId} text={session.previous_session_recap} />
          </div>
        </Section>
      )}

      {session.strong_start && (
        <Section title="⚡ Strong Start">
          <div className="gm-callout p-3.5">
            <MDText entityMap={entityMap} campaignId={campaignId} text={session.strong_start} />
          </div>
        </Section>
      )}

      {goals.length > 0 && (
        <Section title={`🎯 Goals · ${goals.filter((g) => typeof g === 'object' && g.completed).length} of ${goals.length} done`}>
          <GoalsChecklist session={session} />
        </Section>
      )}

      {scenes.length > 0 && (
        <Section title="🎬 Scenes">
          <ScenesList scenes={scenes} />
        </Section>
      )}

      {secrets.length > 0 && (
        <Section title={`🔍 ${secretsHeading(session.secrets_and_clues)}`}>
          <SecretsChecklist session={session} />
        </Section>
      )}

      {(session.planned_events?.length > 0 || session.event_notes) && (
        <Section title="🗓 Events">
          <EntityChips ids={session.planned_events} entityMap={entityMap} />
          {session.event_notes && <MDText entityMap={entityMap} campaignId={campaignId} text={session.event_notes} />}
        </Section>
      )}

      {(session.planned_locations?.length > 0 || session.location_notes) && (
        <Section title="🗺️ Locations">
          <EntityChips ids={session.planned_locations} entityMap={entityMap} />
          {session.location_notes && <MDText entityMap={entityMap} campaignId={campaignId} text={session.location_notes} />}
        </Section>
      )}

      {(session.npc_ids?.length > 0 || session.npc_notes) && (
        <Section title="👤 NPCs">
          <EntityChips ids={session.npc_ids} entityMap={entityMap} />
          {session.npc_notes && <MDText entityMap={entityMap} campaignId={campaignId} text={session.npc_notes} />}
        </Section>
      )}

      {(session.planned_encounters?.length > 0 || session.creature_ids?.length > 0 || session.monster_notes) && (
        <Section title="⚔️ Encounters & Creatures">
          <EntityChips ids={session.planned_encounters} entityMap={entityMap} />
          <EntityChips ids={session.creature_ids} entityMap={entityMap} />
          {session.monster_notes && <MDText entityMap={entityMap} campaignId={campaignId} text={session.monster_notes} />}
        </Section>
      )}

      {(session.thread_ids?.length > 0 || session.thread_notes) && (
        <Section title="🧵 Threads">
          <EntityChips ids={session.thread_ids} entityMap={entityMap} />
          {session.thread_notes && <MDText entityMap={entityMap} campaignId={campaignId} text={session.thread_notes} />}
        </Section>
      )}

      {session.treasure_notes && (
        <Section title="💰 Rewards">
          <MDText entityMap={entityMap} campaignId={campaignId} text={session.treasure_notes} />
        </Section>
      )}

    </div>
  );
}
