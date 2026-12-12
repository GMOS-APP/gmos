import React from 'react';
import { Input } from '@/components/ui/input';
import EntityMentionTextarea from '@/components/common/EntityMentionTextarea';
import PlayerSees from './PlayerSees';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const TYPE = 'thread';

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

const URGENCIES = ['Low', 'Medium', 'High', 'Critical'];

export default function ThreadFields({ extraData, onChange }) {
  const get = (key) => extraData?.[key] || '';
  const set = (key, val) => onChange({ ...(extraData || {}), [key]: val });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SectionDivider label="Status" />
      <Field label="Urgency" fk="urgency">
        <Select value={get('urgency')} onValueChange={(v) => set('urgency', v)}>
          <SelectTrigger className="bg-zinc-100 border-zinc-300 text-zinc-700 text-sm h-9 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-300"><SelectValue placeholder="Select urgency" /></SelectTrigger>
          <SelectContent className="bg-white border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800">
            {URGENCIES.map((u) => <SelectItem key={u} value={u} className="text-zinc-300 text-xs">{u}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Session Introduced" fk="session_introduced"><TextInput value={get('session_introduced')} onChange={(v) => set('session_introduced', v)} placeholder="e.g. Session 3" /></Field>

      <SectionDivider label="Details" />
      <div className="md:col-span-2"><Field label="Current Situation & Stakes" fk="situation"><TextArea value={get('situation')} onChange={(v) => set('situation', v)} placeholder="What the world can see right now, and what's at stake. Hidden plans go in Potential Outcomes." /></Field></div>
      <div className="md:col-span-2"><Field label="Key NPCs Involved" fk="key_npcs"><TextArea value={get('key_npcs')} onChange={(v) => set('key_npcs', v)} placeholder="Who is publicly involved in this thread?" /></Field></div>
      <div className="md:col-span-2"><Field label="Potential Outcomes" fk="outcomes"><TextArea value={get('outcomes')} onChange={(v) => set('outcomes', v)} placeholder="Success / failure outcomes and branching paths..." /></Field></div>
      <div className="md:col-span-2"><Field label="Clues & Breadcrumbs" fk="clues"><TextArea value={get('clues')} onChange={(v) => set('clues', v)} placeholder="How can players learn about or advance this thread?" /></Field></div>
    </div>
  );
}