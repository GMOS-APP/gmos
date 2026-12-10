import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LayoutGrid, UserCog, CreditCard, ShieldCheck, LogOut, Sparkles, LogIn, Info } from 'lucide-react';
import * as menuUI from '@/components/ui/dropdown-menu';
import { useAuth } from '@/lib/AuthContext';
import { PLAN_LABELS } from '@/lib/plans';
import { createPageUrl } from '@/utils';
import { loginHref } from '@/lib/postLogin';
import { useUpgrade, usePlusOffer } from '@/components/billing/UpgradeProvider';
import { cn } from '@/lib/utils';

const {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} = /** @type {any} */ (menuUI);

const initialOf = (user) => {
  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || '?';
  return name.trim()[0]?.toUpperCase() || '?';
};

/**
 * The one account control, used in every page header: "Sign in" when signed out;
 * otherwise an avatar menu with membership, account, admin and sign out.
 * @param {{ className?: string, compact?: boolean }} props
 */
export default function AccountMenu({ className = '', compact = false }) {
  const { user, isAuthenticated, isLoadingAuth, isPlus, plan, isAdmin, logout } = useAuth();
  const { openUpgrade } = useUpgrade();
  const { trialDays } = usePlusOffer();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  if (isLoadingAuth) return <span className={cn('inline-block w-8 h-8', className)} aria-hidden />;

  if (!isAuthenticated) {
    return (
      <Link
        to={loginHref(pathname + search)}
        className={cn(
          'inline-flex items-center gap-1.5 h-8 px-3 rounded-sm border-[1.5px] border-zinc-950 dark:border-zinc-400 text-xs font-semibold text-zinc-950 dark:text-zinc-100 hover:bg-zinc-950 hover:text-zinc-50 dark:hover:bg-zinc-100 dark:hover:text-zinc-950 transition-colors whitespace-nowrap',
          className,
        )}
      >
        <LogIn className="w-3.5 h-3.5" /> Sign in
      </Link>
    );
  }

  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || null;
  const planLine = isPlus ? `GM/OS+ ${PLAN_LABELS[plan] || ''}`.trim() : 'Free plan · 1 campaign';
  const signOut = async () => {
    sessionStorage.removeItem('gmos_booted');
    await logout();
    navigate('/');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          title={user?.email || 'Account'}
          className={cn(
            'inline-flex items-center gap-1.5 h-8 pl-0.5 pr-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-zinc-900 dark:hover:border-zinc-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
            compact && 'pr-0.5',
            className,
          )}
        >
          <span className="w-7 h-7 rounded-full bg-zinc-950 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 flex items-center justify-center text-xs font-bold">
            {initialOf(user)}
          </span>
          {!compact && (
            <span className={cn('hidden sm:inline font-mono text-[10px] font-semibold uppercase tracking-wider', isPlus ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-600 dark:text-zinc-400')}>
              {isPlus ? 'GM/OS+' : 'Free'}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          {name && <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">{name}</p>}
          <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
          <p className={cn('mt-1 font-mono text-[10px] uppercase tracking-wider', isPlus ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-500')}>{planLine}</p>
        </DropdownMenuLabel>
        {!isPlus && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => openUpgrade('account_menu')} className="flex items-start gap-2 py-2 cursor-pointer">
              <Sparkles className="w-4 h-4 mt-0.5 text-amber-500" />
              <span>
                <span className="block font-semibold">Get GM/OS<span className="text-amber-500">+</span></span>
                <span className="block text-[11px] text-zinc-500">{trialDays ? `Unlimited campaigns · ${trialDays} days free` : 'Unlimited campaigns'}</span>
              </span>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(createPageUrl('CampaignList'))} className="gap-2 cursor-pointer">
          <LayoutGrid className="w-4 h-4" /> Campaigns
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(createPageUrl('AccountSettings'))} className="gap-2 cursor-pointer">
          <UserCog className="w-4 h-4" /> Account settings
        </DropdownMenuItem>
        {isPlus && (
          <DropdownMenuItem onSelect={() => navigate(`${createPageUrl('AccountSettings')}?manage=1`)} className="gap-2 cursor-pointer">
            <CreditCard className="w-4 h-4" /> {plan === 'lifetime' ? 'Billing & receipts' : 'Manage membership'}
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem onSelect={() => navigate('/admin')} className="gap-2 cursor-pointer">
            <ShieldCheck className="w-4 h-4" /> Admin console
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => navigate(createPageUrl('About'))} className="gap-2 cursor-pointer">
          <Info className="w-4 h-4" /> About GM/OS &amp; legal
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut} className="gap-2 cursor-pointer text-red-600 dark:text-red-400 focus:text-red-700">
          <LogOut className="w-4 h-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Small "GM/OS+" button for free users in page headers; hidden for members and
 * signed-out visitors. Opens the quick plan picker.
 * @param {{ source: string, className?: string }} props
 */
export function PlusPill({ source, className = '' }) {
  const { isAuthenticated, isPlus } = useAuth();
  const { openUpgrade } = useUpgrade();
  const { trialDays } = usePlusOffer();
  if (!isAuthenticated || isPlus) return null;
  return (
    <button
      type="button"
      onClick={() => openUpgrade(source)}
      title={trialDays ? `Unlimited campaigns — try it free for ${trialDays} days` : 'Unlimited campaigns'}
      className={cn(
        'inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
        className,
      )}
    >
      GM/OS+
      {trialDays ? <span className="hidden lg:inline font-semibold">· {trialDays} days free</span> : null}
    </button>
  );
}
