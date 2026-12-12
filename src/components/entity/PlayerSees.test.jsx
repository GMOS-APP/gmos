import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/components/common/EntityMentionTextarea', () => ({
  default: ({ value, onChange, placeholder }) => (
    <textarea value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  ),
}));

import PlayerSees from './PlayerSees';
import SchemaFields from './SchemaFields';
import NPCFields from './NPCFields';

describe('Players see marker', () => {
  it('shows for a player-visible built-in field and not for others', () => {
    const { rerender } = render(<PlayerSees type="npc" fieldKey="traits" />);
    expect(screen.getByTestId('player-sees')).toBeTruthy();
    rerender(<PlayerSees type="npc" fieldKey="motives" />);
    expect(screen.queryByTestId('player-sees')).toBeNull();
  });

  it('marks only non-GM fields of a player-visible schema type', () => {
    const fields = [{ key: 'a', label: 'A', kind: 'text' }, { key: 'b', label: 'B', kind: 'text', gmOnly: true }];
    const { rerender } = render(<SchemaFields fields={fields} extraData={{}} onChange={() => {}} playerVisible />);
    expect(screen.getAllByTestId('player-sees')).toHaveLength(1);
    rerender(<SchemaFields fields={fields} extraData={{}} onChange={() => {}} />);
    expect(screen.queryByTestId('player-sees')).toBeNull();
  });

  it('NPC form marks traits with a placeholder that asks for visible traits', () => {
    render(<NPCFields extraData={{}} onChange={() => {}} />);
    expect(screen.getAllByTestId('player-sees').length).toBe(5);
    expect(screen.getByPlaceholderText(/manner, voice, habits/i)).toBeTruthy();
  });
});
