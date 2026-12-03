import React, { useState } from 'react';
import { usePageParams } from '@/lib/usePageParams';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Campaign, RandomTable } from '@/api/entities';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import RandomTableCard from '@/components/tables/RandomTableCard';
import RandomTableDialog from '@/components/tables/RandomTableDialog';
import EmptyState from '@/components/common/EmptyState';

const CATEGORIES = [
  { value: 'encounters', label: 'Encounters' },
  { value: 'names',      label: 'Names' },
  { value: 'loot',       label: 'Loot' },
  { value: 'plot_hooks', label: 'Plot Hooks' },
  { value: 'events',     label: 'Events' },
  { value: 'custom',     label: 'Custom' },
];

export default function RandomTableBrowser() {
  const params = usePageParams();
  const campaignId = params.get('campaign_id');
  const queryClient = useQueryClient();

  const [showDialog, setShowDialog] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all');

  const { data: campaign } = useQuery({
    queryKey: ['campaign', campaignId],
    queryFn: () => Campaign.filter({ id: campaignId }),
    select: d => d?.[0],
    enabled: !!campaignId,
  });

  const { data: tables = [], isLoading } = useQuery({
    queryKey: ['random_tables', campaignId],
    queryFn: () => RandomTable.filter({ campaign_id: campaignId }, '-created_date'),
    enabled: !!campaignId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => RandomTable.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['random_tables', campaignId] }),
  });

  const handleEdit = (table) => { setEditingTable(table); setShowDialog(true); };
  const handleNew  = ()      => { setEditingTable(null);  setShowDialog(true); };
  const handleClose = ()     => { setShowDialog(false); setEditingTable(null); };
  const handleDelete = (id)  => {
    if (window.confirm('Delete this table?')) deleteMutation.mutate(id);
  };

  const filtered = categoryFilter === 'all'
    ? tables
    : tables.filter(t => t.category === categoryFilter);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold dark:text-zinc-100 text-zinc-900">Random Tables</h1>
          <p className="text-sm dark:text-zinc-500 text-zinc-600 mt-1">
            {tables.length} table{tables.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button onClick={handleNew} className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold">
          <Plus className="w-4 h-4 mr-1.5" />
          New Table
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap mb-6">
        {[{ value: 'all', label: 'All' }, ...CATEGORIES].map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setCategoryFilter(value)}
            aria-pressed={categoryFilter === value}
            className="gm-chip"
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 rounded-xl dark:bg-zinc-900/40 bg-zinc-100 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          kind="tables"
          title={categoryFilter === 'all' ? undefined : `No ${categoryFilter.replace('_', ' ')} tables.`}
        >
          {categoryFilter === 'all' && (
            <Button onClick={handleNew} className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold">
              <Plus className="w-4 h-4 mr-2" />
              New Table
            </Button>
          )}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(table => (
            <RandomTableCard
              key={table.id}
              table={table}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <RandomTableDialog
        open={showDialog}
        onClose={handleClose}
        campaignId={campaignId}
        campaign={campaign}
        table={editingTable}
      />
    </div>
  );
}
