import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { Campaign } from '@/api/entities';
import { newShareToken } from '@/lib/shareToken';
import { toast } from '@/components/ui/use-toast';
import * as alertUI from '@/components/ui/alert-dialog';

// shadcn primitives are untyped JS; any-typed aliases keep the typecheck ratchet flat.
const {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} = /** @type {any} */ (alertUI);

/**
 * "Make a new link" for the Player View. Replaces the campaign's share token
 * (after a confirmation), so the old link stops working. Written with the
 * GM's own session; RLS lets owners update their campaigns.
 */
export default function NewShareLink({ campaignId, className = '' }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function replace() {
    setBusy(true);
    try {
      await Campaign.update(campaignId, { player_share_token: newShareToken() });
      await queryClient.invalidateQueries({ queryKey: ['campaign', campaignId] });
      toast({ title: 'New link made', description: 'The old link no longer works. Send the new one to your players.' });
      setOpen(false);
    } catch {
      toast({ title: 'Couldn’t make a new link', description: 'Try again in a moment.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50 rounded-sm ${className}`}
      >
        <RefreshCw className="w-3 h-3" aria-hidden="true" /> Make a new link
      </button>
      <AlertDialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make a new Player View link?</AlertDialogTitle>
            <AlertDialogDescription>
              The current link stops working right away. Anyone who has it, including players with it bookmarked, will need the new one. Use this if the link got out.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => { e.preventDefault(); replace(); }}
            >
              {busy ? 'Making…' : 'Make a new link'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
