import React, { useState } from 'react';
import * as inputUI from '@/components/ui/input';
import EntityMentionTextarea from '@/components/common/EntityMentionTextarea';
import * as selectUI from '@/components/ui/select';
import { ChevronDown, ChevronRight, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCampaign } from '@/lib/CampaignContext';
import {
  CR_XP, CR_LIST, DIFFICULTY_LABELS_2014, DIFFICULTY_LABELS_2024, calc2014, calc2024, calcPf2e, pf2eCreatureXp,
} from '@/lib/encounterMath';

// shadcn primitives are untyped JS; any-typed aliases keep the typecheck ratchet flat.
const { Input } = /** @type {any} */ (inputUI);
const { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } = /** @type {any} */ (selectUI);

const fmt = (n) => Number(n).toLocaleString('en-US');

const DIFFICULTY_COLORS = {
  Trivial: 'text-zinc-500 dark:text-zinc-400',
  'Below Low': 'text-zinc-500 dark:text-zinc-400',
  Easy: 'text-emerald-600 dark:text-emerald-400',
  Low: 'text-emerald-600 dark:text-emerald-400',
  Medium: 'text-yellow-600 dark:text-yellow-400',
  Moderate: 'text-yellow-600 dark:text-yellow-400',
  Hard: 'text-orange-600 dark:text-orange-400',
  Severe: 'text-orange-600 dark:text-orange-400',
  High: 'text-red-600 dark:text-red-400',
  Deadly: 'text-red-600 dark:text-red-400',
  Extreme: 'text-red-600 dark:text-red-400',
};

const DEFAULT_CALC = {
  rules: 'dmg2014',
  party: [{ level: '5', count: '4' }],
  monsters: [{ cr: '3', count: '1' }],
  pfLevel: '5',
  pfSize: '4',
  creatures: [{ level: '5', count: '1' }],
};

const labelClass = 'text-[10px] uppercase tracking-widest dark:text-zinc-400 text-zinc-600 font-semibold block mb-1';
const inputClass = 'h-8 text-xs bg-zinc-100 border-zinc-300 text-zinc-900 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-200';

function Cell({ label, value }) {
  return (
    <div className="rounded dark:bg-zinc-800/60 bg-zinc-100 px-1.5 py-1">
      <p className="text-[10px] uppercase tracking-wider dark:text-zinc-400 text-zinc-600">{label}</p>
      <p className="text-xs font-mono font-semibold dark:text-zinc-300 text-zinc-700">{fmt(value)}</p>
    </div>
  );
}

function RemoveButton({ onClick, label }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="dark:text-zinc-500 text-zinc-500 hover:dark:text-red-400 hover:text-red-500 transition-colors">
      <X className="w-3.5 h-3.5" />
    </button>
  );
}

function AddButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1 text-xs dark:text-zinc-400 text-zinc-600 hover:dark:text-amber-400 hover:text-amber-700 transition-colors">
      <Plus className="w-3 h-3" /> {children}
    </button>
  );
}

// The calculator keeps its inputs in the encounter's extra_data.xp_calc, so the chosen
// rules and the party come back next time the encounter is opened.
function EncounterBalancer({ extraData, onChange, system }) {
  const [open, setOpen] = useState(false);
  const isPf2e = system.encounterMath === 'pf2e';
  const calc = { ...DEFAULT_CALC, ...(extraData?.xp_calc || {}) };
  const update = (patch) => onChange({ ...(extraData || {}), xp_calc: { ...calc, ...patch } });
  const updateRow = (key, i, patch) => update({ [key]: calc[key].map((row, idx) => (idx === i ? { ...row, ...patch } : row)) });
  const removeRow = (key, i) => update({ [key]: calc[key].filter((_, idx) => idx !== i) });

  const is2024 = calc.rules === 'dmg2024';
  const result5e = isPf2e ? null : (is2024 ? calc2024 : calc2014)({ party: calc.party, monsters: calc.monsters });
  const resultPf = isPf2e ? calcPf2e({ partyLevel: calc.pfLevel, partySize: calc.pfSize, creatures: calc.creatures }) : null;

  return (
    <div className="md:col-span-2 mt-2">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest dark:text-zinc-400 text-zinc-600 hover:dark:text-zinc-300 hover:text-zinc-700 transition-colors mb-2"
      >
        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        XP Budget Calculator
      </button>

      {open && (
        <div className="rounded-lg dark:bg-zinc-900/60 bg-zinc-50 border dark:border-zinc-800 border-zinc-200 p-3 space-y-3">
          {isPf2e ? (
            <>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className={labelClass} htmlFor="xp-pf-size">Party size (PCs)</label>
                  <Input id="xp-pf-size" value={calc.pfSize} onChange={e => update({ pfSize: e.target.value })} type="number" min={1} max={12} className={inputClass} />
                </div>
                <div className="flex-1">
                  <label className={labelClass} htmlFor="xp-pf-level">Party level</label>
                  <Input id="xp-pf-level" value={calc.pfLevel} onChange={e => update({ pfLevel: e.target.value })} type="number" min={1} max={20} className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1 text-center">
                {resultPf.budgets.map(b => <Cell key={b.key} label={b.label} value={b.budget} />)}
              </div>

              <div className="space-y-1.5">
                <span className={labelClass}>Creatures</span>
                {calc.creatures.map((c, i) => {
                  const xp = pf2eCreatureXp(c.level, resultPf.partyLevel);
                  const diff = parseInt(c.level, 10) - resultPf.partyLevel;
                  return (
                    <div key={i} className="flex gap-2 items-center">
                      <label className="sr-only" htmlFor={`xp-pf-lvl-${i}`}>Creature level</label>
                      <span className="text-xs dark:text-zinc-400 text-zinc-600">Level</span>
                      <Input id={`xp-pf-lvl-${i}`} value={c.level} onChange={e => updateRow('creatures', i, { level: e.target.value })} type="number" min={-1} max={30}
                        className={`w-16 h-7 text-xs ${inputClass.replace('h-8 ', '')}`} />
                      <span className="text-xs dark:text-zinc-400 text-zinc-600">×</span>
                      <label className="sr-only" htmlFor={`xp-pf-cnt-${i}`}>Count</label>
                      <Input id={`xp-pf-cnt-${i}`} value={c.count} onChange={e => updateRow('creatures', i, { count: e.target.value })} type="number" min={1}
                        className={`w-14 h-7 text-xs ${inputClass.replace('h-8 ', '')}`} />
                      <span className="flex-1 text-xs dark:text-zinc-400 text-zinc-600">
                        {xp != null ? `${diff >= 0 ? '+' : ''}${diff} vs party: ${xp} XP each` : 'Outside party level -4 to +4: no XP value'}
                      </span>
                      <RemoveButton onClick={() => removeRow('creatures', i)} label="Remove creature" />
                    </div>
                  );
                })}
                <AddButton onClick={() => update({ creatures: [...calc.creatures, { level: calc.pfLevel, count: '1' }] })}>Add creature</AddButton>
              </div>

              {resultPf.totalXp > 0 && (
                <div className="flex items-center justify-between pt-2 border-t dark:border-zinc-800 border-zinc-200">
                  <div className="text-xs dark:text-zinc-400 text-zinc-600">
                    Total <span className="dark:text-zinc-300 text-zinc-700 font-semibold">{fmt(resultPf.totalXp)} XP</span>
                    {' '}for {resultPf.partySize} PCs (budgets adjusted from the 4-PC table)
                  </div>
                  <span className={cn('text-sm font-bold', DIFFICULTY_COLORS[resultPf.difficulty])}>{resultPf.difficulty}</span>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Rules */}
              <div role="group" aria-label="Rules" className="flex gap-1.5">
                {[['dmg2014', '2014 rules'], ['dmg2024', '2024 rules']].map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={calc.rules === key} onClick={() => update({ rules: key })}
                    className={cn('px-2.5 py-1 rounded border text-xs transition-colors',
                      calc.rules === key
                        ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        : 'dark:border-zinc-700 border-zinc-300 dark:text-zinc-400 text-zinc-600 hover:dark:border-zinc-500 hover:border-zinc-400')}>
                    {label}
                  </button>
                ))}
              </div>

              {/* Party: one row per level */}
              <div className="space-y-1.5">
                <span className={labelClass}>Party</span>
                {calc.party.map((g, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <label className="sr-only" htmlFor={`xp-party-cnt-${i}`}>Number of characters</label>
                    <Input id={`xp-party-cnt-${i}`} value={g.count} onChange={e => updateRow('party', i, { count: e.target.value })} type="number" min={0} max={20}
                      className={`w-16 h-7 text-xs ${inputClass.replace('h-8 ', '')}`} />
                    <span className="text-xs dark:text-zinc-400 text-zinc-600">characters at level</span>
                    <label className="sr-only" htmlFor={`xp-party-lvl-${i}`}>Character level</label>
                    <Input id={`xp-party-lvl-${i}`} value={g.level} onChange={e => updateRow('party', i, { level: e.target.value })} type="number" min={1} max={20}
                      className={`w-16 h-7 text-xs ${inputClass.replace('h-8 ', '')}`} />
                    {calc.party.length > 1 && <RemoveButton onClick={() => removeRow('party', i)} label="Remove party row" />}
                  </div>
                ))}
                <AddButton onClick={() => update({ party: [...calc.party, { level: calc.party[calc.party.length - 1]?.level || '1', count: '1' }] })}>Add another level</AddButton>
              </div>

              {/* Thresholds / budgets */}
              {is2024 ? (
                <div className="grid grid-cols-3 gap-1 text-center">
                  {DIFFICULTY_LABELS_2024.map((label, i) => <Cell key={label} label={label} value={result5e.budgets[i]} />)}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1 text-center">
                  {DIFFICULTY_LABELS_2014.map((label, i) => <Cell key={label} label={label} value={result5e.thresholds[i]} />)}
                </div>
              )}

              {/* Monsters */}
              <div className="space-y-1.5">
                <span className={labelClass}>Monsters</span>
                {calc.monsters.map((m, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <Select value={m.cr} onValueChange={v => updateRow('monsters', i, { cr: v })}>
                      <SelectTrigger aria-label="Challenge rating" className="flex-1 h-7 text-xs bg-zinc-100 border-zinc-300 text-zinc-700 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-300"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800 max-h-48">
                        {CR_LIST.map(cr => <SelectItem key={cr} value={cr} className="text-zinc-300 text-xs">CR {cr} ({fmt(CR_XP[cr])} XP)</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <span className="text-xs dark:text-zinc-400 text-zinc-600">×</span>
                    <Input aria-label="Count" value={m.count} onChange={e => updateRow('monsters', i, { count: e.target.value })} type="number" min={1}
                      className={`w-14 h-7 text-xs ${inputClass.replace('h-8 ', '')}`} />
                    <RemoveButton onClick={() => removeRow('monsters', i)} label="Remove monster" />
                  </div>
                ))}
                <AddButton onClick={() => update({ monsters: [...calc.monsters, { cr: '1', count: '1' }] })}>Add monster</AddButton>
              </div>

              {/* Result */}
              {result5e.difficulty && (
                <div className="flex items-center justify-between pt-2 border-t dark:border-zinc-800 border-zinc-200">
                  <div className="text-xs dark:text-zinc-400 text-zinc-600">
                    {is2024 ? (
                      <>Total <span className="dark:text-zinc-300 text-zinc-700 font-semibold">{fmt(result5e.totalXp)} XP</span> for {result5e.partySize} characters</>
                    ) : (
                      <>
                        {fmt(result5e.rawXp)} XP × {result5e.multiplier} = <span className="dark:text-zinc-300 text-zinc-700 font-semibold">{fmt(result5e.adjustedXp)} XP</span>
                        {(result5e.partySize < 3 || result5e.partySize >= 6) && ' (multiplier shifted for party size)'}
                      </>
                    )}
                  </div>
                  <span className={cn('text-sm font-bold', DIFFICULTY_COLORS[result5e.difficulty])}>{result5e.difficulty}</span>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs text-zinc-500 uppercase tracking-widest font-semibold mb-2 block">{label}</label>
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

const DIFFICULTIES = ['Trivial', 'Easy', 'Medium', 'Hard', 'Deadly'];

export default function EncounterFields({ extraData, onChange }) {
  const { system } = useCampaign();
  const get = (key) => extraData?.[key] || '';
  const set = (key, val) => onChange({ ...(extraData || {}), [key]: val });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <SectionDivider label="Overview" />
      <Field label="Difficulty">
        <Select value={get('difficulty')} onValueChange={(v) => set('difficulty', v)}>
          <SelectTrigger className="bg-zinc-100 border-zinc-300 text-zinc-700 text-sm h-9 dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-300"><SelectValue placeholder="Select difficulty" /></SelectTrigger>
          <SelectContent className="bg-white border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800">
            {DIFFICULTIES.map((d) => <SelectItem key={d} value={d} className="text-zinc-300 text-xs">{d}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      {system.encounterMath && (
        <Field label="XP Budget"><TextInput value={get('xp')} onChange={(v) => set('xp', v)} placeholder="e.g. 1,800 XP" /></Field>
      )}

      <SectionDivider label="Setup" />
      <div className="md:col-span-2"><Field label="Enemy Composition"><TextArea value={get('enemies')} onChange={(v) => set('enemies', v)} placeholder="What enemies? How many? Variants?" /></Field></div>
      <div className="md:col-span-2"><Field label="Terrain & Environment"><TextArea value={get('terrain')} onChange={(v) => set('terrain', v)} placeholder="Where does this take place? Environmental hazards, features?" /></Field></div>
      <div className="md:col-span-2"><Field label="Enemy Tactics"><TextArea value={get('tactics')} onChange={(v) => set('tactics', v)} placeholder="How do enemies fight? Morale? Retreat conditions?" /></Field></div>

      {system.encounterMath && <EncounterBalancer extraData={extraData} onChange={onChange} system={system} />}

      <SectionDivider label="Presentation" />
      <div className="md:col-span-2"><Field label="Read-Aloud Description"><TextArea value={get('read_aloud')} onChange={(v) => set('read_aloud', v)} placeholder="The text you read to players when the encounter begins..." /></Field></div>
      <div className="md:col-span-2"><Field label="Treasure & Rewards"><TextArea value={get('treasure')} onChange={(v) => set('treasure', v)} placeholder="Loot, magic items, information rewards..." /></Field></div>
    </div>
  );
}