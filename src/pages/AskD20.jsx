import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, Copy, Plus, Square, RotateCcw } from 'lucide-react';
import { usePageParams } from '@/lib/usePageParams';
import { useWindowManager } from '@/lib/WindowManager';
import useDocumentTitle from '@/lib/useDocumentTitle';
import { Campaign, WorldEntity } from '@/api/entities';
import { getSystem } from '@/lib/systems';
import { useEntityTypes } from '@/lib/entityTypes';
import { usePlusOffer, useUpgrade } from '@/components/billing/UpgradeProvider';
import { useToast } from '@/components/ui/use-toast';
import D20, { D20Head } from '@/components/mascot/D20';
import Die from '@/components/mascot/Die';
import { MDText } from '@/components/session/SessionNotesDisplay';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import { D20_MODES, D20_MAX_MESSAGE, asksLeftLabel, cardToText, keepLineBreaks, stripMentions, d20EntityTypes, entityRowFromProposal, markAdded } from '@/lib/d20';
import { getEntityColors } from '@/lib/entityColors';
import { askD20, setD20Consent, useD20Availability, useD20Status } from '@/lib/useD20';
import { useD20Chat, chatController } from '@/lib/useD20Chat';
import { useAuth } from '@/lib/AuthContext';

// Ask D20 — the co-GM. Quick ideas, NPCs on the fly and random encounters,
// grounded in this campaign. D20 suggests; nothing is saved until the GM clicks.
// The conversation lives only in this window and is never stored.

const CARD_LABEL = { encounter: 'Encounter', idea: 'Idea', name: 'Names', strong_start: 'Strong Start', other: 'Option' };

function useCopy() {
  const { toast } = useToast();
  return useCallback((text) => {
    navigator.clipboard?.writeText(text).then(
      () => toast({ title: 'Copied' }),
      () => toast({ title: 'Couldn\'t copy', variant: 'destructive' }),
    );
  }, [toast]);
}

/** A proposed entity of any enabled type: Add to campaign, then Open. */
function EntityProposal({ item, meta, onAdd, onAdded, entityMap, campaignId }) {
  const copy = useCopy();
  const [added, setAdded] = useState(item.added_id || null);
  const [saving, setSaving] = useState(false);
  const colors = getEntityColors(item.entity_type);
  const Icon = meta?.Icon || colors.Icon;
  const label = meta?.labelSingular || item.type_label || 'Entity';
  return (
    <div className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3">
      <div className="min-w-0">
        <p className={cn('inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest', colors.text)}>
          {Icon && <Icon className="h-3 w-3" />} {label}
        </p>
        <p className="font-semibold text-zinc-900 dark:text-zinc-100">{item.name}</p>
        {item.summary && <p className="text-sm text-zinc-600 dark:text-zinc-400">{item.summary}</p>}
      </div>
      {item.description && <div className="mt-2"><MDText text={keepLineBreaks(item.description)} entityMap={entityMap} campaignId={campaignId} /></div>}
      {item.fields?.length > 0 && (
        <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2 text-xs">
          {item.fields.map((f) => (
            <div key={f.key} className={cn('min-w-0', f.value.length > 60 && 'sm:col-span-2')}>
              <dt className="inline font-semibold text-zinc-500">{f.label}: </dt>
              <dd className="inline text-zinc-700 dark:text-zinc-300">{stripMentions(f.value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {item.hooks?.length > 0 && (
        <div className="mt-2"><MDText text={item.hooks.map((h) => `- ${h}`).join('\n')} entityMap={entityMap} campaignId={campaignId} /></div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {meta && (
          added ? (
            <button type="button" onClick={() => onAdd.open(added)} className="h-8 px-3 text-xs font-semibold rounded-md bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900">
              Open {item.name}
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try { const id = await onAdd.create(item, meta); setAdded(id); if (id) onAdded?.(id); } finally { setSaving(false); }
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" /> {saving ? 'Adding…' : 'Add to campaign'}
            </button>
          )
        )}
        <button type="button" onClick={() => copy(stripMentions(cardToText({ kind: 'entities', items: [item] })))} className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800">
          <Copy className="h-3.5 w-3.5" /> Copy
        </button>
      </div>
    </div>
  );
}

function EntityProposals({ card, typesByKey, onAdd, onAdded, entityMap, campaignId }) {
  return (
    <div className="mt-2 grid gap-2">
      {card.items.map((item, i) => (
        <EntityProposal key={i} item={item} meta={typesByKey[item.entity_type]} onAdd={onAdd} onAdded={(id) => onAdded?.(i, id)} entityMap={entityMap} campaignId={campaignId} />
      ))}
    </div>
  );
}

function OptionCards({ card, entityMap, campaignId }) {
  const copy = useCopy();
  return (
    <div className="mt-2 grid gap-2">
      {card.items.map((item, i) => (
        <div key={i} className="group rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-500">{CARD_LABEL[card.kind] || 'Option'}</p>
              <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{item.title}</p>
            </div>
            <button type="button" onClick={() => copy(stripMentions(`${item.title}\n${item.body}`))} aria-label={`Copy ${item.title}`}
              className="shrink-0 h-7 w-7 inline-flex items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800">
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1"><MDText text={keepLineBreaks(item.body)} entityMap={entityMap} campaignId={campaignId} /></div>
        </div>
      ))}
    </div>
  );
}

function Consent({ onAccept, busy }) {
  return (
    <div className="flex-1 overflow-auto">
      <div className="mx-auto max-w-lg px-6 py-8 flex flex-col items-center text-center">
        <D20 pose="hello" height={150} />
        <h2 className="mt-4 text-2xl font-black uppercase tracking-tight [font-stretch:75%]">Meet D20, your co-GM</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          A thought partner at the table: NPCs on the fly, random encounters, plot hooks and names that fit your campaign.
          D20 suggests; you decide. Nothing is added to your campaign unless you click.
        </p>
        <div className="mt-5 w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-4 text-left text-sm text-zinc-700 dark:text-zinc-300">
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">Before you turn it on</p>
          <ul className="mt-2 list-disc pl-4 space-y-1">
            <li>When you ask D20 something, your question and the campaign details it needs (names, summaries, notes) are sent to Anthropic, the company that makes the Claude AI model, to write the answer.</li>
            <li>Under Anthropic&apos;s commercial terms, data sent through its API isn&apos;t used to train its models. GM/OS doesn&apos;t store your questions or D20&apos;s replies, only a count of asks.</li>
            <li>You can turn D20 off any time in Account settings.</li>
          </ul>
        </div>
        <button
          type="button"
          onClick={onAccept}
          disabled={busy}
          className="mt-5 h-11 px-6 rounded-md bg-amber-500 text-white font-bold hover:bg-amber-600 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
        >
          {busy ? 'Turning on…' : 'Turn on D20'}
        </button>
      </div>
    </div>
  );
}

/** Shown to Free users when D20 is a GM/OS+ perk (Free allowance set to 0). */
export function PlusPerk({ onUpgrade, compact = false }) {
  const { trialDays } = usePlusOffer();
  return (
    <div className={cn('flex flex-col items-center text-center', compact ? 'p-4' : 'mx-auto max-w-lg px-6 py-8')}>
      {compact ? <D20Head face="wink" size={44} /> : <D20 pose="hello" height={150} />}
      <h2 className={cn('font-black uppercase tracking-tight [font-stretch:75%]', compact ? 'mt-2 text-base' : 'mt-4 text-2xl')}>
        D20 is a GM/OS+ perk
      </h2>
      <p className={cn('mt-2 text-zinc-600 dark:text-zinc-400', compact ? 'text-xs' : 'text-sm')}>
        Your co-GM for NPCs on the fly, random encounters, plot hooks and names that fit your campaign.
        D20 suggests; you decide.
      </p>
      <button
        type="button"
        onClick={onUpgrade}
        className={cn('rounded-md bg-amber-500 text-white font-bold hover:bg-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2', compact ? 'mt-3 h-9 px-4 text-sm' : 'mt-5 h-11 px-6')}
      >
        {trialDays ? `Try GM/OS+ free for ${trialDays} days` : 'Get GM/OS+'}
      </button>
    </div>
  );
}

export default function AskD20() {
  const inWindow = !!useWindowManager();
  useDocumentTitle(inWindow ? undefined : 'Ask D20');
  const params = usePageParams();
  const campaignId = params.get('campaign_id') || params.get('id');
  const urlQuery = params.get('q') || '';
  const urlMode = params.get('mode') || '';
  const wm = useWindowManager();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { openUpgrade } = useUpgrade();
  const { available, locked, consented } = useD20Availability();
  const { data: status } = useD20Status(available && !locked && consented);

  const { data: campaign } = useQuery({
    queryKey: ['campaign', campaignId],
    queryFn: () => Campaign.filter({ id: campaignId }),
    enabled: !!campaignId,
    select: (d) => d?.[0],
  });
  const { data: entities = [] } = useQuery({
    queryKey: ['entities', campaignId],
    queryFn: () => WorldEntity.filter({ campaign_id: campaignId }, '-updated_date', 200),
    enabled: !!campaignId,
  });
  const { types } = useEntityTypes(campaign);
  const typesByKey = useMemo(() => Object.fromEntries((types || []).map((t) => [t.key, t])), [types]);
  const d20Types = useMemo(() => d20EntityTypes(types), [types]);
  const entityMap = useMemo(() => Object.fromEntries(entities.map((e) => [e.id, e])), [entities]);
  const system = getSystem(campaign);

  const { user } = useAuth();
  const chatKey = user?.id && campaignId ? `${user.id}:${campaignId}` : '';
  const [turns, setTurns] = useD20Chat(chatKey);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('chat');
  const [consenting, setConsenting] = useState(false);
  const [usage, setUsage] = useState(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const autoKey = useRef('');

  // The ask keeps going if the window closes; its answer is there on reopen.
  const busy = turns[turns.length - 1]?.pending === true;
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns]);

  const used = usage?.used ?? status?.used;
  const limit = usage?.limit ?? status?.limit;

  const send = useCallback(async (text, sendMode) => {
    const message = (text || '').trim();
    const m = sendMode || 'chat';
    if (busy || !campaignId || (!message && m === 'chat')) return;
    const label = D20_MODES.find((x) => x.id === m)?.label;
    const shown = m === 'chat' ? message : [label, message].filter(Boolean).join(': ');
    const history = turns.map((t) => ({ role: t.role, text: t.role === 'user' ? t.text : [t.text, ...t.cards.map(cardToText)].filter(Boolean).join('\n\n') }));
    const tid = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setTurns((prev) => [...prev, { role: 'user', text: shown, cards: [] }, { id: tid, role: 'assistant', text: '', cards: [], status: '', error: null, pending: true }]);
    setInput('');
    setMode('chat');
    const ctrl = new AbortController();
    chatController(chatKey, ctrl);
    // Patch this ask's turn by id ("New chat" may have cleared it meanwhile).
    const patch = (fn) => setTurns((prev) => prev.map((t) => (t.id === tid ? fn(t) : t)));
    try {
      await askD20({
        campaignId,
        message,
        mode: m,
        history,
        systemLabel: system?.label,
        entityTypes: d20Types,
        signal: ctrl.signal,
        onEvent: (event, data) => {
          if (event === 'text') patch((t) => ({ ...t, text: t.text + (data?.d || ''), status: '' }));
          else if (event === 'status') patch((t) => ({ ...t, status: data?.text || '' }));
          else if (event === 'proposal') patch((t) => ({ ...t, cards: [...t.cards, data], status: '' }));
          else if (event === 'error') patch((t) => ({ ...t, error: data, status: '' }));
          else if (event === 'done') setUsage(data);
        },
      });
    } catch (err) {
      if (err?.name !== 'AbortError') patch((t) => ({ ...t, error: { code: err?.code || 'failed', message: err?.message || 'D20 dropped the dice. Try again.' } }));
    } finally {
      patch((t) => ({ ...t, pending: false, status: '' }));
      chatController(chatKey, null);
      qc.invalidateQueries({ queryKey: ['d20-status'] });
    }
  }, [busy, campaignId, chatKey, turns, setTurns, system?.label, d20Types, qc]);

  // Opened from ⌘K or the Prep tab with ?q= / ?mode=: ask once per new URL.
  useEffect(() => {
    if (!urlQuery && !urlMode) { autoKey.current = ''; return; }
    if (!available || locked || !consented || !campaignId || busy) return;
    const key = `${urlMode}|${urlQuery}`;
    if (autoKey.current === key) return;
    autoKey.current = key;
    send(urlQuery, D20_MODES.some((x) => x.id === urlMode) || urlMode === 'strong_start' ? urlMode : 'chat');
    // Drop ?q/&mode so a reload (or a restored window) never re-asks and spends an ask.
    navigate(`${createPageUrl('AskD20')}?campaign_id=${campaignId}`, { replace: true });
  }, [available, locked, consented, campaignId, urlQuery, urlMode, busy, send, navigate]);

  const addEntity = useMemo(() => ({
    create: async (item, meta) => {
      const row = await WorldEntity.create(entityRowFromProposal(item, meta, campaignId));
      qc.invalidateQueries({ queryKey: ['entities', campaignId] });
      toast({ title: `${item.name} added to the campaign` });
      return row?.id || null;
    },
    open: (id) => {
      if (!id) return;
      const url = `${createPageUrl('EntityDetail')}?id=${id}&campaign_id=${campaignId}`;
      if (wm) wm.openWindow(url); else navigate(url);
    },
  }), [campaignId, qc, toast, wm, navigate]);

  const last = turns[turns.length - 1];
  const face = !available ? 'sleep'
    : last?.error ? 'error'
    : busy ? (last?.status ? 'loading' : 'thinking')
    : last?.cards?.some((c) => c.kind === 'npc') ? 'wow'
    : turns.length ? 'happy' : 'prompt';
  const outOfAsks = limit != null && used != null && used >= limit;
  const placeholder = D20_MODES.find((x) => x.id === mode)?.placeholder || 'Ask D20 for an idea, an NPC, an encounter…';

  const shell = inWindow ? 'h-full' : 'h-[calc(100vh-3rem)]';
  return (
    <div className={cn('flex flex-col bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200', shell)}>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
        <D20Head face={face} size={40} title={`D20 is ${face}`} />
        <div className="min-w-0 flex-1">
          <h1 className="font-black uppercase tracking-tight leading-none text-lg [font-stretch:75%]">Ask D20</h1>
          <p className="text-xs text-zinc-500 truncate">Your co-GM{campaign ? ` · ${campaign.name}` : ''}. D20 suggests; you decide.</p>
        </div>
        {turns.length > 0 && !busy && (
          <button type="button" onClick={() => { setTurns([]); setUsage(null); }} className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
            <RotateCcw className="h-3.5 w-3.5" /> New chat
          </button>
        )}
      </div>

      {!available ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <D20Head face="sleep" size={64} />
          <p className="mt-3 font-semibold">D20 is resting.</p>
          <p className="text-sm text-zinc-500">The co-GM assistant isn&apos;t switched on for your account yet.</p>
        </div>
      ) : locked ? (
        <div className="flex-1 overflow-auto"><PlusPerk onUpgrade={() => openUpgrade('d20')} /></div>
      ) : !consented ? (
        <Consent
          busy={consenting}
          onAccept={async () => {
            setConsenting(true);
            try { await setD20Consent(true); qc.invalidateQueries({ queryKey: ['d20-status'] }); }
            catch { toast({ title: 'Couldn\'t turn on D20. Try again.', variant: 'destructive' }); }
            finally { setConsenting(false); }
          }}
        />
      ) : !campaignId ? (
        <div className="flex-1 flex items-center justify-center p-8 text-sm text-zinc-500">Open a campaign to ask D20 about it.</div>
      ) : (
        <>
          <div ref={scrollRef} className="flex-1 overflow-auto px-4 py-4 space-y-4" aria-live="polite">
            {turns.length === 0 && (
              <div className="text-center py-6">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">What do you need? Pick a quick action or just ask.</p>
              </div>
            )}
            {turns.map((t, i) => t.role === 'user' ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] rounded-md bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900 px-3 py-2 text-sm whitespace-pre-wrap">{t.text}</p>
              </div>
            ) : (
              <div key={i} className="max-w-[95%]">
                {t.text && <MDText text={t.text} entityMap={entityMap} campaignId={campaignId} />}
                {t.cards.map((c, j) => c.kind === 'entities'
                  ? <EntityProposals key={j} card={c} typesByKey={typesByKey} onAdd={addEntity} onAdded={(k, id) => setTurns((prev) => markAdded(prev, i, j, k, id))} entityMap={entityMap} campaignId={campaignId} />
                  : <OptionCards key={j} card={c} entityMap={entityMap} campaignId={campaignId} />)}
                {t.pending && !t.text && !t.cards.length && (
                  <p className="flex items-center gap-2.5 text-sm text-zinc-500 italic" role="status">
                    <Die rolling size={40} /> {t.status || 'D20 is rolling…'}
                  </p>
                )}
                {t.pending && (t.text || t.cards.length > 0) && (
                  <p className="mt-1.5 flex items-center gap-2 text-xs text-zinc-500 italic" role="status">
                    <Die rolling size={20} /> {t.status || 'Still rolling…'}
                  </p>
                )}
                {t.error && (
                  <div className="mt-2 rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm">
                    <p className="text-red-600 dark:text-red-400">{t.error.message}</p>
                    {(t.error.code === 'quota' || t.error.code === 'plus_only') && !t.error.plus && (
                      <button type="button" onClick={() => openUpgrade('d20')} className="mt-1 text-xs font-semibold text-amber-600 dark:text-amber-400 underline">
                        {t.error.code === 'plus_only' ? 'Get GM/OS+' : 'Get more asks with GM/OS+'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Full-page on phones: leave room for the floating quick-capture button. */}
          <div className={cn('border-t border-zinc-200 dark:border-zinc-800 px-4 pt-3', inWindow ? 'pb-3' : 'pb-20 md:pb-3')}>
            <div className="flex flex-wrap gap-1.5 mb-2" role="group" aria-label="Quick actions">
              {D20_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id && m.id !== 'chat'}
                  disabled={busy || outOfAsks}
                  onClick={() => {
                    if (m.id === 'chat') { setMode('chat'); inputRef.current?.focus(); return; }
                    if (mode === m.id || input.trim()) { send(input, m.id); return; }
                    setMode(m.id);
                    inputRef.current?.focus();
                  }}
                  className={cn(
                    'h-7 px-2.5 rounded-full border text-xs font-medium transition-colors disabled:opacity-50',
                    mode === m.id && m.id !== 'chat'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : 'border-zinc-300 dark:border-zinc-700 hover:border-amber-500',
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => { e.preventDefault(); send(input, mode); }}
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, D20_MAX_MESSAGE))}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input, mode); } }}
                rows={2}
                placeholder={mode !== 'chat' ? `${D20_MODES.find((x) => x.id === mode)?.label}: add detail or just press Enter (${placeholder})` : placeholder}
                aria-label="Message D20"
                disabled={outOfAsks}
                className="flex-1 resize-none rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 disabled:opacity-60"
              />
              {busy ? (
                <button type="button" onClick={() => chatController(chatKey)?.abort()} aria-label="Stop" className="h-10 w-10 inline-flex items-center justify-center rounded-md border border-zinc-300 dark:border-zinc-700">
                  <Square className="h-4 w-4" />
                </button>
              ) : (
                <button type="submit" aria-label="Send" disabled={outOfAsks || (!input.trim() && mode === 'chat')} className="h-10 w-10 inline-flex items-center justify-center rounded-md bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50">
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </form>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-zinc-500">
              <span>{limit != null ? asksLeftLabel(used, limit) : ' '}</span>
              {outOfAsks && !status?.plus && (
                <button type="button" onClick={() => openUpgrade('d20')} className="font-semibold text-amber-600 dark:text-amber-400 underline">More asks with GM/OS+</button>
              )}
              <span className="hidden sm:inline">D20 can be wrong. You&apos;re the GM.</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
