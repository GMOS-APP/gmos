import React, { useState, useEffect, useRef } from 'react';
import EntityMentionRenderer from '@/components/common/EntityMentionRenderer';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mergeSecrets, normalizeSecrets, unrevealedSecrets } from '@/lib/sessionPrep';
import { Session, Campaign } from '@/api/entities';
import { useNotifications } from '@/lib/NotificationContext';
import { useCampaign } from '@/lib/CampaignContext';
import { Button } from '@/components/ui/button';
import EntityMentionTextarea from '@/components/common/EntityMentionTextarea';
import { Input } from '@/components/ui/input';
import { Save, Loader2, Plus, X, CheckCircle2, Clock, CalendarDays } from 'lucide-react';
import { formatPlayDate } from '@/lib/playDate';
import D20Debrief from '@/components/d20/D20Debrief';
import FirstSessionNudge from '@/components/billing/FirstSessionNudge';

export default function SessionDebrief({ session, notes = [], entities = [], campaignId }) {
  const queryClient = useQueryClient();
  const notifier = useNotifications();
  const { campaign } = useCampaign();

  const [summary, setSummary] = useState(session?.summary || '');
  const [keyEvents, setKeyEvents] = useState(session?.key_events || []);
  const [nextPrimer, setNextPrimer] = useState(session?.next_session_primer || '');
  const [newEvent, setNewEvent] = useState('');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const leftover = unrevealedSecrets(session?.secrets_and_clues);
  const [carried, setCarried] = useState(null);
  const { data: nextSession } = useQuery({
    queryKey: ['next-session', campaignId, session?.session_number],
    queryFn: () => Session.filter({ campaign_id: campaignId, session_number: session.session_number + 1 }),
    enabled: !!campaignId && !!session?.session_number && leftover.length > 0,
    select: (d) => d?.[0],
  });
  const carryMutation = useMutation({
    mutationFn: async () => {
      // Read the next session fresh so a secret added meanwhile is not overwritten.
      const [latest] = await Session.filter({ id: nextSession.id });
      const before = normalizeSecrets(latest?.secrets_and_clues).length;
      const merged = mergeSecrets(latest?.secrets_and_clues, leftover);
      await Session.update(nextSession.id, { secrets_and_clues: merged });
      return normalizeSecrets(merged).length - before;
    },
    onSuccess: (added) => {
      setCarried(added);
      queryClient.invalidateQueries({ queryKey: ['session'] });
      queryClient.invalidateQueries({ queryKey: ['next-session'] });
    },
  });

  useEffect(() => {
    setCarried(null);
    setSummary(session?.summary || '');
    setKeyEvents(session?.key_events || []);
    setNextPrimer(session?.next_session_primer || '');
  }, [session?.id]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      await Session.update(session.id, {
        summary,
        key_events: keyEvents,
        next_session_primer: nextPrimer,
        status: 'debriefed',
      });
      // Debrief done — return the system to prep so the mode badge reflects reality.
      if (campaignId) await Campaign.update(campaignId, { active_mode: 'prep' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      setSaved(true);
      setSaveError(null);
      notifier?.notify({ title: `Session #${session?.session_number} debriefed`, type: 'success', campaign: campaign?.name });
      setTimeout(() => setSaved(false), 2500);
    },
    onError: (err) => {
      setSaveError(err?.message || 'Save failed. Please try again.');
    },
  });

  const addEvent = () => {
    if (!newEvent.trim()) return;
    setKeyEvents((prev) => [...prev, newEvent.trim()]);
    setNewEvent('');
  };

  const removeEvent = (i) => setKeyEvents((prev) => prev.filter((_, idx) => idx !== i));

  // D20 text drops into the form unsaved; it is added below anything already written.
  const appendText = (setter) => (text) => setter((prev) => (prev?.trim() ? `${prev.trim()}

${text}` : text));

  // Applied world changes are already saved on the entity, so their log line is
  // saved to the session's key events right away too (and removed on Undo).
  const eventsRef = useRef(keyEvents);
  useEffect(() => { eventsRef.current = keyEvents; }, [keyEvents]);
  const persistEvents = async (next) => {
    eventsRef.current = next;
    setKeyEvents(next);
    await Session.update(session.id, { key_events: next });
    queryClient.invalidateQueries({ queryKey: ['session'] });
  };
  const logChange = (line) => persistEvents([...eventsRef.current, line]);
  const unlogChange = async (line) => {
    const i = eventsRef.current.lastIndexOf(line);
    if (i >= 0) await persistEvents(eventsRef.current.filter((_, j) => j !== i));
  };

  const duration = session?.start_time && session?.end_time
    ? Math.round((new Date(session.end_time) - new Date(session.start_time)) / 60000)
    : null;

  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold dark:text-zinc-100 text-zinc-900">
            Session Debrief
          </h2>
          <div className="flex items-center gap-3 mt-1 text-xs dark:text-zinc-500 text-zinc-500">
            {session?.date && (
              <span className="flex items-center gap-1">
                <CalendarDays className="w-3 h-3" />
                {formatPlayDate(session.date, { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            )}
            {duration && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {duration >= 60 ? `${Math.floor(duration / 60)}h ${duration % 60}m` : `${duration}m`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Once, for a Free GM who has just finished a session (never the demo). */}
      {session?.status === 'completed' && !campaign?.is_demo && <FirstSessionNudge />}

      <D20Debrief
        session={session}
        campaignId={campaignId}
        entities={entities}
        keyEvents={keyEvents}
        onUseSummary={appendText(setSummary)}
        onAddKeyEvent={(text) => setKeyEvents((prev) => (prev.includes(text) ? prev : [...prev, text]))}
        onUsePrimer={appendText(setNextPrimer)}
        onLog={logChange}
        onUnlog={unlogChange}
      />

      {/* Summary */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider dark:text-zinc-400 text-zinc-500">
          Session Summary
        </label>
        <EntityMentionTextarea
          value={summary}
          onChange={setSummary}
          placeholder="What happened this session? Write a narrative summary…"
          className="min-h-32 text-sm dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-200 bg-zinc-50 border-zinc-200 resize-none"
        />
      </div>

      {/* Key Events */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider dark:text-zinc-400 text-zinc-500">
          Key Events
        </label>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">These pre-fill next session's Recap, which players see. Edit it before you share.</p>
        <div className="space-y-1.5">
          {keyEvents.map((ev, i) => (
            <div key={`${i}-${ev}`} className="flex items-start gap-2 group">
              <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-500" />
              <span className="flex-1 text-sm dark:text-zinc-300 text-zinc-700">{ev}</span>
              <button
                onClick={() => removeEvent(i)}
                className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-2">
          <Input
            value={newEvent}
            onChange={(e) => setNewEvent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addEvent()}
            placeholder="Add a key event…"
            className="text-sm dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-200 bg-zinc-50 border-zinc-200 h-8"
          />
          <Button onClick={addEvent} size="sm" variant="outline" className="h-8 dark:border-zinc-700 dark:text-zinc-400">
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Quick Notes Reference */}
      {notes.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider dark:text-zinc-400 text-zinc-500">
            Session Notes ({notes.length})
          </label>
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {notes.map((n) => (
              <div key={n.id} className="px-3 py-2 rounded-lg dark:bg-zinc-900/50 dark:border dark:border-zinc-800/40 bg-zinc-50 border border-zinc-200">
                <EntityMentionRenderer text={n.content} entities={entities} campaignId={campaignId} className="text-xs dark:text-zinc-400 text-zinc-600 whitespace-pre-wrap" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unrevealed secrets: carry them to the next session */}
      {leftover.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider dark:text-zinc-400 text-zinc-500">
            Secrets not revealed ({leftover.length})
          </label>
          <ul className="list-disc list-outside pl-4 space-y-1 text-sm dark:text-zinc-300 text-zinc-700">
            {leftover.map((s, i) => <li key={`${i}-${s}`}>{s}</li>)}
          </ul>
          {nextSession ? (
            <div className="flex items-center gap-3">
              <Button
                onClick={() => carryMutation.mutate()}
                disabled={carryMutation.isPending}
                size="sm"
                variant="outline"
                className="h-8 dark:border-zinc-700 dark:text-zinc-300"
              >
                {carryMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
                Carry to next session
              </Button>
              {carried != null && (
                <span role="status" className="text-xs dark:text-zinc-400 text-zinc-600">
                  {carried === 0 ? 'Already in' : `Added to`} Session {nextSession.session_number}'s Secrets & Clues.
                </span>
              )}
              {carryMutation.isError && <span className="text-xs text-red-500 dark:text-red-400">Couldn't carry them over. Try again.</span>}
            </div>
          ) : (
            <p className="text-xs dark:text-zinc-400 text-zinc-600">
              There is no next session yet. When you create it, these are pre-filled into its Secrets & Clues.
            </p>
          )}
        </div>
      )}

      {/* Next Session Primer */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider dark:text-zinc-400 text-zinc-500">
          Next Session Primer
        </label>
        <EntityMentionTextarea
          value={nextPrimer}
          onChange={setNextPrimer}
          placeholder="Notes for next session. Used for its Recap if there are no Key Events. Players see the Recap, not this."
          className="min-h-20 text-sm dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-200 bg-zinc-50 border-zinc-200 resize-none"
        />
      </div>

      {/* Save */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {saveError && (
          <p className="text-xs text-red-500 dark:text-red-400">{saveError}</p>
        )}
        <Button
          onClick={() => { setSaveError(null); saveMutation.mutate(); }}
          disabled={saveMutation.isPending || saved}
          className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold"
        >
          {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          {saved ? 'Saved!' : 'Save Debrief'}
        </Button>
      </div>
    </div>
  );
}