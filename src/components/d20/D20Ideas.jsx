import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { D20Head } from '@/components/mascot/D20';
import Die from '@/components/mascot/Die';
import { useWindowManager } from '@/lib/WindowManager';
import { askD20, useD20Availability } from '@/lib/useD20';
import { stripMentions } from '@/lib/d20';

// Strong Start is a plain text field: drop mention ids and bold markers.
const plain = (t) => stripMentions(t).replace(/\*\*/g, '');
import { createPageUrl } from '@/utils';
import { useCampaign } from '@/lib/CampaignContext';
import { useUpgrade } from '@/components/billing/UpgradeProvider';

/**
 * "Ideas from D20" for one Prep field: asks for 3 short options and inserts the
 * one the GM picks. Nothing is saved until the GM saves the session as usual.
 * Renders nothing when D20 isn't switched on for the account.
 */
export default function D20Ideas({ campaignId, mode = 'strong_start', context = '', onPick, label = 'Ideas from D20' }) {
  const { available, locked, consented } = useD20Availability();
  const { openUpgrade } = useUpgrade();
  const { system } = useCampaign();
  const wm = useWindowManager();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef(null);
  const boxRef = useRef(null);

  // Close on Escape or a click outside, like the tray popovers.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); abortRef.current?.abort(); } };
    const onDown = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) { setOpen(false); abortRef.current?.abort(); } };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open]);

  if (!available || !campaignId) return null;

  const openAsk = () => {
    const url = `${createPageUrl('AskD20')}?campaign_id=${campaignId}`;
    if (wm) wm.openWindow(url); else navigate(url);
  };

  const run = async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setItems([]);
    setError(null);
    setBusy(true);
    let text = '';
    try {
      await askD20({
        campaignId,
        mode,
        message: context ? `For context:\n${context.slice(0, 1500)}` : '',
        systemLabel: system?.label,
        signal: ctrl.signal,
        onEvent: (event, data) => {
          if (event === 'proposal' && data?.items) setItems((prev) => [...prev, ...data.items]);
          else if (event === 'text') text += data?.d || '';
          else if (event === 'error') setError(data?.message || 'D20 dropped the dice. Try again.');
        },
      });
      // A reply with no cards (e.g. a clarifying question) still shows up.
      setItems((prev) => (prev.length || !text.trim() ? prev : [{ title: 'D20 says', body: text.trim() }]));
    } catch (err) {
      if (err?.name !== 'AbortError') setError(err?.message || 'D20 dropped the dice. Try again.');
    } finally {
      setBusy(false);
      qc.invalidateQueries({ queryKey: ['d20-status'] });
    }
  };

  const toggle = () => {
    // D20 is a GM/OS+ perk for this account: the button leads to the upgrade.
    if (locked) { openUpgrade('d20'); return; }
    const next = !open;
    setOpen(next);
    if (next && consented && !items.length && !busy) run();
    if (!next) abortRef.current?.abort();
  };

  return (
    <div ref={boxRef} className="relative">
      <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 h-6 px-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400"
        >
          <D20Head face="prompt" size={14} animate={false} />
          {label}
        </button>
      {open && (
      <div role="dialog" aria-label={label} className="absolute right-0 top-8 z-30 w-96 max-w-[calc(100vw-2rem)] rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg p-3">
        {!consented ? (
          <div className="text-sm">
            <p className="text-zinc-700 dark:text-zinc-300">D20, your co-GM, can suggest options here. Turn it on first.</p>
            <button type="button" onClick={() => { setOpen(false); openAsk(); }} className="mt-2 text-xs font-semibold text-amber-600 dark:text-amber-400 underline">
              Meet D20
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-2">
              {busy ? <Die rolling size={32} /> : <D20Head face={error ? 'error' : 'happy'} size={28} />}
              <p className="text-xs text-zinc-500">{busy ? 'D20 is rolling…' : error ? '' : 'Pick one to drop it in. You can edit it after.'}</p>
            </div>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="grid gap-2 max-h-80 overflow-auto">
              {items.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { onPick(plain(item.body)); setOpen(false); setItems([]); }}
                  className="text-left rounded-md border border-zinc-300 dark:border-zinc-700 p-2 hover:border-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{item.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-line">{plain(item.body)}</p>
                </button>
              ))}
            </div>
            {!busy && (
              <div className="mt-2 flex justify-between text-[11px]">
                <button type="button" onClick={run} className="font-semibold text-amber-600 dark:text-amber-400 hover:underline">Try again</button>
                <button type="button" onClick={() => { setOpen(false); openAsk(); }} className="text-zinc-500 hover:underline">Open Ask D20</button>
              </div>
            )}
          </div>
        )}
        <button type="button" onClick={toggle} aria-label="Close" className="absolute right-2 top-2 h-6 w-6 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">×</button>
      </div>
      )}
    </div>
  );
}
