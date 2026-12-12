import React from 'react';
import { Input } from '@/components/ui/input';
import EntityMentionTextarea from '@/components/common/EntityMentionTextarea';
import PlayerSees from './PlayerSees';

const TYPE = 'faction';

function Field({ label, children, fk }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <label className="text-xs text-zinc-500 uppercase tracking-widest font-semibold">{label}</label>
        <PlayerSees type={TYPE} fieldKey={fk} />
      </div>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder }) {
  return (
    <Input
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="bg-zinc-100 border-zinc-300 text-zinc-900 placeholder:text-zinc-500 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-200 dark:placeholder:text-zinc-600"
    />
  );
}

function TextArea({ value, onChange, placeholder, rows = 3 }) {
  return (
    <EntityMentionTextarea
      value={value || ''}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      className="bg-zinc-100 border-zinc-300 text-zinc-900 placeholder:text-zinc-500 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-200 dark:placeholder:text-zinc-600 resize-none"
    />
  );
}

function SectionDivider({ label }) {
  return (
    <div className="md:col-span-2 flex items-center gap-3 pt-3">
      <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest whitespace-nowrap">{label}</span>
      <div className="flex-1 h-px bg-zinc-800" />
    </div>
  );
}

export default function FactionFields({ extraData, onChange }) {
  const get = (key) => extraData?.[key] || '';
  const set = (key, val) => onChange({ ...(extraData || {}), [key]: val });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SectionDivider label="Identity" />
      <Field label="Faction Type" fk="faction_type"><TextInput value={get('faction_type')} onChange={(v) => set('faction_type', v)} placeholder="e.g. Guild, Cult, Noble House, Military" /></Field>
      <Field label="Base of Operations" fk="base"><TextInput value={get('base')} onChange={(v) => set('base', v)} placeholder="Where are they headquartered?" /></Field>

      <SectionDivider label="Organization" />
      <div className="md:col-span-2"><Field label="Goals & Agenda" fk="goals"><TextArea value={get('goals')} onChange={(v) => set('goals', v)} placeholder="What does this faction want? What are they working toward?" /></Field></div>
      <div className="md:col-span-2"><Field label="Structure & Leadership" fk="structure"><TextArea value={get('structure')} onChange={(v) => set('structure', v)} placeholder="How are they organized? Who leads them? Rank structure?" /></Field></div>
      <div className="md:col-span-2"><Field label="Resources & Power" fk="resources"><TextArea value={get('resources')} onChange={(v) => set('resources', v)} placeholder="What assets, wealth, and influence do they command?" /></Field></div>

      <SectionDivider label="Story" />
      <div className="md:col-span-2"><Field label="Allies & Enemies" fk="relationships"><TextArea value={get('relationships')} onChange={(v) => set('relationships', v)} placeholder="Key alliances and rivalries with other factions..." /></Field></div>
      <div className="md:col-span-2"><Field label="Joining Requirements" fk="joining"><TextArea value={get('joining')} onChange={(v) => set('joining', v)} placeholder="How can PCs join? What ranks are available?" /></Field></div>
    </div>
  );
}