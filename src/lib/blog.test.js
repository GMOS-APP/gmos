import { describe, it, expect } from 'vitest'
import { readingMinutes, readingLabel, categoryAccent, citesLazyGM } from './blog'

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
