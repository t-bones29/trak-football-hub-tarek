/**
 * TRAK-777 (Stats and Development 4/6, index TRAK-773): Play a moment opens this week's next moment; a part's row its
 * next one. A moment: the strip, the question, the calls in the fixed shuffle. A pick shows Your call and The best call
 * with their feedback, What the coach saw, Why it matters and the Tip; Next moment through the run, Done at its end, and
 * the week's count goes up. Picking the best call says so once. Test people are footballers.
 * TRAK-1002: Development › Play It Right moved to the new topics, so only the run's rules are left here.
 */
import { describe, expect, it } from 'vitest'
import { nextAfter, partCalls, partOfWeek, runOf, toPlay, weekCalls } from '@/lib/play-it-right-player'
import { PARTS } from '@/lib/library/play-it-right'

describe('TRAK-777: the run', () => {
  const week = weekCalls(1)
  it('Play takes the first not played yet; Next the next not played after it; none left: Done', () => {
    expect(toPlay(week, new Set())).toBe(week[0])
    expect(toPlay(week, new Set([week[0].id, week[1].id]))).toBe(week[2])
    expect(toPlay(week, new Set(week.map(m => m.id)))).toBe(week[0])
    expect(nextAfter(week, week[0], new Set([week[0].id, week[1].id]))).toBe(week[2])
    expect(nextAfter(week, week[week.length - 1], new Set())).toBeNull()
  })
  it('a moment of this week runs through the week; any other through its part', () => {
    expect(runOf(week[0], 1)).toEqual(week)
    const sport = partCalls(PARTS.find(p => p.id === 'sport')!)
    expect(runOf(sport[0], 1)).toEqual(sport)
    expect(partOfWeek(1).id).toBe('commit')
  })
})
