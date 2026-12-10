import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'

const auth = { user: { id: 'u1' }, isPlus: false }
const openUpgrade = vi.fn()
vi.mock('@/lib/AuthContext', () => ({ useAuth: () => auth }))
vi.mock('@/components/billing/UpgradeProvider', () => ({ useUpgrade: () => ({ openUpgrade }) }))
vi.mock('@/lib/analytics', () => ({ track: vi.fn() }))

import FirstSessionNudge, { nudgeKey } from './FirstSessionNudge'

beforeEach(() => { cleanup(); localStorage.clear(); openUpgrade.mockClear(); auth.isPlus = false })

describe('FirstSessionNudge', () => {
  it('shows once to a Free GM and opens the upgrade with source first-session', () => {
    render(<FirstSessionNudge />)
    fireEvent.click(screen.getByRole('button', { name: /see gm\/os\+/i }))
    expect(openUpgrade).toHaveBeenCalledWith('first-session')
    expect(localStorage.getItem(nudgeKey('u1'))).toBe('1')
    expect(screen.queryByRole('region', { name: 'GM/OS+' })).toBeNull()
  })
  it('stays gone after it is dismissed', () => {
    const { unmount } = render(<FirstSessionNudge />)
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }))
    unmount()
    render(<FirstSessionNudge />)
    expect(screen.queryByRole('region', { name: 'GM/OS+' })).toBeNull()
  })
  it('never shows to a Plus account', () => {
    auth.isPlus = true
    render(<FirstSessionNudge />)
    expect(screen.queryByRole('region', { name: 'GM/OS+' })).toBeNull()
  })
})
