import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Session, Campaign } from '@/api/entities';
import { Clock, Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { track } from '@/lib/analytics';

export default function SessionTimer({ session }) {
  const [elapsed, setElapsed] = useState(0);
  const queryClient = useQueryClient();

  const isRunning = session?.start_time && !session?.end_time;

  useEffect(() => {
    if (isRunning) {
      const startTime = new Date(session.start_time).getTime();
      const updateElapsed = () => {
        const now = Date.now();
        setElapsed(Math.floor((now - startTime) / 1000));
      };
      updateElapsed();
      const interval = setInterval(updateElapsed, 1000);
      return () => clearInterval(interval);
    } else if (session?.start_time && session?.end_time) {
      const start = new Date(session.start_time).getTime();
      const end = new Date(session.end_time).getTime();
      setElapsed(Math.floor((end - start) / 1000));
    }
  }, [isRunning, session?.start_time, session?.end_time]);

  const startMutation = useMutation({
    mutationFn: async () => {
      await Session.update(session.id, { start_time: new Date().toISOString(), status: 'in_progress' });
      if (session.campaign_id) await Campaign.update(session.campaign_id, { active_mode: 'session' });
      track('session_run', { phase: 'started' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['session'] });
      queryClient.invalidateQueries({ queryKey: ['campaign'] });
      queryClient.invalidateQueries({ queryKey: ['global-search-sessions'] }); // taskbar mode badge
    },
  });

  const endMutation = useMutation({
    mutationFn: async () => {
      await Session.update(session.id, { end_time: new Date().toISOString(), status: 'completed' });
      if (session.campaign_id) await Campaign.update(session.campaign_id, { active_mode: 'debrief' });
      track('session_run', { phase: 'completed' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['session'] });
      queryClient.invalidateQueries({ queryKey: ['campaign'] });
      queryClient.invalidateQueries({ queryKey: ['global-search-sessions'] }); // taskbar mode badge
    },
  });

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="gm-session-timer bg-zinc-950 dark:bg-zinc-900 border-[1.5px] border-zinc-950 dark:border-zinc-700 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-sm border border-zinc-700">
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <p className="text-[11px] text-zinc-400 uppercase tracking-widest">Session time</p>
            <p className="text-3xl font-mono font-bold tabular-nums text-zinc-50">{formatTime(elapsed)}</p>
          </div>
        </div>
        <div>
          {!session?.start_time && (
            <Button
              onClick={() => startMutation.mutate()}
              disabled={startMutation.isPending}
              className="bg-green-600 hover:bg-green-500"
            >
              <Play className="w-4 h-4 mr-2" />
              Start Session
            </Button>
          )}
          {isRunning && (
            <Button
              onClick={() => endMutation.mutate()}
              disabled={endMutation.isPending}
              className="bg-red-600 hover:bg-red-500"
            >
              <Square className="w-4 h-4 mr-2" />
              End Session
            </Button>
          )}
          {session?.end_time && (
            <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
              Session ended
            </div>
          )}
        </div>
      </div>
    </div>
  );
}