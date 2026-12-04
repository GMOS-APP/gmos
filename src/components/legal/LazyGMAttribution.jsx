import React from 'react';
import { cn } from '@/lib/utils';

// The single source for crediting Sly Flourish (Michael E. Shea). The Lazy GM's
// Resource Document is CC BY 4.0, and its author asks for this exact attribution
// statement, with these links. Use <LazyGMNotice /> wherever we credit it, and
// don't reword the statement.
export const LAZY_GM = {
  docTitle: "Lazy GM's Resource Document",
  docUrl: 'https://slyflourish.com/lazy_gm_resource_document.html',
  author: 'Michael E. Shea',
  site: 'SlyFlourish.com',
  siteUrl: 'https://slyflourish.com',
  license: 'Creative Commons Attribution 4.0 International License',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  patreonUrl: 'https://www.patreon.com/slyflourish',
};

const LINK = 'underline underline-offset-2 hover:text-amber-600 dark:hover:text-amber-400 transition-colors';

function Ext({ href, className, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
}

/** The attribution statement the author asks for, verbatim, with its links. */
export function LazyGMNotice({ className = '', linkClassName = LINK }) {
  return (
    <span className={className}>
      This work includes material taken from the <Ext href={LAZY_GM.docUrl} className={linkClassName}>{LAZY_GM.docTitle}</Ext> by{' '}
      {LAZY_GM.author} of <Ext href={LAZY_GM.siteUrl} className={linkClassName}>{LAZY_GM.site}</Ext>, available under a{' '}
      <Ext href={LAZY_GM.licenseUrl} className={linkClassName}>{LAZY_GM.license}</Ext>.
    </span>
  );
}

/** Credit shown on the Village of Whitesparrow demo campaign. */
export function DemoCampaignCredit({ className = '' }) {
  return (
    <p className={cn('text-xs text-zinc-500 dark:text-zinc-500 leading-relaxed', className)}>
      The Village of Whitesparrow is adapted from Sly Flourish&apos;s <em>Fantastic Adventures</em>, as released in the{' '}
      <Ext href={LAZY_GM.docUrl} className={LINK}>{LAZY_GM.docTitle}</Ext> by {LAZY_GM.author} (
      <Ext href={LAZY_GM.siteUrl} className={LINK}>{LAZY_GM.site}</Ext>), under{' '}
      <Ext href={LAZY_GM.licenseUrl} className={LINK}>CC BY 4.0</Ext>. Reorganised into GM/OS entries and lightly edited.
    </p>
  );
}
