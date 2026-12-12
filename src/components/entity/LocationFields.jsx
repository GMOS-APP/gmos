import React from 'react';
import { Input } from '@/components/ui/input';
import EntityMentionTextarea from '@/components/common/EntityMentionTextarea';
import PlayerSees from './PlayerSees';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCampaign } from '@/lib/CampaignContext';

const TYPE = 'location';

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

export default function LocationFields({ extraData, onChange }) {
  const { system } = useCampaign();
  const get = (key) => extraData?.[key] || '';
  const set = (key, val) => onChange({ ...(extraData || {}), [key]: val });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SectionDivider label="Classification" />
      <Field label="Location Type" fk="location_type">
        <Select value={get('location_type')} onValueChange={(v) => set('location_type', v)}>
          <SelectTrigger className="bg-zinc-100 border-zinc-300 text-zinc-700 text-sm h-9 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-300"><SelectValue placeholder="Select type" /></SelectTrigger>
          <SelectContent className="bg-white border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800">
            {system.locationTypes.map((t) => <SelectItem key={t} value={t} className="text-zinc-300 text-xs">{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Region / Area" fk="region"><TextInput value={get('region')} onChange={(v) => set('region', v)} placeholder="e.g. The Sword Coast, Underdark" /></Field>

      <SectionDivider label="Description" />
      <div className="md:col-span-2"><Field label="Atmosphere & Sensory Details" fk="atmosphere"><TextArea value={get('atmosphere')} onChange={(v) => set('atmosphere', v)} placeholder="What does it look, sound, smell like? What's the mood?" /></Field></div>
      <div className="md:col-span-2"><Field label="Notable Features & POIs" fk="notable_features"><TextArea value={get('notable_features')} onChange={(v) => set('notable_features', v)} placeholder="Key landmarks, districts, rooms, or points of interest..." /></Field></div>
      <div className="md:col-span-2"><Field label="Inhabitants" fk="inhabitants"><TextArea value={get('inhabitants')} onChange={(v) => set('inhabitants', v)} placeholder="Who can players meet here? Hidden residents go in Secrets." /></Field></div>

      <SectionDivider label="Story" />
      <div className="md:col-span-2"><Field label="Secrets & Hidden Elements" fk="secrets"><TextArea value={get('secrets')} onChange={(v) => set('secrets', v)} placeholder="What hidden things can players discover here?" /></Field></div>
      <div className="md:col-span-2"><Field label="Adventure Hooks" fk="hooks"><TextArea value={get('hooks')} onChange={(v) => set('hooks', v)} placeholder="Why would adventurers come here?" /></Field></div>
    </div>
  );
}