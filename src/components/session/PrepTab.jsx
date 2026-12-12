import React from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MapPin, Users, Swords, Flame, Gem, X, CalendarDays, Zap, GitBranch, Eye } from 'lucide-react';
import EntityPickerModal from './EntityPickerModal';
import D20Ideas from '@/components/d20/D20Ideas';
import { parseLines } from '@/lib/sessionPrep';

function LinkedEntityBadge({ entity, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-zinc-300">
      {entity.name}
      <button onClick={() => onRemove(entity)} className="text-zinc-600 hover:text-zinc-300 ml-0.5">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

function LinkedEntitiesSection({ title, icon: Icon, color, entityType, linkedIds, setLinkedIds, entities, campaignId }) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const linkedEntities = entities.filter(e => linkedIds.includes(e.id));

  const handleLink = (entity) => {
    if (!linkedIds.includes(entity.id)) setLinkedIds(prev => [...prev, entity.id]);
  };
  const handleUnlink = (entity) => {
    setLinkedIds(prev => prev.filter(id => id !== entity.id));
  };

  const colorClasses = {
    cyan: 'text-cyan-400',
    rose: 'text-rose-400',
    amber: 'text-amber-400',
    purple: 'text-purple-400',
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest ${colorClasses[color] || 'text-zinc-400'}`}>
          <Icon className="w-3.5 h-3.5" />{title}
        </label>
        <Button
          onClick={() => setModalOpen(true)}
          size="sm"
          variant="outline"
          className="border-zinc-700 text-zinc-400 hover:text-zinc-200 h-7 text-xs"
        >
          + Add
        </Button>
      </div>
      {linkedEntities.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {linkedEntities.map(e => (
            <LinkedEntityBadge key={e.id} entity={e} onRemove={handleUnlink} />
          ))}
        </div>
      ) : (
        <p className="text-xs text-zinc-600 italic">None linked yet.</p>
      )}
      <EntityPickerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        campaignId={campaignId}
        entityType={entityType}
        entities={entities}
        linkedIds={linkedIds}
        onLink={handleLink}
        onUnlink={handleUnlink}
      />
    </div>
  );
}

// One item per line, saved as a list. Keeps its own text while typing so blank lines and
// trailing newlines survive, and re-syncs when the list changes from outside (import, load).
function LinesField({ value, onChange, rows, placeholder, label }) {
  const list = Array.isArray(value) ? value : [];
  const [text, setText] = React.useState(list.join('\n'));
  React.useEffect(() => {
    if (parseLines(text).join('\n') !== list.join('\n')) setText(list.join('\n'));
  }, [list.join('\n')]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Textarea
      aria-label={label}
      value={text}
      rows={rows}
      placeholder={placeholder}
      onChange={(e) => { setText(e.target.value); onChange(parseLines(e.target.value)); }}
      className="dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-200 dark:placeholder:text-zinc-600 resize-none text-sm"
    />
  );
}

export default function PrepTab({ entities, formData, setFormData, campaignId }) {
  const setField = (key) => (val) => setFormData(prev => ({ ...prev, [key]: val }));
  const setIds = (key) => (updater) => setFormData(prev => ({
    ...prev,
    [key]: typeof updater === 'function' ? updater(prev[key] || []) : updater,
  }));

  const fieldProps = (key, rows = 4, placeholder = '') => ({
    value: formData[key] || '',
    onChange: (e) => setField(key)(e.target.value),
    rows,
    placeholder,
    className: 'dark:bg-zinc-900/60 dark:border-zinc-800 dark:text-zinc-200 dark:placeholder:text-zinc-600 resize-none text-sm',
  });

  return (
    <div className="space-y-6 max-w-3xl">

      {/* Play Date */}
      <section className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-zinc-500 whitespace-nowrap">
          <CalendarDays className="w-3.5 h-3.5" /> Play Date
        </label>
        <input
          type="date"
          value={formData.date || ''}
          onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
          className="bg-transparent border-b border-zinc-700 text-sm text-zinc-200 focus:outline-none focus:border-amber-500/60 pb-0.5 dark:[color-scheme:dark]"
        />
      </section>

      {/* Recap */}
      <section className="space-y-2">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-zinc-500">
          Recap
          <span title="Players see this recap on the Player View as Previously… and in The story so far." className="inline-flex items-center gap-1 text-[10px] font-semibold normal-case tracking-normal text-amber-700 dark:text-amber-400">
            <Eye className="w-3 h-3" aria-hidden="true" /> Players see this
          </span>
        </h3>
        <p className="text-xs text-zinc-600">Pre-filled from last session's Key Events: remove any GM secrets before sharing. Open the previous session's debrief. Identify the last major action, the most important discovery, and the cliffhanger where the session ended.</p>
        <Textarea
          {...fieldProps('previous_session_recap', 4, 'Last session: the party discovered the map was a forgery, Harrow escaped through the sewer gate, and the players are now framed for the theft...')}
        />
      </section>

      {/* Goals */}
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Goals</h3>
        <p className="text-xs text-zinc-600">What the characters want and what you want from the session. One per line; you can tick them off while you run.</p>
        <LinesField
          label="Goals, one per line"
          value={formData.session_goals}
          onChange={setField('session_goals')}
          rows={3}
          placeholder={'e.g.\nThe party gets the signet ring back from Harrow\nA scene where Mira confronts her old captain'}
        />
      </section>

      {/* Strong Start */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-500/80">Strong Start</h3>
          <D20Ideas
            campaignId={campaignId}
            mode="strong_start"
            context={formData.previous_session_recap ? `Last session recap: ${formData.previous_session_recap}` : ''}
            onPick={(text) => setFormData(prev => ({ ...prev, strong_start: prev.strong_start?.trim() ? `${prev.strong_start.trim()}

${text}` : text }))}
          />
        </div>
        <p className="text-xs text-zinc-600">How the session opens. Draft a sensory-rich opening scene with a specific inciting incident to snap the players into character without delay.</p>
        <Textarea
          {...fieldProps('strong_start', 5, 'Read-aloud opening scene. Something is already in motion when the players arrive — a knock at the door, a sudden change in weather, an NPC who needs them right now...')}
        />
      </section>

      {/* Scenes */}
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-500/80">Scenes</h3>
        <p className="text-xs text-zinc-600">A few scenes that might happen. Expect one or two an hour, and be ready to throw them away. One per line.</p>
        <LinesField
          label="Scenes, one per line"
          value={formData.potential_scenes}
          onChange={setField('potential_scenes')}
          rows={4}
          placeholder={'e.g.\nAmbush in the Ashmarket as the bounty hunters close in\nA tense dinner with Lady Voss\nChase across the rooftops'}
        />
      </section>

      {/* Events */}
      <section className="space-y-3">
        <LinkedEntitiesSection
          title="Events"
          icon={Zap}
          color="purple"
          entityType="event"
          linkedIds={formData.planned_events || []}
          setLinkedIds={setIds('planned_events')}
          entities={entities}
          campaignId={campaignId}
        />
        <p className="text-xs text-zinc-600">World-level occurrences and timed triggers that happen during this session regardless of player action.</p>
        <Textarea
          {...fieldProps('event_notes', 4, 'e.g.\n- Dawn: the city gates close for the harvest festival — no one enters or leaves\n- Midnight: Lord Caine\'s bounty hunters arrive at the inn')}
        />
      </section>

      {/* Locations */}
      <section className="space-y-3">
        <LinkedEntitiesSection
          title="Locations"
          icon={MapPin}
          color="amber"
          entityType="location"
          linkedIds={formData.planned_locations || []}
          setLinkedIds={setIds('planned_locations')}
          entities={entities}
          campaignId={campaignId}
        />
        <p className="text-xs text-zinc-600">Select primary and secondary settings. Note one distinct sensory detail for each to make scene transitions feel visceral.</p>
        <Textarea
          {...fieldProps('location_notes', 3, 'e.g.\n- The Ashmarket: reeks of burning tallow, crows picking at carcasses overhead\n- Undercroft of St. Veth: knee-deep black water, distant dripping echoes')}
        />
      </section>

      {/* NPCs */}
      <section className="space-y-3">
        <LinkedEntitiesSection
          title="NPCs"
          icon={Users}
          color="cyan"
          entityType="npc"
          linkedIds={formData.npc_ids || []}
          setLinkedIds={setIds('npc_ids')}
          entities={entities}
          campaignId={campaignId}
        />
        <p className="text-xs text-zinc-600">Choose the characters appearing tonight. Define each one's immediate goal and a quick roleplay quirk to keep their performance consistent.</p>
        <Textarea
          {...fieldProps('npc_notes', 4, 'e.g.\n- Lady Voss | GOAL: hide the forged deed | QUIRK: never makes eye contact\n- Ser Aldric | GOAL: get the players out of town | QUIRK: cracks knuckles before lying')}
        />
      </section>

      {/* Encounters */}
      <section className="space-y-3">
        <LinkedEntitiesSection
          title="Encounters"
          icon={Flame}
          color="rose"
          entityType="encounter"
          linkedIds={formData.planned_encounters || []}
          setLinkedIds={setIds('planned_encounters')}
          entities={entities}
          campaignId={campaignId}
        />
        <LinkedEntitiesSection
          title="Creatures"
          icon={Swords}
          color="rose"
          entityType="creature"
          linkedIds={formData.creature_ids || []}
          setLinkedIds={setIds('creature_ids')}
          entities={entities}
          campaignId={campaignId}
        />
        <p className="text-xs text-zinc-600">Determine the specific challenges — combat, social negotiations, or environmental hazards. Link entities so stat blocks and DC checks are ready to go.</p>
        <Textarea
          {...fieldProps('monster_notes', 4, 'e.g.\n- 4x Guild Thugs + 1 Enforcer (ambush in the alley, DC 14 Perception to notice)\n- Social: Magistrate Holt wants a bribe or evidence — Persuasion DC 16 or Deception DC 12')}
        />
      </section>

      {/* Threads */}
      <section className="space-y-3">
        <LinkedEntitiesSection
          title="Threads"
          icon={GitBranch}
          color="purple"
          entityType="thread"
          linkedIds={formData.thread_ids || []}
          setLinkedIds={setIds('thread_ids')}
          entities={entities}
          campaignId={campaignId}
        />
        <p className="text-xs text-zinc-600">Note which ongoing plot hooks and mysteries are active tonight. Track current progress and how much closer players get to resolution.</p>
        <Textarea
          {...fieldProps('thread_notes', 4, 'e.g.\n- The Missing Shipment: players are one step from the warehouse — tonight they can find the manifest\n- Harrow\'s Identity: do NOT reveal yet; plant the signet ring as a clue for next session')}
        />
      </section>

      {/* Secrets & Clues */}
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-500/80">
          Secrets & Clues{(formData.secrets_and_clues || []).length > 0 && ` (${formData.secrets_and_clues.length})`}
        </h3>
        <p className="text-xs text-zinc-600">Things the players can discover, written as short sentences and kept separate from where they're found. About ten is plenty. One per line; you can mark them revealed while you run.</p>
        <LinesField
          label="Secrets and clues, one per line"
          value={formData.secrets_and_clues}
          onChange={setField('secrets_and_clues')}
          rows={8}
          placeholder={'e.g.\nThe governor pays the guild to lose shipments\nHarrow carries a signet ring that opens the vault\nThe sewer gate was unlocked from the inside'}
        />
      </section>

      {/* Rewards */}
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-amber-500/80 flex items-center gap-1.5">
          <Gem className="w-3.5 h-3.5" /> Rewards
        </h3>
        <p className="text-xs text-zinc-600">List physical loot and narrative boons available this session — items found in locations, plus contacts, faction rep, or secrets players can earn.</p>
        <Textarea
          {...fieldProps('treasure_notes', 4, 'e.g.\n- PHYSICAL: 80gp in coin, Potion of Healing, the Warden\'s personal sword (+1, silvered)\n- NARRATIVE: introduction to the Merchant\'s Guild fence; knowledge of the governor\'s blackmail secret')}
        />
      </section>

    </div>
  );
}
