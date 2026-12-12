import { describe, it, expect } from 'vitest'
import { isCampaignLimitError, PAID_TIERS, FREE_CAMPAIGN_LIMIT, readOnlyState, renewalNote } from './plans'
import { PRICING_BLURB, COMPARISONS, GENERIC_COMPARISON, FEATURE_PAGES, HOME_D20, HOME_FAQ } from './seoPages'

describe('isCampaignLimitError', () => {
  it('detects the trigger hint', () => {
    expect(isCampaignLimitError({ hint: 'CAMPAIGN_LIMIT_REACHED' })).toBe(true)
  })
  it('detects the message forms', () => {
    expect(isCampaignLimitError({ message: 'ERROR: CAMPAIGN_LIMIT_REACHED' })).toBe(true)
    expect(isCampaignLimitError({ error: 'Free plan is limited to 1 campaign' })).toBe(true)
    expect(isCampaignLimitError('CAMPAIGN_LIMIT_REACHED')).toBe(true)
  })
  it('ignores unrelated errors and empty input', () => {
    expect(isCampaignLimitError(null)).toBe(false)
    expect(isCampaignLimitError({ message: 'network error' })).toBe(false)
  })
})

describe('pricing consistency', () => {
  it('offers monthly, yearly and lifetime tiers', () => {
    expect(PAID_TIERS.map((t) => t.id)).toEqual(['monthly', 'yearly', 'lifetime'])
    expect(FREE_CAMPAIGN_LIMIT).toBe(1)
  })
  it('marketing copy outside the price lists quotes no price while GM/OS is in beta', () => {
    const copy = JSON.stringify([PRICING_BLURB, COMPARISONS, GENERIC_COMPARISON, FEATURE_PAGES, HOME_D20, HOME_FAQ])
    expect(copy).not.toMatch(/\$\d/)
  })
})

describe('readOnlyState', () => {
  const own = (id) => ({ id, is_demo: false })
  const demo = { id: 'demo', is_demo: true }
  it('locks every own campaign when a Free account is over the limit', () => {
    const s = readOnlyState('free', [own('a'), own('b'), demo])
    expect(s.over).toBe(true)
    expect(s.count).toBe(2)
    expect(s.toDelete).toBe(1)
    expect([...s.lockedIds].sort()).toEqual(['a', 'b'])
    expect(s.lockedIds.has('demo')).toBe(false)
  })
  it('does not lock at or under the limit, or on a paid plan', () => {
    expect(readOnlyState('free', [own('a'), demo]).over).toBe(false)
    expect(readOnlyState('free', []).over).toBe(false)
    expect(readOnlyState('monthly', [own('a'), own('b'), own('c')]).lockedIds.size).toBe(0)
    expect(readOnlyState('lifetime', [own('a'), own('b')]).over).toBe(false)
  })
  it('treats a missing plan as Free', () => {
    expect(readOnlyState(undefined, [own('a'), own('b')]).over).toBe(true)
    expect(readOnlyState(null, null).over).toBe(false)
  })
})

describe('renewalNote', () => {
  it('states the trial, price and renewal for subscriptions', () => {
    expect(renewalNote('monthly', 14)).toBe('Free for 14 days, then $3.99/month until you cancel.')
    expect(renewalNote('yearly', 14)).toBe('Free for 14 days, then $37.99/year until you cancel.')
  })
  it('states the renewal without a trial', () => {
    expect(renewalNote('monthly', 0)).toBe('$3.99/month, renews until you cancel.')
  })
  it('says lifetime never renews', () => {
    expect(renewalNote('lifetime', 14)).toBe('One-time payment, no renewal. 14-day money-back guarantee.')
  })
})
