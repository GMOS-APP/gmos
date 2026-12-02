import React, { useState, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Campaign, functions } from '@/api/entities';
import { supabase } from '@/api/supabaseClient';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';
import { Plus, FolderOpen, Upload, FileText, LogOut, BookOpen, Loader2, UserCog, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import QueryError from '@/components/common/QueryError';
import { DEFAULT_SYSTEM_ID, SYSTEMS } from '@/lib/systems';
import { useEntityTypes, systemDefaultTypeKeys } from '@/lib/entityTypes';
import UpgradeModal from '@/components/billing/UpgradeModal';
import BetaBadge from '@/components/common/BetaBadge';
import { FREE_CAMPAIGN_LIMIT, isCampaignLimitError } from '@/lib/plans';
import { useToast } from '@/components/ui/use-toast';
import { greeting, displayName, pickResume, buildActivity, checklist } from '@/lib/welcome';
import { useWelcomeData } from '@/components/welcome/useWelcomeData';
import CampaignCard from '@/components/welcome/CampaignCard';
import ResumeCard from '@/components/welcome/ResumeCard';
import RecentActivity from '@/components/welcome/RecentActivity';
import GettingStarted from '@/components/welcome/GettingStarted';
import WhatsNewPanel from '@/components/welcome/WhatsNewPanel';
import TipsPanel from '@/components/welcome/TipsPanel';

// True when a thrown error — from a direct insert or from a functions.invoke
// (FunctionsHttpError carries the body in .context) — is the campaign-limit signal.
async function isLimitError(err) {
  if (isCampaignLimitError(err)) return true;
  try {
    const body = await err?.context?.json?.();
    return isCampaignLimitError(body);
  } catch {
    return false;
  }
}

export default function CampaignList() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, isPlus, isAdmin, logout } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [form, setForm] = useState({ name: '', background: '', setting: '', hook: '', system: DEFAULT_SYSTEM_ID });
  const { customTypes } = useEntityTypes();
  const [exportingId, setExportingId] = useState(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await functions.invoke('importCampaign', data);
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (err) {
      if (await isLimitError(err)) setShowUpgrade(true);
      else console.error('Import failed:', err);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleExport = async (e, campaign) => {
    e.preventDefault();
    setExportingId(campaign.id);
    try {
      const response = await functions.invoke('exportCampaign', { campaign_id: campaign.id });
      if (response.error || !response.data) throw response.error || new Error('No data returned');
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${campaign.name.replace(/\s+/g, '_')}_backup.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
      toast({ title: 'Export failed', description: 'Could not export this campaign. Please try again.', variant: 'destructive' });
    } finally {
      setExportingId(null);
    }
  };

  const [loadingDemo, setLoadingDemo] = useState(false);
  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { error } = await supabase.functions.invoke('create-demo', {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : undefined,
      });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    } catch (err) {
      if (await isLimitError(err)) setShowUpgrade(true);
      else console.error('Failed to load demo campaign:', err);
    } finally {
      setLoadingDemo(false);
    }
  };

  const { data: campaigns = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['campaigns'],
    queryFn: () => Campaign.list('-created_date'),
  });

  // Free plan is capped at FREE_CAMPAIGN_LIMIT campaigns; the server enforces it
  // too. The bundled demo doesn't count, so a new user always gets one real
  // campaign of their own on top of it.
  const realCampaignCount = campaigns.filter((c) => !c.is_demo).length;
  const atFreeLimit = !isPlus && realCampaignCount >= FREE_CAMPAIGN_LIMIT;
  const handleNewCampaign = () => (atFreeLimit ? setShowUpgrade(true) : setShowCreate(true));

  // Welcome screen: resume card, activity feed and getting-started checklist.
  const welcome = useWelcomeData(campaigns);
  const resume = useMemo(() => pickResume(campaigns, welcome.sessions, welcome.entities), [campaigns, welcome.sessions, welcome.entities]);
  const activity = useMemo(() => buildActivity(
    { entities: welcome.entities, sessions: welcome.sessions, notes: welcome.notes },
    new Map(campaigns.map((c) => [c.id, c])),
  ), [campaigns, welcome.entities, welcome.sessions, welcome.notes]);
  const steps = useMemo(
    () => checklist({ campaigns, sessions: welcome.sessions, ownEntityCount: welcome.ownEntityCount }),
    [campaigns, welcome.sessions, welcome.ownEntityCount],
  );
  const sessionsRun = welcome.sessions.filter((s) => s.status === 'completed' || s.status === 'debriefed').length;

  const createMutation = useMutation({
    mutationFn: (data) => {
      // Seed enabled types from the chosen system's pack (built-ins or a system
      // pack) + every existing custom type, so nothing needs manual enabling.
      const sys = SYSTEMS[data.system] || SYSTEMS[DEFAULT_SYSTEM_ID];
      const enabled_entity_types = [...systemDefaultTypeKeys(sys), ...customTypes.map((t) => t.key)];
      return Campaign.create({ ...data, enabled_entity_types });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setShowCreate(false);
      setForm({ name: '', background: '', setting: '', hook: '', system: DEFAULT_SYSTEM_ID });
    },
    onError: async (err) => {
      if (await isLimitError(err)) {
        setShowCreate(false);
        setShowUpgrade(true);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => Campaign.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
  });

  return (
    <div className="min-h-screen flex flex-col items-center px-4 sm:px-6 py-8 sm:py-16">

      {/* User bar */}
      <div className="w-full max-w-6xl flex justify-end items-center gap-2 sm:gap-3 mb-6 sm:mb-8">
        <ThemeToggle className="mr-1" />
        <span className="hidden sm:block text-xs text-zinc-500 dark:text-zinc-600 truncate max-w-[200px]">{user?.email}</span>
        {isAdmin && (
          <Link
            to="/admin"
            className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </Link>
        )}
        <Link
          to={createPageUrl('AccountSettings')}
          className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-600 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
        >
          <UserCog className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Account</span>
        </Link>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-600 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>

      {/* Hero */}
      <div className="text-center mb-8 sm:mb-10 max-w-xl">
        <h1 className="text-6xl sm:text-7xl font-black tracking-[-0.03em] text-zinc-950 dark:text-zinc-100 mb-3 select-none">
          GM<span className="text-amber-500">/</span>OS{isPlus && <span className="text-amber-500">+</span>}
          <BetaBadge className="ml-2 align-top" />
        </h1>
        <p className="text-zinc-700 dark:text-zinc-300 text-base font-medium">
          {greeting(new Date(), displayName(user))}.
        </p>
        <p className="mt-1 text-zinc-500 text-sm">
          {campaigns.length
            ? <>{campaigns.length} campaign{campaigns.length === 1 ? '' : 's'}{sessionsRun ? <> · {sessionsRun} session{sessionsRun === 1 ? '' : 's'} run</> : null}</>
            : 'The operating system for Game Masters.'}
        </p>
      </div>

      <div className="w-full max-w-6xl space-y-6">
      <ResumeCard resume={resume} />

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_17rem] lg:grid-cols-[minmax(0,1fr)_20rem] gap-6 items-start">
      <div className="space-y-6 min-w-0">
      {/* Campaign section */}
      <div className="w-full">

        {/* Header row */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-widest">Campaigns</h2>
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={importing}
                  className="border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 h-9"
                >
                  {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 sm:mr-1.5" />}
                  <span className="hidden sm:inline">{importing ? 'Importing…' : 'Import'}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                <DropdownMenuItem
                  onClick={() => (atFreeLimit ? setShowUpgrade(true) : fileInputRef.current?.click())}
                  className="text-zinc-700 dark:text-zinc-300 focus:text-zinc-900 dark:focus:text-zinc-100"
                >
                  <FileText className="w-3.5 h-3.5 mr-2" />
                  From File
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleLoadDemo}
                  disabled={loadingDemo}
                  className="text-zinc-700 dark:text-zinc-300 focus:text-zinc-900 dark:focus:text-zinc-100"
                >
                  <BookOpen className="w-3.5 h-3.5 mr-2" />
                  {loadingDemo ? 'Loading…' : 'Load Demo Campaign'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              onClick={handleNewCampaign}
              size="sm"
              className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold h-9"
            >
              <Plus className="w-4 h-4 sm:mr-1.5" />
              <span className="hidden sm:inline">New Campaign</span>
            </Button>
          </div>
        </div>

        {/* Campaign list */}
        {isError ? (
          <QueryError error={error} onRetry={refetch} title="Couldn't load your campaigns"
            className="border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl" />
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-36 rounded-xl bg-zinc-200 dark:bg-zinc-900 animate-pulse" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          /* Empty state */
          <div className="text-center py-16 sm:py-24 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl px-6">
            <FolderOpen className="w-10 h-10 text-zinc-400 dark:text-zinc-600 mx-auto mb-4" />
            <p className="text-zinc-700 dark:text-zinc-400 font-medium mb-1">No campaigns yet</p>
            <p className="text-zinc-500 dark:text-zinc-600 text-sm mb-6">Create your first campaign or explore the demo.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                onClick={() => setShowCreate(true)}
                className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold w-full sm:w-auto"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                New Campaign
              </Button>
              <Button
                variant="outline"
                onClick={handleLoadDemo}
                disabled={loadingDemo}
                className="border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 w-full sm:w-auto"
              >
                {loadingDemo ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <BookOpen className="w-4 h-4 mr-1.5" />}
                {loadingDemo ? 'Loading…' : 'Load Demo Campaign'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3">
            <AnimatePresence>
              {campaigns.map((c) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <CampaignCard
                    c={c}
                    exporting={exportingId === c.id}
                    onExport={handleExport}
                    onDelete={(id) => deleteMutation.mutate(id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {campaigns.length > 0 && <RecentActivity items={activity} loading={welcome.isLoading} />}
      </div>

      <aside className="space-y-6 min-w-0">
        <GettingStarted items={steps} onNewCampaign={handleNewCampaign} />
        <WhatsNewPanel />
        <TipsPanel />
      </aside>
      </div>
      </div>


      {/* Footer */}
      <div className="mt-16 pb-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <Link
          to="/blog"
          className="text-xs text-zinc-400 dark:text-zinc-700 hover:text-zinc-600 dark:hover:text-zinc-500 transition-colors"
        >
          Blog — GM tips &amp; guides
        </Link>
        <span aria-hidden className="text-xs text-zinc-300 dark:text-zinc-800">·</span>
        <Link
          to={createPageUrl('About')}
          className="text-xs text-zinc-400 dark:text-zinc-700 hover:text-zinc-600 dark:hover:text-zinc-500 transition-colors"
        >
          About GM/OS &amp; Legal Attributions
        </Link>
      </div>

      <UpgradeModal open={showUpgrade} onOpenChange={setShowUpgrade} />

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Campaign</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Game system</label>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(SYSTEMS).map((sys) => {
                  const active = form.system === sys.id;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => setForm({ ...form, system: sys.id })}
                      className={cn(
                        'text-left rounded-lg border px-3 py-2 transition-colors',
                        active
                          ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/[0.07]'
                          : 'border-zinc-300 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700'
                      )}
                    >
                      <span className={cn('block text-sm font-semibold', active ? 'text-amber-700 dark:text-amber-400' : 'text-zinc-800 dark:text-zinc-200')}>
                        {sys.label}
                      </span>
                      <span className="block text-[11px] text-zinc-500 dark:text-zinc-500 mt-0.5">
                        {sys.tagline}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-600">You can add custom entity types and change enabled types later in campaign settings.</p>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Campaign name</label>
              <Input
                placeholder="e.g. The Sundered Crown"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="bg-white dark:bg-zinc-950 border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100"
                autoFocus
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Background <span className="text-zinc-400 dark:text-zinc-600 font-normal">· what led to now</span></label>
              <Textarea
                placeholder="The history and events that set the stage…"
                value={form.background}
                onChange={(e) => setForm({ ...form, background: e.target.value })}
                rows={3}
                className="bg-white dark:bg-zinc-950 border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 resize-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Setting <span className="text-zinc-400 dark:text-zinc-600 font-normal">· where &amp; when</span></label>
              <Textarea
                placeholder="The world, region, and tone of the adventure…"
                value={form.setting}
                onChange={(e) => setForm({ ...form, setting: e.target.value })}
                rows={3}
                className="bg-white dark:bg-zinc-950 border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 resize-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Hook <span className="text-zinc-400 dark:text-zinc-600 font-normal">· the call to adventure</span></label>
              <Textarea
                placeholder="What draws the party in and sets them in motion…"
                value={form.hook}
                onChange={(e) => setForm({ ...form, hook: e.target.value })}
                rows={2}
                className="bg-white dark:bg-zinc-950 border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowCreate(false)} className="text-zinc-600 dark:text-zinc-400">
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate(form)}
              disabled={!form.name.trim() || createMutation.isPending}
              className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold"
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
