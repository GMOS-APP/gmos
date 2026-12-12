import { describe, it, expect } from 'vitest'
import { readingMinutes, readingLabel, categoryAccent, citesLazyGM, articleAuthorLd, updatedAt, modifiedAt, isScheduled, toLocalInput, fromLocalInput } from './blog'

describe('blog helpers', () => {
  it('estimates read time at ~200 wpm with a 1 minute floor', () => {
    expect(readingMinutes('')).toBe(1)
    expect(readingMinutes('word '.repeat(1000))).toBe(5)
  })
  it('returns an empty label for empty bodies', () => {
    expect(readingLabel('   ')).toBe('')
    expect(readingLabel('hello world')).toBe('1 min read')
  })
  it('gives unknown categories a stable accent', () => {
    expect(categoryAccent('Some New Series')).toEqual(categoryAccent('Some New Series'))
    expect(categoryAccent(undefined).text).toBeTruthy()
  })
})

describe('citesLazyGM', () => {
  it('flags posts that draw on the Lazy GM method or name Sly Flourish', () => {
    for (const body of [
      'A guided prep flow based on the Lazy GM method.',
      "Sly Flourish's Return of the Lazy Dungeon Master boils prep down to eight steps",
      'a Lazy-GM skeleton, a few node-style locations',
      'by Michael E. Shea',
    ]) expect(citesLazyGM({ body })).toBe(true)
    expect(citesLazyGM({ title: 'Prep the Lazy DM way' })).toBe(true)
  })
  it('flags the method\'s own terms', () => {
    expect(citesLazyGM({ title: 'The First Three Sessions, Part 1: The Strong Start' })).toBe(true)
    expect(citesLazyGM({ body: 'Write down a few secrets and clues.' })).toBe(true)
  })
  it('leaves other posts alone', () => {
    expect(citesLazyGM({ body: 'Images load lazy. A lazy afternoon of gaming.' })).toBe(false)
    expect(citesLazyGM(null)).toBe(false)
  })
})

describe('post dates and authors', () => {
  const pub = '2026-12-01T14:00:00.000Z'
  it('marks a brand byline as an Organization and a person as a Person', () => {
    expect(articleAuthorLd('Trisden')['@type']).toBe('Organization')
    expect(articleAuthorLd('GM/OS')['@type']).toBe('Organization')
    expect(articleAuthorLd(undefined).name).toBe('Trisden')
    expect(articleAuthorLd('Alex')).toEqual({ '@type': 'Person', name: 'Alex' })
  })
  it('counts an update only when it comes more than a day after publishing', () => {
    expect(updatedAt({ published_at: pub, updated_at: '2026-12-01T20:00:00Z' })).toBeNull()
    expect(updatedAt({ published_at: pub, updated_at: '2026-12-05T10:00:00Z' })).toBe('2026-12-05T10:00:00Z')
    expect(modifiedAt({ published_at: pub, updated_at: '2026-12-01T20:00:00Z' })).toBe(pub)
  })
  it('knows a published post with a future date is scheduled', () => {
    const now = Date.parse('2026-12-10T00:00:00Z')
    expect(isScheduled({ published: true, published_at: pub }, now)).toBe(false)
    expect(isScheduled({ published: true, published_at: '2026-12-22T14:00:00Z' }, now)).toBe(true)
    expect(isScheduled({ published: false, published_at: '2026-12-22T14:00:00Z' }, now)).toBe(false)
  })
  it('round-trips the datetime-local value', () => {
    const v = toLocalInput(pub)
    expect(v).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    expect(fromLocalInput(v)).toBe(pub)
    expect(toLocalInput(null)).toBe('')
    expect(fromLocalInput('')).toBeNull()
  })
})
