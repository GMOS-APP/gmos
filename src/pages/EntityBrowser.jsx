import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { WorldEntity } from '@/api/entities';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Search, Plus, Shapes } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import EntityCard from '@/components/entity/EntityCard';
import QueryError from '@/components/common/QueryError';
import EmptyState from '@/components/common/EmptyState';
import { useCampaignEntityTypes } from '@/lib/entityTypes';
import { ENTITY_STATUSES, filterByStatus } from '@/lib/entityFilters';

export default function EntityBrowser() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const campaignId = params.get('campaign_id');
  const initialType = params.get('type') || '';

  const { types } = useCampaignEntityTypes(campaignId);
  const entityTypes = [{ value: '', label: 'All' }, ...types.map((t) => ({ value: t.key, label: t.label }))];

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState(initialType);
  const [statusFilter, setStatusFilter] = useState('');

  // Sync typeFilter when URL changes (sidebar navigation)
  useEffect(() => {
    setTypeFilter(initialType);
    setSearchQuery('');
  }, [location.search]);

  const query = { campaign_id: campaignId };
  if (typeFilter) query.entity_type = typeFilter;

  const { data: entities = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['entities', campaignId, typeFilter],
    queryFn: () => WorldEntity.filter(query, '-updated_date', 100),
    enabled: !!campaignId,
  });

  const byStatus = filterByStatus(entities, statusFilter);
  const filtered = searchQuery
    ? byStatus.filter((e) =>
        e.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : byStatus;

  const addHref = createPageUrl('EntityDetail') + `?campaign_id=${campaignId}&new=true${typeFilter ? `&type=${typeFilter}` : ''}`;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold dark:text-zinc-100 text-zinc-900">World Entities</h1>
        <div className="flex items-center gap-2">
          <Link to={createPageUrl('EntityTypes') + `?campaign_id=${campaignId}`}>
            <Button size="sm" variant="ghost" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200">
              <Shapes className="w-4 h-4 mr-1.5" />
              Manage types
            </Button>
          </Link>
          <Link to={addHref}>
            <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Entity
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-zinc-500 text-zinc-400" />
          <Input
            placeholder="Search entities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-200 dark:placeholder:text-zinc-600 bg-zinc-100 border-zinc-300 text-zinc-900 placeholder:text-zinc-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="entity-status-filter" className="text-xs dark:text-zinc-400 text-zinc-600">Status</label>
          <select
            id="entity-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-sm rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-2 py-1.5 capitalize"
          >
            <option value="">All</option>
            {ENTITY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
          {entityTypes.map((t) => (
            <button
              key={t.value}
              onClick={() => setTypeFilter(t.value)}
              aria-pressed={typeFilter === t.value}
              className="gm-chip"
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {isError ? (
        <QueryError error={error} onRetry={refetch} title="Couldn't load entities" />
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-zinc-900 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        searchQuery || statusFilter ? (
          <div className="text-center py-20 dark:text-zinc-600 text-zinc-500">
            <p className="text-sm">No entities match your {searchQuery ? 'search' : 'filter'}.</p>
          </div>
        ) : (
          <EmptyState kind={typeFilter} label={types.find((t) => t.key === typeFilter)?.label}>
            <Link
              to={addHref}
              className="inline-flex items-center h-8 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Add your first entry
            </Link>
          </EmptyState>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((entity) => (
            <EntityCard key={entity.id} entity={entity} />
          ))}
        </div>
      )}
    </div>
  );
}