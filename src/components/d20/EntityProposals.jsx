import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, Plus } from 'lucide-react';
import { WorldEntity } from '@/api/entities';
import { useToast } from '@/components/ui/use-toast';
import { MDText } from '@/components/session/SessionNotesDisplay';
import { useWindowManager } from '@/lib/WindowManager';
import { getEntityColors } from '@/lib/entityColors';
import { cardToText, keepLineBreaks, stripMentions, entityRowFromProposal } from '@/lib/d20';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';

// D20's proposed entities ("Add to campaign" cards), shared by the Ask D20
// window and the session debrief. Only the GM's click writes anything.

export function useCopy() {
  const { toast } = useToast();
  return useCallback((text) => {
    navigator.clipboard?.writeText(text).then(
      () => toast({ title: 'Copied' }),
      () => toast({ title: 'Couldn\'t copy', variant: 'destructive' }),
    );
  }, [toast]);
}

/** A proposed entity of any enabled type: Add to campaign, then Open. */
export function EntityProposal({ item, meta, onAdd, onAdded, entityMap, campaignId }) {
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

export function EntityProposals({ card, typesByKey, onAdd, onAdded, entityMap, campaignId }) {
  return (
    <div className="mt-2 grid gap-2">
      {card.items.map((item, i) => (
        <EntityProposal key={i} item={item} meta={typesByKey[item.entity_type]} onAdd={onAdd} onAdded={(id) => onAdded?.(i, id)} entityMap={entityMap} campaignId={campaignId} />
      ))}
    </div>
  );
}

/** Create a proposed entity in the campaign, and open it after. */
export function useEntityAdder(campaignId) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const wm = useWindowManager();
  const navigate = useNavigate();
  return useMemo(() => ({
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
}
