// React side of read-only campaigns (see readOnly.js).
import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { readOnlyState } from '@/lib/plans';
import { Campaign } from '@/api/entities';
import { setLockedCampaigns, setCurrentCampaign } from '@/lib/readOnly';

/**
 * The signed-in user's read-only state, kept in sync with the registry above.
 * Uses the same ['campaigns'] query as the campaign list, so it shares its cache.
 */
export function useReadOnlyCampaigns(currentCampaignId = null) {
  const { isAuthenticated, isLoadingAuth, plan } = useAuth();
  const { data: campaigns } = useQuery({
    queryKey: ['campaigns'],
    queryFn: () => Campaign.list('-created_date'),
    enabled: isAuthenticated && !isLoadingAuth,
  });
  const state = useMemo(
    () => (isAuthenticated && !isLoadingAuth ? readOnlyState(plan, campaigns || []) : readOnlyState('free', [])),
    [isAuthenticated, isLoadingAuth, plan, campaigns],
  );
  useEffect(() => { setLockedCampaigns(state.lockedIds); }, [state]);
  useEffect(() => { setCurrentCampaign(currentCampaignId); }, [currentCampaignId]);
  return state;
}
