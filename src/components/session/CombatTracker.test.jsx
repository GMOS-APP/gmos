import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import CombatTracker from './CombatTracker';
import { CampaignProvider } from '@/lib/CampaignContext';

const saved = (conditions = []) => JSON.stringify({
  round: 1, currentIndex: 0,
  combatants: [{ id: 'a', name: 'Ogre', entityId: null, entityType: null, initiative: 12, hp: null, isPC: false, conditions }],
});

function renderTracker(system) {
  return render(
    <CampaignProvider campaign={{ id: 'c1', system }}>
      <CombatTracker entities={[]} campaignId="c1" />
    </CampaignProvider>,
  );
}

describe('CombatTracker conditions', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });

  it('offers Pathfinder 2e conditions and counts valued ones', () => {
    localStorage.setItem('gmos_combat_c1', saved());
    renderTracker('pf2e');
    fireEvent.click(screen.getByText('+cond'));
    expect(screen.queryByText('Charmed')).toBeNull();
    fireEvent.click(screen.getByText('Frightened'));
    expect(screen.getByText('Frightened 1')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Raise Frightened'));
    expect(screen.getByText('Frightened 2')).toBeTruthy();
  });

  it('keeps the 5e list for 5e campaigns', () => {
    localStorage.setItem('gmos_combat_c1', saved());
    renderTracker('dnd5e');
    fireEvent.click(screen.getByText('+cond'));
    expect(screen.getByText('Charmed')).toBeTruthy();
    expect(screen.queryByText('Off-Guard')).toBeNull();
  });

  it('has no preset conditions for other systems but takes custom ones', () => {
    localStorage.setItem('gmos_combat_c1', saved());
    renderTracker('coc');
    fireEvent.click(screen.getByText('+cond'));
    expect(screen.queryByText('Charmed')).toBeNull();
    fireEvent.change(screen.getByLabelText('Custom condition'), { target: { value: 'Bleeding' } });
    fireEvent.click(screen.getByText('Add'));
    expect(screen.getByText('Bleeding')).toBeTruthy();
  });
});
