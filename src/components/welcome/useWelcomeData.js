import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/api/supabaseClient';

// Row-level security limits every table to the signed-in user's own campaigns,
// so these queries run across all of them. Only the columns the welcome screen
// shows are fetched.

const run = async (q) => {
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
};

/**
 * Sessions, recently edited entities and quick notes for the welcome screen,
 * plus how many entities live in the user's own (non-demo) campaigns.
 * @param {Array<{id: string, is_demo?: boolean}>} campaigns
 */
export function useWelcomeData(campaigns) {
  const ownIds = campaigns.filter((c) => !c.is_demo).map((c) => c.id);
  const enabled = campaigns.length > 0;

  const sessions = useQuery({
    queryKey: ['welcome', 'sessions'],
    enabled,
    staleTime: 30000,
    queryFn: () => run(supabase.from('sessions')
      .select('id, campaign_id, session_number, title, status, date, strong_start, updated_date')
      .order('updated_date', { ascending: false })
      .limit(50)),
  });

  const entities = useQuery({
    queryKey: ['welcome', 'entities'],
    enabled,
    staleTime: 30000,
    queryFn: () => run(supabase.from('world_entities')
      .select('id, campaign_id, name, entity_type, updated_date')
      .order('updated_date', { ascending: false })
      .limit(12)),
  });

  const notes = useQuery({
    queryKey: ['welcome', 'notes'],
    enabled,
    staleTime: 30000,
    queryFn: () => run(supabase.from('quick_notes')
      .select('id, campaign_id, content, created_date, updated_date')
      .order('updated_date', { ascending: false })
      .limit(5)),
  });

  const ownEntityCount = useQuery({
    queryKey: ['welcome', 'own-entity-count', ownIds.join(',')],
    enabled: ownIds.length > 0,
    staleTime: 30000,
    queryFn: async () => {
      const { count, error } = await supabase.from('world_entities')
        .select('id', { count: 'exact', head: true })
        .in('campaign_id', ownIds);
      if (error) throw error;
      return count || 0;
    },
  });

  return {
    sessions: sessions.data || [],
    entities: entities.data || [],
    notes: notes.data || [],
    ownEntityCount: ownEntityCount.data || 0,
    isLoading: enabled && (sessions.isLoading || entities.isLoading),
  };
}
