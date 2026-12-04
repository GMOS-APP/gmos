import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button as UIButton } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { D20Head } from '@/components/mascot/D20';
import { asksLeftLabel } from '@/lib/d20';
import { setD20Consent, useD20Availability, useD20Status } from '@/lib/useD20';
import { useUpgrade } from '@/components/billing/UpgradeProvider';

const Button = /** @type {any} */ (UIButton);

/** Account settings: D20's on/off switch (the consent) and this month's asks. */
export default function D20AccountControls() {
  const { available, locked, consented } = useD20Availability();
  const { data: status } = useD20Status(available && consented && !locked);
  const { openUpgrade } = useUpgrade();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      await setD20Consent(!consented);
      qc.invalidateQueries({ queryKey: ['d20-status'] });
      toast({ title: consented ? 'D20 is off. Nothing more is sent to Anthropic.' : 'D20 is on.' });
    } catch {
      toast({ title: 'Couldn\'t change that. Try again.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  if (locked) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <D20Head face="wink" size={32} animate={false} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Part of GM/OS+</p>
            <p className="text-xs text-zinc-500">Ideas, NPCs and encounters on request, from your co-GM.</p>
          </div>
        </div>
        <Button onClick={() => openUpgrade('d20')} className="bg-amber-500 hover:bg-amber-600 text-white flex-shrink-0">Get GM/OS+</Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <D20Head face={consented ? 'happy' : 'sleep'} size={32} animate={false} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{consented ? 'On' : 'Off'}</p>
          <p className="text-xs text-zinc-500">
            {consented
              ? (status ? asksLeftLabel(status.used, status.limit) : 'Your questions go to Anthropic only when you ask D20 something.')
              : 'Turn on to ask D20 for ideas, NPCs and encounters.'}
          </p>
        </div>
      </div>
      <Button onClick={toggle} disabled={busy} variant="outline" className="dark:bg-zinc-950 dark:border-zinc-700 flex-shrink-0">
        {consented ? 'Turn off' : 'Turn on'}
      </Button>
    </div>
  );
}
