import React from 'react';
import BackButton from '@/components/layout/BackButton';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import AccountMenu from '@/components/layout/AccountMenu';

// Standalone wrapper for the public legal pages (Privacy, Terms). Works both
// pre-auth (linked from the landing page) and in-app.
export default function LegalShell({ title, updated, children }) {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200">
      <header className="border-b border-zinc-200 dark:border-zinc-800/70">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            GM<span className="text-amber-500">/</span>OS
          </Link>
          <div className="flex items-center gap-4">
            <BackButton fallback="/" fallbackLabel="Home" className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-300" />
            <AccountMenu compact />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">{title}</h1>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">Last updated: {updated}</p>

        <div className="legal-body mt-8 space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {children}
        </div>

        <footer className="mt-12 pt-6 border-t border-zinc-200 dark:border-zinc-800/70 text-xs text-zinc-600 dark:text-zinc-400">
          <Link to={createPageUrl('PrivacyPolicy')} className="hover:underline">Privacy Policy</Link>
          <span className="mx-2">·</span>
          <Link to={createPageUrl('Terms')} className="hover:underline">Terms of Service</Link>
          <span className="mx-2">·</span>
          <Link to={createPageUrl('About')} className="hover:underline">About &amp; Attributions</Link>
          <span className="mx-2">·</span>
          <span className="font-mono">GM/OS · by Trisden</span>
        </footer>
      </main>
    </div>
  );
}

export function H2({ children }) {
  return <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pt-2">{children}</h2>;
}
export function P({ children }) {
  return <p>{children}</p>;
}
export function UL({ children }) {
  return <ul className="list-disc pl-5 space-y-1">{children}</ul>;
}
