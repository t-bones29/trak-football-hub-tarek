/**
 * TRAK-776 (Stats and Development 3/6, index TRAK-773): with player_frame on, Development's tabs are
 * Objectives, Play It Right, Reports. Play It Right shows this week's part of the code (the player's week 1 is the week
 * their account started; 18 weeks, each on one part, then round again), a bar per moment of the week with the count,
 * all six parts with "This week" on this week's, and who to talk to. The look is always on since TRAK-856.
 * TRAK-1002: Development › Play It Right moved to the new topics, so only the plan week's rules are left here.
 */
import { describe, expect, it } from 'vitest'
import { CALLS, partOfWeek, planWeek, weekCalls } from '@/lib/play-it-right-player'

describe('TRAK-776: the plan week', () => {
  const monday = new Date('2026-11-30T09:00:00Z')
  it('week 1 in the week the account started, then one a week, round again after 18', () => {
    expect(planWeek(monday, new Date('2026-12-06T20:00:00Z'))).toBe(1)
    expect(planWeek(monday, new Date('2026-12-07T08:00:00Z'))).toBe(2)
    expect(planWeek(monday, new Date('2026-12-14T08:00:00Z'))).toBe(3)
    expect(planWeek(monday, new Date('2027-04-05T08:00:00Z'))).toBe(1)
    expect(planWeek(null, new Date('2026-12-14T08:00:00Z'))).toBe(1)
  })
  it('each week is on one part: Commitment, Behaviour and attitude, Sportsmanship…, then Commitment again', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(w => partOfWeek(w).name)).toEqual(['Commitment', 'Behaviour and attitude', 'Sportsmanship',
      'Training conduct', 'Match day', 'Off the field', 'Commitment'])
    expect(weekCalls(3).every(m => m.sec === 'sport' && m.type === 'mcq')).toBe(true)
    expect(CALLS.some(m => m.type === 'rank')).toBe(false)
  })
})
