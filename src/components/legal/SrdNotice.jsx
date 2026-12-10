import React from 'react';

// The single source for the SRD 5.1 credit. Wizards of the Coast licenses the
// SRD 5.1 under CC BY 4.0 on condition that this exact statement is included,
// and asks for no other attribution regarding Wizards (so no "© Wizards…" lines
// elsewhere). Don't reword it. "5E compatible" is the allowed compatibility wording.
export const SRD = {
  url: 'https://dnd.wizards.com/resources/systems-reference-document',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/legalcode',
};

const LINK = 'underline underline-offset-2 hover:text-amber-600 dark:hover:text-amber-400 transition-colors';

/** The attribution statement Wizards requires for SRD 5.1, verbatim. */
export function SrdNotice({ className = '', linkClassName = LINK }) {
  return (
    <span className={className}>
      This work includes material taken from the System Reference Document 5.1 (&quot;SRD 5.1&quot;) by Wizards of the
      Coast LLC and available at{' '}
      <a href={SRD.url} target="_blank" rel="noopener noreferrer" className={linkClassName}>{SRD.url}</a>. The SRD 5.1 is
      licensed under the Creative Commons Attribution 4.0 International License available at{' '}
      <a href={SRD.licenseUrl} target="_blank" rel="noopener noreferrer" className={linkClassName}>{SRD.licenseUrl}</a>.
    </span>
  );
}

// Products and games named on the public marketing pages (compare, features).
export const NAMED_PRODUCTS = [
  'World Anvil', 'Kanka', 'LegendKeeper', 'Notion', 'Obsidian', 'Roll20', 'Foundry VTT', 'Owlbear Rodeo', 'Pathfinder',
];

/**
 * Trademark / non-affiliation line. Pass `showNamed` on the marketing pages to
 * list the other products they name.
 */
export function TrademarkNotice({ className = '', showNamed = false }) {
  return (
    <p className={className}>
      Dungeons &amp; Dragons, D&amp;D and D&amp;D Beyond are trademarks of Wizards of the Coast LLC.{' '}
      {showNamed
        ? <>Other names used on this site, including {NAMED_PRODUCTS.join(', ')}, are trademarks of their respective owners.</>
        : <>Other game names mentioned in GM/OS are trademarks of their respective owners.</>}
      {' '}GM/OS is an independent product and is not affiliated with or endorsed by any of them.
    </p>
  );
}
