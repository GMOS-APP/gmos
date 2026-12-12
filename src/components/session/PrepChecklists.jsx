import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Session } from '@/api/entities';
import { Check, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { normalizeSecrets, toggleSecret, revealedCount } from '@/lib/sessionPrep';

// The lists the New Session wizards save (secrets & clues, scenes, goals), shown while running a
// session. Secrets and goals can be ticked; both are saved on the session.

function useSessionUpdate(session) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch) => Session.update(session.id, patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['session'] }),
  });
}

export const secretsHeading = (secrets) => `Secrets & Clues · ${revealedCount(secrets)} of ${normalizeSecrets(secrets).length} revealed`;

export function SecretsChecklist({ session }) {
  const update = useSessionUpdate(session);
  const items = normalizeSecrets(session.secrets_and_clues);
  return (
    <ul className="space-y-1.5">
      {items.map((s, i) => (
        <li key={`${i}-${s.text}`}>
          <button
            type="button"
            aria-pressed={s.revealed}
            disabled={update.isPending}
            onClick={() => update.mutate({ secrets_and_clues: toggleSecret(session.secrets_and_clues, i) })}
            className={cn(
              'w-full flex items-start gap-2 p-2 rounded-lg text-left border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
              s.revealed
                ? 'bg-zinc-50 dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800'
                : 'bg-white dark:bg-zinc-900/60 border-zinc-300 dark:border-zinc-700 hover:border-amber-500/60',
            )}
          >
            <span className="text-[10px] font-mono mt-0.5 flex-shrink-0 text-zinc-600 dark:text-zinc-400">{i + 1}.</span>
            <span className={cn('text-sm flex-1', s.revealed ? 'line-through text-zinc-600 dark:text-zinc-400' : 'text-zinc-800 dark:text-zinc-200')}>
              {s.text}
            </span>
            <span className="flex-shrink-0 mt-0.5 flex items-center gap-1 text-[10px] text-zinc-600 dark:text-zinc-400">
              {s.revealed ? <Eye className="w-3 h-3" aria-hidden /> : <EyeOff className="w-3 h-3" aria-hidden />}
              {s.revealed ? 'Revealed' : 'Hidden'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ScenesList({ scenes }) {
  return (
    <ul className="list-disc list-outside pl-4 text-sm text-zinc-700 dark:text-zinc-300 space-y-1.5">
      {scenes.map((s, i) => <li key={i} className="leading-relaxed">{s}</li>)}
    </ul>
  );
}

export function GoalsChecklist({ session }) {
  const update = useSessionUpdate(session);
  const goals = (session.session_goals || []).filter((g) => g && (typeof g === 'string' ? g : g.text));
  const toggle = (index) => update.mutate({
    session_goals: goals.map((g, i) => {
      const obj = typeof g === 'string' ? { text: g, completed: false } : g;
      return i === index ? { ...obj, completed: !obj.completed } : obj;
    }),
  });
  return (
    <ul className="space-y-1">
      {goals.map((g, i) => {
        const text = typeof g === 'string' ? g : g.text;
        const done = typeof g === 'object' && !!g.completed;
        return (
          <li key={`${i}-${text}`}>
            <button
              type="button"
              role="checkbox"
              aria-checked={done}
              disabled={update.isPending}
              onClick={() => toggle(i)}
              className="w-full flex items-start gap-2 p-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-zinc-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <span className={cn('w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 mt-0.5',
                done ? 'bg-zinc-700 border-zinc-700 dark:bg-zinc-300 dark:border-zinc-300' : 'border-zinc-400 dark:border-zinc-600')}>
                {done && <Check className="w-3 h-3 text-white dark:text-zinc-900" aria-hidden />}
              </span>
              <span className={cn('text-sm', done ? 'line-through text-zinc-600 dark:text-zinc-400' : 'text-zinc-800 dark:text-zinc-200')}>{text}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
