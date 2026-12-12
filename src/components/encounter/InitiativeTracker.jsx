import React, { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { WorldEntity } from '@/api/entities';
import { Plus, Trash2, ChevronUp, ChevronDown, SkipForward, RotateCcw, Swords, Shield, User, Minus, Dice5, Search, X } from 'lucide-react';
import * as buttonUI from '@/components/ui/button';
import * as inputUI from '@/components/ui/input';
import * as badgeUI from '@/components/ui/badge';
import { initiativeMod, maxHp, armorClass, signed, COMBATANT_TYPES } from '@/lib/combatStats';
import { useCampaign } from '@/lib/CampaignContext';
import { conditionList, conditionName, parseCondition, addCondition, stepCondition } from '@/lib/conditions';
import { loadInitiativeState, saveInitiativeState, clearInitiativeState } from '@/lib/initiativeStorage';

// shadcn primitives are untyped JS; any-typed aliases keep the typecheck ratchet flat.
const { Button } = /** @type {any} */ (buttonUI);
const { Input } = /** @type {any} */ (inputUI);
const { Badge } = /** @type {any} */ (badgeUI);

const TYPE_COLORS = {
  player_character: 'border-blue-500/50 bg-blue-500/5',
  npc: 'border-amber-500/50 bg-amber-500/5',
  creature: 'border-red-500/50 bg-red-500/5',
};
const TYPE_BADGE = {
  player_character: 'border-blue-500/40 text-blue-400',
  npc: 'border-amber-500/40 text-amber-400',
  creature: 'border-red-500/40 text-red-400',
};
const TYPE_ICON = {
  player_character: <User className="w-3.5 h-3.5" />,
  npc: <Shield className="w-3.5 h-3.5" />,
  creature: <Swords className="w-3.5 h-3.5" />,
};
const TYPE_LABEL = {
  player_character: 'PC',
  npc: 'NPC',
  creature: 'Creature',
};

// Stats come from combatStats (PCs store numbers, creatures store text); unknown HP/AC default to 10.
const getMaxHp = (entity) => maxHp(entity) ?? 10;
const getAc = (entity) => armorClass(entity) ?? 10;

function rollD20(mod) {
  return Math.floor(Math.random() * 20) + 1 + mod;
}

// ── HP Control ──────────────────────────────────────────────────────────
function HpControl({ current, max, onChange }) {
  const [delta, setDelta] = useState('');
  const pct = max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0;
  const barColor = pct > 50 ? 'bg-green-500' : pct > 25 ? 'bg-amber-500' : 'bg-red-500';

  const apply = (sign) => {
    const val = parseInt(delta, 10);
    if (!isNaN(val) && val > 0) {
      onChange(Math.max(0, Math.min(max, current + sign * val)));
      setDelta('');
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <button onClick={() => apply(-1)} className="w-8 h-8 sm:w-6 sm:h-6 rounded flex items-center justify-center bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors" title="Deal damage">
          <Minus className="w-3 h-3" />
        </button>
        <Input
          value={delta}
          onChange={(e) => setDelta(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => { if (e.key === 'Enter') apply(-1); }}
          placeholder="0"
          className="w-12 h-8 sm:h-6 text-center text-xs bg-zinc-900 border-zinc-700 text-zinc-200 px-1"
        />
        <button onClick={() => apply(1)} className="w-8 h-8 sm:w-6 sm:h-6 rounded flex items-center justify-center bg-green-500/10 hover:bg-green-500/20 text-green-400 transition-colors" title="Heal">
          <Plus className="w-3 h-3" />
        </button>
        <span className="text-xs text-zinc-300 tabular-nums ml-1">
          <span className="font-bold">{current}</span>
          <span className="text-zinc-600">/{max}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden w-full">
        <div className={`h-full rounded-full transition-all duration-300 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ── Condition Picker ──────────────────────────────────────────────────────────
// The preset list depends on the campaign's system (src/lib/conditions.js); valued
// conditions (PF2e Frightened 2) start at 1 and are adjusted on the chip.
function ConditionPicker({ conditions, onChange, system }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const applied = conditions.map((c) => conditionName(c).toLowerCase());
  const submitCustom = () => {
    if (!custom.trim()) return;
    onChange(addCondition(conditions, system, custom));
    setCustom('');
  };
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="text-[10px] text-zinc-600 hover:text-zinc-400 border border-zinc-800 hover:border-zinc-700 rounded px-1.5 py-0.5 transition-colors">
        + condition
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 bg-zinc-900 border border-zinc-700 rounded-lg p-2 w-56 max-w-[calc(100vw-1rem)] shadow-xl">
          <div className="grid grid-cols-2 gap-1 max-h-56 overflow-y-auto">
            {conditionList(system).map((c) => {
              const active = applied.includes(c.toLowerCase());
              return (
                <button key={c} onClick={() => onChange(active ? conditions.filter((x) => conditionName(x).toLowerCase() !== c.toLowerCase()) : addCondition(conditions, system, c))}
                  aria-pressed={active}
                  className={`text-[10px] px-2 py-1 rounded text-left transition-colors ${active ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'text-zinc-400 hover:bg-zinc-800'}`}>
                  {c}
                </button>
              );
            })}
          </div>
          <div className="flex gap-1 mt-2 pt-2 border-t border-zinc-800">
            <Input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submitCustom(); }}
              placeholder="Custom…" aria-label="Custom condition" className="h-6 text-[10px] px-1.5 bg-zinc-900 border-zinc-700 text-zinc-200" />
            <button onClick={submitCustom} disabled={!custom.trim()} className="text-[10px] text-amber-400 disabled:opacity-40 px-1">Add</button>
          </div>
          <button onClick={() => setOpen(false)} className="w-full text-[10px] text-zinc-600 hover:text-zinc-400 mt-1 pt-1 border-t border-zinc-800">Close</button>
        </div>
      )}
    </div>
  );
}

// ── Entity Picker Panel ──────────────────────────────────────────────────────────
function EntityPicker({ campaignEntities, alreadyAdded, onPick, onManual, onClose, system }) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('player_character');

  const filtered = campaignEntities.filter(
    (e) => e.entity_type === tab && e.name.toLowerCase().includes(search.toLowerCase()) && !alreadyAdded.has(e.id)
  );

  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-900/80 p-3 space-y-2">
      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1">
        {COMBATANT_TYPES.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)}
            className={`text-xs py-1 rounded border transition-colors ${tab === t ? `${TYPE_COLORS[t]} ${TYPE_BADGE[t]}` : 'border-zinc-700 text-zinc-500 hover:border-zinc-600'}`}>
            {TYPE_LABEL[t]}s
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-zinc-600" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search entities..." className="pl-6 h-7 text-xs bg-zinc-900 border-zinc-700 text-zinc-200 placeholder:text-zinc-600" />
      </div>

      {/* Entity list */}
      <div className="max-h-48 overflow-y-auto space-y-1 pr-0.5">
        {filtered.length === 0 ? (
          <p className="text-xs text-zinc-600 text-center py-3">No {TYPE_LABEL[tab]}s found in this campaign.</p>
        ) : (
          filtered.map((entity) => {
            const init = initiativeMod(entity, system);
            const hp = getMaxHp(entity);
            const ac = getAc(entity);
            return (
              <button key={entity.id} onClick={() => onPick(entity)}
                className="w-full flex items-center justify-between p-2 rounded text-left hover:bg-zinc-800/60 group transition-colors">
                <div>
                  <span className="text-xs font-medium text-zinc-200 group-hover:text-amber-300">{entity.name}</span>
                  {entity.summary && <p className="text-[10px] text-zinc-600 truncate max-w-[200px]">{entity.summary}</p>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  <span className="text-[10px] text-zinc-600">HP {hp}</span>
                  <span className="text-[10px] text-zinc-600">AC {ac}</span>
                  <span className="text-[10px] text-zinc-500">{init.known ? `${init.label === 'Perception' ? 'Perc' : init.label} ${signed(init.mod)}` : `${init.label === 'Perception' ? 'Perc' : init.label} ?`}</span>
                  <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded px-1.5 py-0.5 opacity-0 group-hover:opacity-100">Add</span>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-zinc-800">
        <button onClick={onManual} className="text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors">+ Add manually</button>
        <span className="text-zinc-800 text-[10px]">·</span>
        <button onClick={onClose} className="text-[10px] text-zinc-600 hover:text-zinc-400 transition-colors">Cancel</button>
      </div>
    </div>
  );
}

// ── Manual Add Form ──────────────────────────────────────────────────────────
function ManualForm({ onAdd, onCancel }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('creature');
  const [initiative, setInitiative] = useState('');
  const [maxHp, setMaxHp] = useState('');
  const [ac, setAc] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      initiative: parseInt(initiative, 10) || 0,
      maxHp: parseInt(maxHp, 10) || 10,
      currentHp: parseInt(maxHp, 10) || 10,
      ac: parseInt(ac, 10) || 10,
      conditions: [],
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-3 rounded-lg border border-zinc-700 bg-zinc-900/60 space-y-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-zinc-400 font-semibold">Manual Entry</span>
        <button type="button" onClick={onCancel} className="text-zinc-600 hover:text-zinc-400"><X className="w-3.5 h-3.5" /></button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {['player_character', 'npc', 'creature'].map((key) => (
          <button key={key} type="button" onClick={() => setType(key)}
            className={`text-xs py-1 rounded border transition-colors ${type === key ? `${TYPE_COLORS[key]} ${TYPE_BADGE[key]}` : 'border-zinc-700 text-zinc-500 hover:border-zinc-600'}`}>
            {TYPE_LABEL[key]}
          </button>
        ))}
      </div>
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="h-8 text-sm bg-zinc-900 border-zinc-700 text-zinc-200 placeholder:text-zinc-600" autoFocus />
      <div className="grid grid-cols-3 gap-1.5">
        <div>
          <label className="text-[10px] text-zinc-600 uppercase tracking-wider block mb-0.5">Initiative</label>
          <Input value={initiative} onChange={(e) => setInitiative(e.target.value)} placeholder="15" className="h-7 text-xs bg-zinc-900 border-zinc-700 text-zinc-200" />
        </div>
        <div>
          <label className="text-[10px] text-zinc-600 uppercase tracking-wider block mb-0.5">Max HP</label>
          <Input value={maxHp} onChange={(e) => setMaxHp(e.target.value)} placeholder="30" className="h-7 text-xs bg-zinc-900 border-zinc-700 text-zinc-200" />
        </div>
        <div>
          <label className="text-[10px] text-zinc-600 uppercase tracking-wider block mb-0.5">AC</label>
          <Input value={ac} onChange={(e) => setAc(e.target.value)} placeholder="13" className="h-7 text-xs bg-zinc-900 border-zinc-700 text-zinc-200" />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" className="flex-1 h-7 text-xs bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold" disabled={!name.trim()}>Add</Button>
        <Button type="button" size="sm" variant="ghost" className="h-7 text-xs text-zinc-500" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────
export default function InitiativeTracker({ campaignId, encounterId }) {
  const { system } = useCampaign();
  const initLabel = system.initiativeStat === 'perception' ? 'Perception' : 'DEX';
  // The fight is kept in localStorage per encounter, so a reload doesn't lose it.
  const [saved] = useState(() => loadInitiativeState(encounterId));
  const [combatants, setCombatants] = useState(saved.combatants);
  const [currentTurn, setCurrentTurn] = useState(saved.currentTurn);
  const [round, setRound] = useState(saved.round);
  const [addMode, setAddMode] = useState(null); // null | 'picker' | 'manual'
  const [combatStarted, setCombatStarted] = useState(saved.combatStarted);
  const [lastRolls, setLastRolls] = useState(saved.lastRolls); // id -> {roll, mod}
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    saveInitiativeState(encounterId, { combatants, currentTurn, round, combatStarted, lastRolls });
  }, [encounterId, combatants, currentTurn, round, combatStarted, lastRolls]);

  const { data: campaignEntities = [] } = useQuery({
    queryKey: ['entities-initiative', campaignId],
    queryFn: () => WorldEntity.filter({ campaign_id: campaignId }),
    enabled: !!campaignId,
    staleTime: 60000,
    select: (data) => data.filter((e) => COMBATANT_TYPES.includes(e.entity_type)),
  });

  const alreadyAdded = new Set(combatants.map((c) => c.entityId).filter(Boolean));
  const sorted = [...combatants].sort((a, b) => b.initiative - a.initiative);

  const addFromEntity = (entity) => {
    const { mod } = initiativeMod(entity, system);
    const roll = rollD20(mod);
    const maxHp = getMaxHp(entity);
    const ac = getAc(entity);
    const id = crypto.randomUUID();
    setCombatants((prev) => [...prev, {
      id, entityId: entity.id,
      name: entity.name,
      type: entity.entity_type,
      initiative: roll,
      mod,
      maxHp, currentHp: maxHp, ac,
      conditions: [],
    }]);
    setLastRolls((prev) => ({ ...prev, [id]: { roll: roll - mod, mod } }));
    setAddMode(null);
  };

  const addManual = (c) => {
    setCombatants((prev) => [...prev, c]);
    setAddMode(null);
  };

  const removeCombatant = (id) => {
    setCombatants((prev) => prev.filter((c) => c.id !== id));
    setCurrentTurn((t) => Math.max(0, t > 0 ? t - 1 : 0));
  };

  const updateCombatant = useCallback((id, patch) => {
    setCombatants((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const rerollInitiative = (combatant) => {
    // The modifier on the row (editable in Pathfinder 2e, where PCs may not store Perception).
    const entity = campaignEntities.find((e) => e.id === combatant.entityId);
    const mod = Number.isFinite(combatant.mod) ? combatant.mod : (entity ? initiativeMod(entity, system).mod : 0);
    const roll = rollD20(mod);
    updateCombatant(combatant.id, { initiative: roll });
    setLastRolls((prev) => ({ ...prev, [combatant.id]: { roll: roll - mod, mod } }));
  };

  const startCombat = () => { setCombatStarted(true); setCurrentTurn(0); setRound(1); };

  const nextTurn = () => {
    setCurrentTurn((t) => {
      const next = t + 1;
      if (next >= sorted.length) { setRound((r) => r + 1); return 0; }
      return next;
    });
  };

  const resetCombat = () => {
    setCombatStarted(false); setCurrentTurn(0); setRound(1);
    setCombatants((prev) => prev.map((c) => ({ ...c, currentHp: c.maxHp, conditions: [] })));
  };

  const clearAll = () => {
    setCombatants([]); setCombatStarted(false); setCurrentTurn(0); setRound(1); setLastRolls({});
    setConfirmClear(false);
    clearInitiativeState(encounterId);
  };

  const activeCombatant = combatStarted ? sorted[currentTurn] : null;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {combatStarted && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 uppercase tracking-widest font-semibold">Round</span>
              <span className="text-lg font-bold text-amber-400 tabular-nums">{round}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {!combatStarted && combatants.length > 0 && (
            <Button size="sm" onClick={startCombat} className="h-7 text-xs bg-red-600 hover:bg-red-500 text-white">
              <Swords className="w-3.5 h-3.5 mr-1" /> Start Combat
            </Button>
          )}
          {combatStarted && (
            <>
              <Button size="sm" onClick={nextTurn} className="h-7 text-xs bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold">
                <SkipForward className="w-3.5 h-3.5 mr-1" /> Next Turn
              </Button>
              <Button size="sm" variant="ghost" onClick={resetCombat} className="h-7 text-xs text-zinc-500 hover:text-zinc-300">
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset
              </Button>
            </>
          )}
          {combatants.length > 0 && !confirmClear && (
            <button onClick={() => setConfirmClear(true)} className="text-[10px] text-zinc-500 hover:text-red-400 transition-colors">Clear all</button>
          )}
          {confirmClear && (
            <span className="flex items-center gap-1.5 text-[10px] text-zinc-400">
              Remove everyone and the saved fight?
              <button onClick={clearAll} className="text-red-400 hover:text-red-300 font-medium">Yes</button>
              <button onClick={() => setConfirmClear(false)} className="text-zinc-400 hover:text-zinc-200">No</button>
            </span>
          )}
        </div>
      </div>

      {/* Combatant List */}
      {sorted.length === 0 ? (
        <div className="text-center py-6 text-zinc-600 text-sm border border-dashed border-zinc-800 rounded-lg">
          No combatants yet. Add entities from your campaign below.
        </div>
      ) : (
        <div className="space-y-1.5">
          {sorted.map((c, idx) => {
            const isActive = combatStarted && idx === currentTurn;
            const isDead = c.currentHp === 0;
            const rollInfo = lastRolls[c.id];
            return (
              <div key={c.id} className={`rounded-lg border p-3 transition-all ${
                isActive ? `${TYPE_COLORS[c.type]} ring-1 ring-amber-400/40 shadow-lg shadow-amber-500/5`
                  : isDead ? 'border-zinc-800 bg-zinc-900/20 opacity-50'
                  : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700'
              }`}>
                <div className="flex items-start gap-3">
                  {/* Initiative */}
                  <div className="flex flex-col items-center min-w-[36px]">
                    <span className={`text-lg font-bold tabular-nums leading-none ${isActive ? 'text-amber-400' : 'text-zinc-400'}`}>
                      {c.initiative}
                    </span>
                    {rollInfo && (
                      <span className="text-[9px] text-zinc-500 leading-none mt-0.5" title={`Rolled ${rollInfo.roll} ${rollInfo.mod < 0 ? "-" : "+"} ${Math.abs(rollInfo.mod)} ${initLabel}`}>
                        d20{signed(rollInfo.mod)}
                      </span>
                    )}
                    {!combatStarted && (
                      <div className="flex flex-col mt-0.5">
                        <button onClick={() => updateCombatant(c.id, { initiative: c.initiative + 1 })} className="text-zinc-700 hover:text-zinc-400"><ChevronUp className="w-3 h-3" /></button>
                        <button onClick={() => updateCombatant(c.id, { initiative: Math.max(0, c.initiative - 1) })} className="text-zinc-700 hover:text-zinc-400"><ChevronDown className="w-3 h-3" /></button>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />}
                      <span className={`font-semibold text-sm truncate ${isDead ? 'line-through text-zinc-600' : 'text-zinc-100'}`}>{c.name}</span>
                      <Badge variant="outline" className={`text-[10px] flex items-center gap-1 flex-shrink-0 ${TYPE_BADGE[c.type]}`}>
                        {TYPE_ICON[c.type]} {TYPE_LABEL[c.type]}
                      </Badge>
                      <span className="text-[10px] text-zinc-600 flex-shrink-0">AC {c.ac}</span>
                      {c.entityId && !combatStarted && system.initiativeStat === 'perception' && (
                        <label className="text-[10px] text-zinc-500 flex items-center gap-1 flex-shrink-0">
                          Perception
                          <Input type="number" value={Number.isFinite(c.mod) ? c.mod : 0}
                            onChange={(e) => updateCombatant(c.id, { mod: parseInt(e.target.value, 10) || 0 })}
                            className="w-12 h-5 text-[10px] px-1 bg-zinc-900 border-zinc-700 text-zinc-200" />
                        </label>
                      )}
                      {c.entityId && !combatStarted && (
                        <button onClick={() => rerollInitiative(c)} className="text-[10px] text-zinc-700 hover:text-amber-400 transition-colors flex items-center gap-0.5" title="Reroll initiative">
                          <Dice5 className="w-2.5 h-2.5" /> reroll
                        </button>
                      )}
                    </div>
                    <HpControl current={c.currentHp} max={c.maxHp} onChange={(val) => updateCombatant(c.id, { currentHp: val })} />
                    {c.conditions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {c.conditions.map((cond) => {
                          const { name, value } = parseCondition(cond);
                          return (
                            <span key={cond} className="inline-flex items-center text-[10px] bg-red-500/10 border border-red-500/20 text-red-400 rounded">
                              {value != null && (
                                <button onClick={() => updateCombatant(c.id, { conditions: stepCondition(c.conditions, system, cond, -1) })}
                                  aria-label={'Lower ' + name} className="px-1 py-0.5 hover:bg-red-500/20 rounded-l"><Minus className="w-2 h-2" /></button>
                              )}
                              <span className="px-1 py-0.5">{cond}</span>
                              {value != null && (
                                <button onClick={() => updateCombatant(c.id, { conditions: stepCondition(c.conditions, system, cond, 1) })}
                                  aria-label={'Raise ' + name} className="px-1 py-0.5 hover:bg-red-500/20"><Plus className="w-2 h-2" /></button>
                              )}
                              <button onClick={() => updateCombatant(c.id, { conditions: c.conditions.filter((x) => x !== cond) })}
                                aria-label={'Remove ' + name} title="Remove" className="px-1 py-0.5 hover:bg-red-500/20 rounded-r"><X className="w-2 h-2" /></button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    <div className="mt-1.5">
                      <ConditionPicker conditions={c.conditions} system={system} onChange={(conds) => updateCombatant(c.id, { conditions: conds })} />
                    </div>
                  </div>

                  {/* Remove */}
                  <button onClick={() => removeCombatant(c.id)} className="p-1 text-zinc-700 hover:text-red-400 transition-colors flex-shrink-0 mt-0.5">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add panel */}
      {addMode === 'picker' && (
        <EntityPicker
          campaignEntities={campaignEntities}
          alreadyAdded={alreadyAdded}
          onPick={addFromEntity}
          onManual={() => setAddMode('manual')}
          onClose={() => setAddMode(null)}
          system={system}
        />
      )}
      {addMode === 'manual' && (
        <ManualForm onAdd={addManual} onCancel={() => setAddMode(null)} />
      )}
      {addMode === null && (
        <button onClick={() => setAddMode(campaignId ? 'picker' : 'manual')}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-zinc-800 text-zinc-600 hover:border-zinc-600 hover:text-zinc-400 transition-colors text-xs">
          <Plus className="w-3.5 h-3.5" /> Add Combatant
        </button>
      )}

      {/* Active turn callout */}
      {activeCombatant && (
        <div className={`rounded-lg border p-2.5 ${TYPE_COLORS[activeCombatant.type]} text-center`}>
          <span className="text-xs text-zinc-500">Current turn: </span>
          <span className={`font-bold text-sm ${activeCombatant.type === 'player_character' ? 'text-blue-300' : activeCombatant.type === 'npc' ? 'text-amber-300' : 'text-red-300'}`}>
            {activeCombatant.name}
          </span>
          {activeCombatant.currentHp === 0 && <span className="ml-2 text-xs text-red-500">(Down!)</span>}
        </div>
      )}
    </div>
  );
}