import React, { useState, useEffect, useCallback, useMemo } from 'react';
import AccountMenu from '@/components/layout/AccountMenu';
import { supabase } from '@/api/supabaseClient';
import { Eye, Loader2, Backpack, Megaphone, CalendarDays, Users as UsersIcon, BookOpen, Dices, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ENTITY_TYPE_META } from '@/lib/entityColors';
import { COLOR_PRESETS, resolveIcon, buildCustomMeta } from '@/lib/entityTypes';
import PlayerEntityModal from '@/components/common/PlayerEntityModal';
import PartyInventoryManager from '@/components/party/PartyInventoryManager';
import PartyNotes from '@/components/party/PartyNotes';
import PlayerBattleMap from '@/components/map/PlayerBattleMap';
import useDocumentTitle from '@/lib/useDocumentTitle';
import ThemeToggle from '@/components/ui/ThemeToggle';
import RevealedCard from '@/components/player/RevealedCard';
import { track } from '@/lib/analytics';
import { DemoCampaignCredit } from '@/components/legal/LazyGMAttribution';
import { toast } from '@/components/ui/use-toast';

// Built-in player-facing types, derived from the single source.
const BUILTIN_TYPE_META = Object.fromEntries(
  ['npc', 'location', 'faction', 'item', 'thread', 'event', 'lore', 'deity'].map((t) => {
    const m = ENTITY_TYPE_META[t];
    return [t, { label: m.label, icon: m.Icon, accent: m.text, bg: m.bg }];
  })
);

// Merge built-ins with the campaign's player-visible custom types (returned by
// the player-view edge function, since the public page can't read them via RLS).
function buildTypeMeta(customDefs) {
  const meta = { ...BUILTIN_TYPE_META };
  for (const d of customDefs || []) {
    const preset = COLOR_PRESETS[d.color] || COLOR_PRESETS.slate;
    meta[d.key] = { label: d.label, icon: resolveIcon(d.icon), accent: preset.text, bg: preset.bg };
  }
  return meta;
}

// Table dice for the shared page — local rolls with a slot-machine tumble
// before the result lands. No account needed.
function DiceRoller() {
  const [res, setRes] = useState(null);
  const [tumble, setTumble] = useState(null);
  const timers = React.useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const roll = (sides) => {
    if (tumble) return;
    const v = 1 + Math.floor(Math.random() * sides); // decided up front
    const t0 = Date.now();
    const tick = () => {
      if (Date.now() - t0 >= 550) {
        setTumble(null);
        setRes({ sides, v, id: Date.now() });
        return;
      }
      setTumble({ sides, v: 1 + Math.floor(Math.random() * sides) });
      timers.current.push(setTimeout(tick, 50));
    };
    tick();
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {[4, 6, 8, 10, 12, 20, 100].map((s) => (
        <button key={s} onClick={() => roll(s)}
          className="px-2 py-1 rounded-sm border border-zinc-300 dark:border-zinc-700 text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:border-zinc-900 hover:text-zinc-900 dark:hover:border-zinc-400 dark:hover:text-zinc-100 transition-colors active:scale-95">
          d{s}
        </button>
      ))}
      {tumble ? (
        <span className="ml-auto text-sm font-mono text-zinc-500 animate-dice-shake tabular-nums">
          d{tumble.sides} → <span className="text-lg font-bold blur-[0.5px]">{tumble.v}</span>
        </span>
      ) : res && (
        <span key={res.id} className="ml-auto text-sm font-mono text-amber-600 dark:text-amber-400 animate-in fade-in zoom-in-50 duration-300">
          d{res.sides} → <span className={cn('text-lg font-bold', res.v === res.sides && 'text-amber-500 dark:text-amber-300', res.v === 1 && 'text-red-600 dark:text-red-400')}>{res.v}</span>
        </span>
      )}
    </div>
  );
}

// Dates may arrive as 'YYYY-MM-DD' or a full timestamptz — format the date
// part only (parsing the timestamp directly can shift a day across timezones).
const fmtDate = (d, opts = { weekday: 'long', month: 'long', day: 'numeric' }) => {
  try {
    return new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', opts);
  } catch { return d; }
};

export default function PublicPlayerView() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [entities, setEntities] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [party, setParty] = useState([]);
  const [customTypeDefs, setCustomTypeDefs] = useState([]);
  const [activeType, setActiveType] = useState('all');
  const typeMeta = useMemo(() => buildTypeMeta(customTypeDefs), [customTypeDefs]);
  // Full getEntityColors-shaped meta for the detail modal (needs tag/text/Icon).
  // The public page has no type registry, so custom types are resolved here.
  const metaForModal = (t) => {
    if (!t) return null;
    if (ENTITY_TYPE_META[t]) return ENTITY_TYPE_META[t];
    const d = customTypeDefs.find((x) => x.key === t);
    return d ? buildCustomMeta(d) : ENTITY_TYPE_META.npc;
  };
  const [selected, setSelected] = useState(null);
  const [inv, setInv] = useState([]);
  const [currency, setCurrency] = useState({});
  const [pnotes, setPnotes] = useState([]);
  const [hasMap, setHasMap] = useState(false);
  useDocumentTitle(campaign?.name ? `${campaign.name} — Player View` : 'Player View');

  useEffect(() => {
    if (!token) {
      setError('No share token provided.');
      setLoading(false);
      return;
    }
    async function load() {
      try {
        const { data, error: fnError } = await supabase.functions.invoke('player-view', {
          body: { token },
        });
        if (fnError) throw fnError;
        if (data?.error) throw new Error(data.error);
        setCampaign(data.campaign);
        setEntities(data.entities || []);
        setSessions(data.sessions || []);
        setParty(data.party || []);
        setCustomTypeDefs(data.entityTypes || []);
        // Party inventory (best-effort — never blocks the page).
        try {
          const { data: invData } = await supabase.functions.invoke('party-inventory', { body: { token, action: 'list' } });
          if (invData && !invData.error) { setInv(invData.items || []); setCurrency(invData.currency || {}); setPnotes(invData.notes || []); }
        } catch { /* non-fatal */ }
      } catch {
        // Don't surface raw API errors ("Edge Function returned a non-2xx…")
        // to players — the practical causes are the same: bad/expired link
        // or sharing turned off.
        setError('This campaign is not shared or the link is invalid. Ask your GM for a fresh link.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  // Re-pull the player-safe projection (entities + sessions) when the GM changes
  // something — triggered by the campaign's realtime signal below.
  const refreshView = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await supabase.functions.invoke('player-view', { body: { token } });
      if (data && !data.error) {
        setCampaign(data.campaign);
        setEntities(data.entities || []);
        setSessions(data.sessions || []);
        setParty(data.party || []);
        setCustomTypeDefs(data.entityTypes || []);
      }
    } catch { /* non-fatal */ }
  }, [token]);

  // Live entity reveals: a DB trigger broadcasts a secrets-free "bump" on any
  // world-entity change; we listen on the public `pulse:<id>` broadcast channel
  // and debounce-refetch through the token-gated edge function, so reveals appear
  // without a refresh. (No table is read with just the campaign UUID — the anon
  // SELECT on campaign_pulse was dropped; this is broadcast-only now.)
  useEffect(() => {
    if (!campaign?.id) return undefined;
    let t;
    const ch = supabase.channel(`pulse:${campaign.id}`)
      .on('broadcast', { event: 'bump' },
        () => { clearTimeout(t); t = setTimeout(refreshView, 400); })
      .subscribe();
    return () => { clearTimeout(t); supabase.removeChannel(ch); };
  }, [campaign?.id, refreshView]);

  const visible = entities.filter(e => typeMeta[e.entity_type]);
  const types = [...new Set(visible.map(e => e.entity_type))];
  const filtered = activeType === 'all' ? visible : visible.filter(e => e.entity_type === activeType);
  const lastDebriefed = sessions.find(s => s.status === 'debriefed' || s.status === 'completed');
  // Soonest planned session with a date (sessions arrive newest-first).
  const nextSession = sessions
    .filter((s) => s.status === 'planned' && s.date)
    .sort((a, b) => (a.date < b.date ? -1 : 1))[0] || null;
  // The campaign story so far — every player-facing recap, newest first.
  const journal = sessions.filter(
    (s) => s.previous_session_recap && (s.status === 'debriefed' || s.status === 'completed')
  );

  // Party inventory mutations via the token-authenticated edge function. Changes
  // show at once; if the campaign is read-only the function refuses (403), so
  // show the notice and reload the real list.
  // Too many adds at once (429) or a full inventory/notes board (400): say why.
  const invCall = async (payload) => {
    const res = await supabase.functions.invoke('party-inventory', { body: { token, ...payload } });
    const status = res.error?.context?.status;
    if (status === 403) {
      setCampaign((c) => (c ? { ...c, read_only: true } : c));
      const { data: invData } = await supabase.functions.invoke('party-inventory', { body: { token, action: 'list' } });
      if (invData && !invData.error) { setInv(invData.items || []); setCurrency(invData.currency || {}); setPnotes(invData.notes || []); }
    } else if (status === 429 || status === 400) {
      let message = 'That change couldn’t be saved.';
      try {
        const body = await res.error.context.json();
        if (body?.error) message = String(body.error);
      } catch { /* keep the generic message */ }
      toast({ title: message, variant: 'destructive' });
    }
    return res;
  };
  const addItem = async (item) => {
    const { data } = await invCall({ action: 'add', item });
    if (data?.item) setInv(prev => [...prev, data.item]);
  };
  const updItem = (id, patch) => {
    setInv(prev => prev.map(i => (i.id === id ? { ...i, ...patch } : i)));
    invCall({ action: 'update', id, patch });
  };
  const delItem = (id) => {
    setInv(prev => prev.filter(i => i.id !== id));
    invCall({ action: 'delete', id });
  };
  const setCur = (c) => {
    setCurrency(c);
    invCall({ action: 'currency', currency: c });
  };
  const addNote = async (note) => {
    const { data } = await invCall({ action: 'note-add', note });
    if (data?.note) setPnotes((prev) => [data.note, ...prev]);
  };
  const delNote = (id) => {
    setPnotes((prev) => prev.filter((n) => n.id !== id));
    invCall({ action: 'note-delete', id });
  };

  if (loading) {
    return (
      <div className="gm-app min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="gm-app min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <Eye className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-4" />
          <p className="text-zinc-800 dark:text-zinc-200 font-medium mb-1">Campaign not found</p>
          <p className="text-sm text-zinc-500">{error}</p>
        </div>
      </div>
    );
  }

  const frame = 'rounded-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-4';
  const label = 'flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-zinc-500';

  const revealed = (
    <section className={frame}>
      <div className={cn(label, 'mb-3')}><Eye className="w-3.5 h-3.5 text-amber-500" /> Revealed · {visible.length}</div>
      {types.length > 1 && (
        <div className="flex gap-2 flex-wrap mb-4">
          <button type="button" onClick={() => setActiveType('all')} aria-pressed={activeType === 'all'} className="gm-chip">
            All ({visible.length})
          </button>
          {types.map((type) => {
            const meta = typeMeta[type];
            if (!meta) return null;
            const count = visible.filter((e) => e.entity_type === type).length;
            return (
              <button type="button" key={type} onClick={() => setActiveType(type)} aria-pressed={activeType === type} className="gm-chip">
                {meta.label} ({count})
              </button>
            );
          })}
        </div>
      )}
      {filtered.length === 0 ? (
        <div className="text-center py-10">
          <Eye className="w-10 h-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-700 dark:text-zinc-300 text-sm font-medium mb-1">Nothing revealed yet</p>
          <p className="text-xs text-zinc-500">Entries appear here when the GM marks them “Players Know” or “Suspect”.</p>
        </div>
      ) : (
        <div className={cn('grid grid-cols-1 gap-2', !hasMap && 'md:grid-cols-2')}>
          {filtered.map((entity) => (
            <RevealedCard key={entity.id} entity={entity} meta={typeMeta[entity.entity_type]} onOpen={setSelected} />
          ))}
        </div>
      )}
    </section>
  );

  const storySoFar = journal.length > 1 && (
    <section className={frame}>
      <div className={cn(label, 'mb-3')}><BookOpen className="w-3.5 h-3.5 text-amber-500" /> The story so far</div>
      <div className="space-y-4 max-h-[28rem] overflow-y-auto pr-1">
        {journal.map((s) => (
          <div key={s.session_number}>
            <p className="text-[11px] font-mono text-zinc-500 mb-1">
              Session {s.session_number}{s.title ? ` · ${s.title}` : ''}{s.date ? ` · ${fmtDate(s.date, { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}
            </p>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{s.previous_session_recap}</p>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <div className="gm-app min-h-screen text-zinc-900 dark:text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <a href="/" className="flex items-center gap-2 text-sm font-black tracking-tight text-zinc-950 dark:text-zinc-100">
            <span>GM<span className="text-amber-500">/</span>OS</span>
            <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-500 border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 rounded-sm">Player view</span>
          </a>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AccountMenu compact />
          </div>
        </div>
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 pt-4 pb-6">
          <h1 className="text-3xl sm:text-4xl font-bold">{campaign?.name || 'Campaign'}</h1>
          {campaign?.setting && <p className="text-sm text-zinc-500 mt-1.5 max-w-3xl">{campaign.setting}</p>}
        </div>
      </header>

      <div className="max-w-[1500px] mx-auto p-4 sm:p-6 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 lg:items-start">
        {/* MAIN — the battle map when one is live, otherwise what's been revealed */}
        <main className="space-y-6 min-w-0 mb-6 lg:mb-0">
          {/* Kept mounted so it can detect when a map goes live */}
          <div className={cn('lg:sticky lg:top-4', !hasMap && 'hidden')}>
            <PlayerBattleMap token={token} onHasMap={setHasMap} />
          </div>
          {!hasMap && revealed}
          {!hasMap && storySoFar}
        </main>

        {/* SIDEBAR */}
        <aside className="space-y-6 min-w-0">
          {campaign?.read_only && (
            <div role="status" className="gm-callout p-4 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">This campaign is read-only right now, so party items, notes and token moves aren’t saved. Your GM can unlock it.</p>
            </div>
          )}
          {campaign?.player_notice && (
            <div className="gm-callout p-4 flex items-start gap-2.5">
              <Megaphone className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">{campaign.player_notice}</p>
            </div>
          )}

          {nextSession && (
            <div className={cn(frame, 'flex items-start gap-3')}>
              <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">Next session</p>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">{fmtDate(nextSession.date)}</p>
                {nextSession.title && <p className="text-sm text-zinc-500">{nextSession.title}</p>}
              </div>
            </div>
          )}

          {lastDebriefed?.previous_session_recap && (
            <div className="gm-callout p-4">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-500 mb-2">Previously…</p>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed italic">{lastDebriefed.previous_session_recap}</p>
            </div>
          )}

          {party.length > 0 && (
            <section className={frame}>
              <div className={cn(label, 'mb-3')}><UsersIcon className="w-3.5 h-3.5 text-amber-500" /> The party</div>
              <div className="grid grid-cols-3 gap-2">
                {party.map((p) => (
                  <div key={p.id} className="rounded-sm border border-zinc-200 dark:border-zinc-800 p-2.5 text-center">
                    {p.image_url ? (
                      <img src={p.image_url} alt="" className="w-12 h-12 rounded-full object-cover mx-auto mb-1.5 border border-zinc-200 dark:border-zinc-700" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-cyan-500/15 border border-cyan-500/30 mx-auto mb-1.5 flex items-center justify-center text-cyan-700 dark:text-cyan-400 font-bold text-sm">
                        {(p.name || '?').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">{p.name}</p>
                    {p.meta && <p className="text-[10px] text-zinc-500 truncate">{p.meta}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className={frame}>
            <div className={cn(label, 'mb-3')}><Dices className="w-3.5 h-3.5 text-amber-500" /> Dice</div>
            <DiceRoller />
          </section>

          {hasMap && revealed}

          {/* These components carry their own titled panels. */}
          <section>
            <div className={cn(label, 'mb-2')}><Backpack className="w-3.5 h-3.5 text-amber-500" /> Party inventory</div>
            <PartyInventoryManager items={inv} currency={currency} onAdd={addItem} onUpdate={updItem} onDelete={delItem} onCurrency={setCur} />
          </section>

          <PartyNotes notes={pnotes} onAdd={addNote} onDelete={delNote} />

          {hasMap && storySoFar}
        </aside>
      </div>

      <footer className="max-w-[1500px] mx-auto px-4 sm:px-6 pb-8 pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>{sessions.length} session{sessions.length !== 1 ? 's' : ''} played · {visible.length} revealed {visible.length !== 1 ? 'entries' : 'entry'}</span>
        <a href="/?utm_source=player_view&utm_medium=referral&utm_campaign=share" onClick={() => track('player_view_referral_clicked')} className="hover:text-zinc-800 dark:hover:text-zinc-200">Run your own campaign with GM<span className="text-amber-500">/</span>OS →</a>
        {campaign?.is_demo && <DemoCampaignCredit className="basis-full" />}
      </footer>

      <PlayerEntityModal
        entity={selected}
        meta={metaForModal(selected?.entity_type)}
        open={!!selected}
        onOpenChange={(o) => !o && setSelected(null)}
        onAddToInventory={(e) => addItem({ name: e.name, quantity: 1 })}
      />
    </div>
  );
}
