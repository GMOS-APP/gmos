import { describe, it, expect, vi, afterEach } from 'vitest'
import { beginDemoSetup, endDemoSetup, isDemoSetupActive, requestTourOnNextPage, consumeTourRequest } from './demoSetup'

afterEach(() => { endDemoSetup(); vi.useRealTimers() })

describe('demo setup flag', () => {
  it('is on between begin and end', () => {
    beginDemoSetup()
    expect(isDemoSetupActive()).toBe(true)
    endDemoSetup()
    expect(isDemoSetupActive()).toBe(false)
  })
  it('times out by itself', () => {
    vi.useFakeTimers()
    beginDemoSetup(20000)
    vi.advanceTimersByTime(19999)
    expect(isDemoSetupActive()).toBe(true)
    vi.advanceTimersByTime(2)
    expect(isDemoSetupActive()).toBe(false)
  })
})

describe('tour request', () => {
  it('is consumed once', () => {
    const store = {}
    vi.stubGlobal('sessionStorage', {
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => { store[k] = v },
      removeItem: (k) => { delete store[k] },
    })
    requestTourOnNextPage()
    expect(consumeTourRequest()).toBe(true)
    expect(consumeTourRequest()).toBe(false)
    vi.unstubAllGlobals()
  })
})
