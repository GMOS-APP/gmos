import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { LayoutGrid, Shapes, HelpCircle } from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import AccountMenu, { PlusPill } from '@/components/layout/AccountMenu';
import { cn } from '@/lib/utils';

// Slim top navigation for the account-level, full-bleed pages (Account Settings,
// Entity Types, Upgrade, About) which otherwise have no chrome to navigate from.
// Account, membership, admin and sign-out are in the account menu on the right.
const NAV = [
  { page: 'CampaignList', label: 'Campaigns', to: createPageUrl('CampaignList'), Icon: LayoutGrid },
  { page: 'EntityTypes', label: 'Entity Types', to: createPageUrl('EntityTypes'), Icon: Shapes },
  { page: 'Help', label: 'Help', to: createPageUrl('Help'), Icon: HelpCircle },
];

export default function AccountTopBar({ currentPageName }) {
  return (
    <header className="gm-taskbar sticky top-0 z-40 flex items-center gap-1 px-3 h-12 border-b-[1.5px] border-zinc-950 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-950">
      <Link
        to={createPageUrl('CampaignList')}
        className="text-[15px] font-extrabold tracking-tight text-zinc-950 dark:text-zinc-100 px-2 flex-shrink-0"
      >
        GM<span className="text-amber-500">/</span>OS
      </Link>
      <div className="w-px h-5 bg-zinc-200 dark:bg-zinc-800 mx-1" />
      <nav className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
        {NAV.map(({ page, label, to, Icon }) => {
          const active = currentPageName === page;
          return (
            <Link
              key={page}
              to={to}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors',
                active
                  ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="ml-auto flex items-center gap-1 flex-shrink-0">
        <PlusPill source="account_bar" className="hidden sm:inline-flex" />
        <ThemeToggle />
        <AccountMenu />
      </div>
    </header>
  );
}
