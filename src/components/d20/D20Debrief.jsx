import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Plus, RotateCcw, Undo2 } from 'lucide-react';
import { WorldEntity } from '@/api/entities';
import { D20Head } from '@/components/mascot/D20';
import Die from '@/components/mascot/Die';
import { MDText } from '@/components/session/SessionNotesDisplay';
import { EntityProposals, useEntityAdder } from '@/components/d20/EntityProposals';
import { useUpgrade } from '@/components/billing/UpgradeProvider';
import { useToast } from '@/components/ui/use-toast';
import { askD20, useD20Availability } from '@/lib/useD20';
import { d20EntityTypes, keepLineBreaks, plainForField, debriefChangeLine } from '@/lib/d20';
import { useEntityTypes } from '@/lib/entityTypes';
import { getEntityColors } from '@/lib/entityColors';
import { useCampaign } from '@/lib/CampaignContext';
import { useWindowManager } from '@/lib/WindowManager';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';

const STATUS_LABEL = { active: 'active', inactive: 'inactive', dead: 'dead', destroyed: 'destroyed', resolved: 'resolved', unknown: 'unknown' };
const SEEN_LABEL = { players_know: 'Players now know about it', players_suspect: 'Players now suspect it' };

const btn = 'inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md';
const btnMain = cn(btn, 'bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-60');
const btnQuiet = cn(btn, 'border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60');

function Section({ title, children }) {
  return (
    <div className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3">
      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">{title}</p>
      {children}
    </div>
  );
}

/** One proposed change to an existing entity: Apply writes it (and logs it); Undo puts it back. */
function ChangeCard({ change, entityMap, campaignId, onLog, onUnlog }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [applied, setApplied] = useState(null); // { before, line }
  const [saving, setSaving] = useState(false);
  const colors = getEntityColors(change.entity_type);

  const apply = async () => {
    setSaving(true);
    try {
      // Read the entity as it is now, so Undo restores exactly this.
      const [now] = await WorldEntity.filter({ id: change.entity_id });
      if (!now) throw new Error('That entry no longer exists.');
      const before = { status: now.status || 'active', visibility: now.visibility || 'gm_only', key_facts: now.key_facts || [] };
      const patch = {};
      if (change.status) patch.status = change.status;
      if (change.visibility) patch.visibility = change.visibility;
      if (change.fact) patch.key_facts = [...before.key_facts, plainForField(change.fact)];
      await WorldEntity.update(change.entity_id, patch);
      const line = debriefChangeLine(change);
      await onLog(line);
      setApplied({ before, patchKeys: Object.keys(patch), line });
      qc.invalidateQueries({ queryKey: ['entities', campaignId] });
    } catch (err) {
      toast({ title: 'Couldn\'t apply that change', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const undo = async () => {
    setSaving(true);
    try {
      const restore = Object.fromEntries(applied.patchKeys.map((k) => [k, applied.before[k]]));
      await WorldEntity.update(change.entity_id, restore);
      await onUnlog(applied.line);
      setApplied(null);
      qc.invalidateQueries({ queryKey: ['entities', campaignId] });
    } catch (err) {
      toast({ title: 'Couldn\'t undo that change', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={cn('rounded-md border p-3', applied ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/40')}>
      <p className={cn('text-[10px] font-bold uppercase tracking-widest', colors.text)}>{colors.label || change.entity_type}</p>
      <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{change.name}</p>
      <ul className="mt-1 space-y-0.5 text-xs text-zinc-700 dark:text-zinc-300">
        {change.status && <li>Status: <span className="text-zinc-500">{STATUS_LABEL[change.status_before] || change.status_before}</span> → <strong>{STATUS_LABEL[change.status]}</strong></li>}
        {change.fact && <li>New fact: {plainForField(change.fact)}</li>}
        {change.visibility && <li>{SEEN_LABEL[change.visibility]}</li>}
      </ul>
      {change.reason && <p className="mt-1 text-[11px] italic text-zinc-500">From your notes: {plainForField(change.reason)}</p>}
      <div className="mt-2">
        {applied ? (
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><Check className="h-3.5 w-3.5" /> Applied</span>
            <button type="button" onClick={undo} disabled={saving} className={btnQuiet}><Undo2 className="h-3.5 w-3.5" /> Undo</button>
          </span>
        ) : (
          <button type="button" onClick={apply} disabled={saving} className={btnMain}><Check className="h-3.5 w-3.5" /> {saving ? 'Applying…' : 'Apply'}</button>
        )}
      </div>
    </div>
  );
}

/**
 * "Debrief with D20" on a session's Debrief step. D20 reads the session's notes
 * and prep and proposes a recap, key events, a primer and changes to the world.
 * Text goes into the form unsaved (the GM saves as usual); entity changes apply
 * on click, are logged to the session's key events, and can be undone.
 */
export default function D20Debrief({ session, campaignId, entities = [], onUseSummary, onAddKeyEvent, onUsePrimer, onLog, onUnlog, keyEvents = [] }) {
  const { available, locked, consented } = useD20Availability();
  const { openUpgrade } = useUpgrade();
  const { campaign, system } = useCampaign();
  const { types } = useEntityTypes(campaign);
  const typesByKey = useMemo(() => Object.fromEntries((types || []).map((t) => [t.key, t])), [types]);
  const d20Types = useMemo(() => d20EntityTypes(types), [types]);
  const entityMap = useMemo(() => Object.fromEntries(entities.map((e) => [e.id, e])), [entities]);
  const adder = useEntityAdder(campaignId);
  const qc = useQueryClient();
  const wm = useWindowManager();
  const navigate = useNavigate();

  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(null);
  const [debrief, setDebrief] = useState(null);
  const [newItems, setNewItems] = useState([]);
  const [used, setUsed] = useState({ summary: false, primer: false });
  const abortRef = useRef(null);

  if (!available || !campaignId || !session?.id) return null;

  const openAsk = () => {
    const url = `${createPageUrl('AskD20')}?campaign_id=${campaignId}`;
    if (wm) wm.openWindow(url); else navigate(url);
  };

  const run = async () => {
    if (locked) { openUpgrade('d20'); return; }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true); setError(null); setStatus(''); setDebrief(null); setNewItems([]); setUsed({ summary: false, primer: false });
    try {
      await askD20({
        campaignId,
        sessionId: session.id,
        mode: 'debrief',
        message: extra.trim(),
        systemLabel: system?.label,
        entityTypes: d20Types,
        signal: ctrl.signal,
        onEvent: (event, data) => {
          if (event === 'status') setStatus(data?.text || '');
          else if (event === 'proposal' && data?.kind === 'debrief') setDebrief(data);
          else if (event === 'proposal' && data?.kind === 'entities') setNewItems((prev) => [...prev, ...(data.items || [])]);
          else if (event === 'error') setError(data?.message || 'D20 dropped the dice. Try again.');
        },
      });
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err?.message || 'D20 dropped the dice. Try again.');
    } finally {
      setBusy(false);
      setStatus('');
      qc.invalidateQueries({ queryKey: ['d20-status'] });
    }
  };

  const got = debrief || newItems.length > 0;
  const nothing = !busy && !error && debrief && !debrief.recap && !debrief.key_events.length && !debrief.changes.length && !newItems.length;

  return (
    <section aria-label="Debrief with D20" className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 sm:p-4 space-y-3">
      <div className="flex items-start gap-3">
        {busy ? <Die rolling size={36} /> : <D20Head face={error ? 'error' : got ? 'happy' : 'prompt'} size={36} />}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Debrief with D20</p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {busy ? (status || 'D20 is reading your session notes…')
              : 'D20 reads this session\'s notes and prep, then drafts the recap, key events, next-session primer and what changed in your world. Nothing is saved until you click.'}
          </p>
        </div>
      </div>

      {!consented && !locked ? (
        <p className="text-sm">
          <span className="text-zinc-700 dark:text-zinc-300">Turn D20 on first. </span>
          <button type="button" onClick={openAsk} className="text-xs font-semibold text-amber-600 dark:text-amber-400 underline">Meet D20</button>
        </p>
      ) : (
        <>
          {!got && !busy && (
            <textarea
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Anything else that happened? (optional) e.g. the party spared the kobolds, Mira betrayed them, they're camped at the old mill."
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {busy ? (
              <button type="button" onClick={() => abortRef.current?.abort()} className={btnQuiet}>Stop</button>
            ) : got ? (
              <button type="button" onClick={run} className={btnQuiet}><RotateCcw className="h-3.5 w-3.5" /> Debrief again</button>
            ) : (
              <button type="button" onClick={run} className={btnMain}><D20Head face="prompt" size={14} animate={false} /> {locked ? 'Get GM/OS+ to debrief with D20' : 'Debrief with D20'}</button>
            )}
          </div>
        </>
      )}

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {nothing && <p className="text-sm text-zinc-600 dark:text-zinc-400">D20 didn't find enough in this session's notes to debrief. Add a few lines about what happened and try again.</p>}

      {debrief?.recap && (
        <Section title="Recap">
          <MDText text={keepLineBreaks(debrief.recap)} entityMap={entityMap} campaignId={campaignId} />
          <button type="button" disabled={used.summary} onClick={() => { onUseSummary(plainForField(debrief.recap, { keepMentions: true })); setUsed((u) => ({ ...u, summary: true })); }} className={cn(btnMain, 'mt-2')}>
            {used.summary ? <><Check className="h-3.5 w-3.5" /> In your summary</> : 'Use as summary'}
          </button>
        </Section>
      )}

      {debrief?.key_events?.length > 0 && (
        <Section title="Key events">
          <ul className="space-y-1.5">
            {debrief.key_events.map((ev, i) => {
              const text = plainForField(ev);
              const added = keyEvents.includes(text);
              return (
                <li key={i} className="flex items-start gap-2 text-sm text-zinc-800 dark:text-zinc-200">
                  <span className="flex-1">{text}</span>
                  <button type="button" disabled={added} onClick={() => onAddKeyEvent(text)} aria-label={`Add key event: ${text}`} className={cn(btnQuiet, 'h-7 px-2')}>
                    {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {debrief?.next_primer && (
        <Section title="Next session primer">
          <MDText text={keepLineBreaks(debrief.next_primer)} entityMap={entityMap} campaignId={campaignId} />
          <button type="button" disabled={used.primer} onClick={() => { onUsePrimer(plainForField(debrief.next_primer, { keepMentions: true })); setUsed((u) => ({ ...u, primer: true })); }} className={cn(btnMain, 'mt-2')}>
            {used.primer ? <><Check className="h-3.5 w-3.5" /> In your primer</> : 'Use as primer'}
          </button>
        </Section>
      )}

      {debrief?.changes?.length > 0 && (
        <Section title="What changed in your world">
          <div className="grid gap-2">
            {debrief.changes.map((c, i) => (
              <ChangeCard key={`${c.entity_id}-${i}`} change={c} entityMap={entityMap} campaignId={campaignId} onLog={onLog} onUnlog={onUnlog} />
            ))}
          </div>
        </Section>
      )}

      {newItems.length > 0 && (
        <Section title="New in your world">
          <EntityProposals
            card={{ items: newItems }}
            typesByKey={typesByKey}
            onAdd={adder}
            onAdded={(k, id) => {
              setNewItems((prev) => prev.map((it, j) => (j === k ? { ...it, added_id: id } : it)));
              const it = newItems[k];
              onLog(`World change: added ${it.name}${it.type_label ? ` (${it.type_label})` : ''}`);
            }}
            entityMap={entityMap}
            campaignId={campaignId}
          />
        </Section>
      )}
    </section>
  );
}
