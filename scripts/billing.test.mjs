// Unit tests for the billing rules inside the Deno edge functions. The rules
// live in `// #region <name>` blocks of functions/stripeWebhook.ts and
// functions/createCheckout.ts (deployed as single files, so they can't import a
// shared module). Each test extracts its region, transpiles it with TypeScript
// and runs it, so what's tested is exactly what's deployed.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

function loadRegion(file, name) {
  const src = readFileSync(`functions/${file}`, 'utf8') // vitest runs from the repo root
  const m = src.match(new RegExp(`// #region ${name}\\r?\\n([\\s\\S]*?)// #endregion ${name}`))
  if (!m) throw new Error(`region ${name} not found in functions/${file}`)
  const { outputText } = ts.transpileModule(m[1], {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  new Function('exports', outputText)(exports)
  return exports
}

const webhook = loadRegion('stripeWebhook.ts', 'billing-rules')
const checkout = loadRegion('createCheckout.ts', 'checkout-rules')

describe('subscriptionPlanChange', () => {
  const { subscriptionPlanChange: change } = webhook
  const monthly = { plan: 'monthly', stripe_subscription_id: 'sub_1' }

  it('grants for active, trialing and past_due (access kept while Stripe retries)', () => {
    for (const s of ['active', 'trialing', 'past_due']) {
      expect(change(s, 'sub_1', { plan: 'free', stripe_subscription_id: null })).toEqual({ action: 'grant' })
    }
  })

  it('revokes for unpaid, incomplete, incomplete_expired, canceled and paused', () => {
    for (const s of ['unpaid', 'incomplete', 'incomplete_expired', 'canceled', 'paused']) {
      expect(change(s, 'sub_1', monthly)).toEqual({ action: 'revoke' })
    }
  })

  it('never changes a Lifetime plan, up or down', () => {
    const lifetime = { plan: 'lifetime', stripe_subscription_id: 'sub_1' }
    expect(change('canceled', 'sub_1', lifetime).action).toBe('none')
    expect(change('active', 'sub_1', lifetime).action).toBe('none')
  })

  it('ignores a downgrade for a subscription the profile no longer tracks', () => {
    expect(change('canceled', 'sub_old', { plan: 'yearly', stripe_subscription_id: 'sub_new' }).action).toBe('none')
  })

  it('revokes when the profile tracks no subscription', () => {
    expect(change('canceled', 'sub_1', { plan: 'monthly', stripe_subscription_id: null })).toEqual({ action: 'revoke' })
    expect(change('canceled', 'sub_1', null)).toEqual({ action: 'revoke' })
  })

  it('leaves unknown statuses alone', () => {
    expect(change('something_new', 'sub_1', monthly).action).toBe('none')
    expect(change(undefined, 'sub_1', monthly).action).toBe('none')
  })
})

describe('lifetimeCheckoutChange', () => {
  const { lifetimeCheckoutChange: change } = webhook

  it('grants only once the payment has cleared', () => {
    expect(change({ mode: 'payment', payment_status: 'paid' })).toEqual({ action: 'grant' })
    expect(change({ mode: 'payment', payment_status: 'no_payment_required' })).toEqual({ action: 'grant' })
    expect(change({ mode: 'payment', payment_status: 'unpaid' }).action).toBe('none')
    expect(change({ mode: 'payment' }).action).toBe('none')
  })

  it('ignores subscription checkouts', () => {
    expect(change({ mode: 'subscription', payment_status: 'paid' }).action).toBe('none')
    expect(change(null).action).toBe('none')
  })
})

describe('chargeReversalChange', () => {
  const { chargeReversalChange: change } = webhook
  const base = { plan: 'lifetime', isLifetimeCharge: true }

  it('revokes Lifetime after a full refund of the Lifetime payment', () => {
    expect(change({ ...base, kind: 'refund', fullyRefunded: true })).toEqual({ action: 'revoke' })
  })

  it('keeps Lifetime after a partial refund or an admin "keep plan" refund', () => {
    expect(change({ ...base, kind: 'refund', fullyRefunded: false }).action).toBe('none')
    expect(change({ ...base, kind: 'refund', fullyRefunded: true, keepPlan: true }).action).toBe('none')
  })

  it('revokes Lifetime when the Lifetime payment is disputed', () => {
    expect(change({ ...base, kind: 'dispute' })).toEqual({ action: 'revoke' })
  })

  it('never changes the plan for subscription charges', () => {
    expect(change({ plan: 'lifetime', isLifetimeCharge: false, kind: 'refund', fullyRefunded: true }).action).toBe('none')
    expect(change({ plan: 'monthly', isLifetimeCharge: false, kind: 'refund', fullyRefunded: true }).action).toBe('none')
    expect(change({ plan: 'monthly', isLifetimeCharge: false, kind: 'dispute' }).action).toBe('none')
  })

  it('does nothing when the user is no longer on Lifetime', () => {
    expect(change({ plan: 'free', isLifetimeCharge: true, kind: 'refund', fullyRefunded: true }).action).toBe('none')
  })
})

describe('checkoutRefusal', () => {
  const { checkoutRefusal: refusal } = checkout

  it('lets Free accounts (or a missing profile) check out', () => {
    expect(refusal('free')).toBeNull()
    expect(refusal(null)).toBeNull()
    expect(refusal(undefined)).toBeNull()
  })

  it('refuses every paid plan with a message pointing at billing', () => {
    expect(refusal('monthly')).toMatch(/Monthly.*Manage subscription/)
    expect(refusal('yearly')).toMatch(/Yearly.*Manage subscription/)
    expect(refusal('lifetime')).toMatch(/Lifetime/)
    expect(refusal('plus')).toMatch(/already has GM\/OS\+/)
  })
})

describe('checkout terms text', () => {
  const { formatPrice, checkoutTermsText: text } = checkout
  const terms = 'https://gmos.app/Terms'

  it('formats Stripe minor-unit amounts', () => {
    expect(formatPrice(399, 'usd')).toBe('$3.99')
    expect(formatPrice(3799, 'usd')).toBe('$37.99')
    expect(formatPrice(500, 'jpy')).toBe('¥500')
    expect(formatPrice(null, 'usd')).toBeNull()
    expect(formatPrice(399, null)).toBeNull()
    expect(formatPrice(399, 'not-a-currency')).toBeNull()
  })

  it('states renewal terms for subscriptions', () => {
    expect(text({ mode: 'subscription', price: '$3.99', interval: 'month', guaranteeDays: 14, termsUrl: terms }))
      .toBe('Your plan renews automatically at $3.99/month until you cancel. Cancel anytime in Account settings. Terms: https://gmos.app/Terms')
    expect(text({ mode: 'subscription', price: '$37.99', interval: 'year', trialDays: 14, guaranteeDays: 14, termsUrl: terms }))
      .toBe('Nothing is charged during your 14-day free trial. After it, your plan renews automatically at $37.99/year until you cancel. Cancel anytime in Account settings. Terms: https://gmos.app/Terms')
  })

  it('still states renewal without an amount', () => {
    expect(text({ mode: 'subscription', price: null, interval: 'month', guaranteeDays: 14, termsUrl: terms }))
      .toMatch(/^Your plan renews automatically every month until you cancel\./)
    expect(text({ mode: 'subscription', price: '$9', interval: 'month', intervalCount: 3, guaranteeDays: 14, termsUrl: terms }))
      .toMatch(/renews automatically at \$9 every 3 months/)
  })

  it('states one-time terms for Lifetime', () => {
    expect(text({ mode: 'payment', price: '$49.99', guaranteeDays: 14, termsUrl: terms }))
      .toBe('One-time payment of $49.99. No subscription and nothing renews. 14-day money-back guarantee. Terms: https://gmos.app/Terms')
  })

  it('fits Stripe\'s 1200-character limit', () => {
    const long = text({ mode: 'subscription', price: '$37.99', interval: 'year', trialDays: 14, guaranteeDays: 14, termsUrl: terms })
    expect(long.length).toBeLessThan(1200)
  })
})
