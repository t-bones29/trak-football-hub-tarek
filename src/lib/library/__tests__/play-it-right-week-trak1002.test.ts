import { beforeAll, describe, expect, it } from 'vitest'
import en from '@/locales/en/playItRight.json'
import el from '@/locales/el/playItRight.json'
import { CALLS } from '@/lib/play-it-right-player'
import { finished, loadCurriculum, maySee, topicById, weekFor, type Curriculum, type Topic } from '../curriculum'
import { STATIONS, stationsFor } from '../stations'

/* TRAK-1002 (Play It Right, new look 7/15): which topics make a player's week, when one counts, and the stations. */

let c: Curriculum
beforeAll(async () => { c = await loadCurriculum() })

const topic = (id: string) => topicById(c, id)!
/** Every round of these topics but the practice. */
const playedAll = (...topics: Topic[]) => new Set(topics.flatMap(t => t.rounds.filter(r => r.type !== 'do').map(r => r.id)))
const NONE: ReadonlySet<string> = new Set()
const outfield = (age: number | null) => ({ age, position: 'Midfielder' })
const keeper = (age: number | null) => ({ age, position: 'Goalkeeper' })

describe('a topic counts', () => {
  it('when every round but the practice is played', () => {
    const t = topic('tec05')
    const rounds = t.rounds.filter(r => r.type !== 'do')
    expect(finished(t, playedAll(t))).toBe(true)
    expect(finished(t, new Set(rounds.slice(1).map(r => r.id)))).toBe(false)
    expect(finished(t, new Set(t.rounds.filter(r => r.type === 'do').map(r => r.id)))).toBe(false)
  })

  it('never for a safety topic, and never from the old moments', () => {
    for (const id of ['phy14', 'phy15', 'att17']) expect(finished(topic(id), playedAll(topic(id)))).toBe(false)
    const old = new Set(CALLS.map(m => m.id))
    expect(c.topics.filter(t => finished(t, old))).toEqual([])
  })
})

describe("a player's week", () => {
  it('is never fewer than four, all for them, one of each area, and never a safety topic', () => {
    const everything = playedAll(...c.topics)
    for (let week = 1; week <= 18; week++) for (const age of [null, 6, 8, 10, 12, 13, 15, 17]) for (const who of [outfield(age), keeper(age)])
      for (const before of [NONE, everything]) {
        const topics = weekFor(c, week, who, before)
        const four = topics.filter(t => !t.keepersOnly)
        expect(four.map(t => t.area), `week ${week}, age ${age}`).toEqual(['tec', 'tac', 'phy', 'att'])
        expect(topics.every(t => maySee(t, who) && !t.alwaysOpen)).toBe(true)
        expect(new Set(topics.map(t => t.id)).size).toBe(topics.length)
      }
  })

  it('is the plan when they are old enough for all of it', () => {
    expect(weekFor(c, 4, outfield(16), NONE).map(t => t.id)).toEqual(c.plan[3].topics)
  })

  it("gives a goalkeeper Goalkeeping first, as a fifth topic, in the weeks that have it", () => {
    for (const plan of c.plan) {
      const mine = weekFor(c, plan.week, keeper(16), NONE).map(t => t.id)
      expect(mine).toEqual(plan.keepers ? [plan.keepers, ...plan.topics] : plan.topics)
      expect(weekFor(c, plan.week, outfield(16), NONE).map(t => t.id)).toEqual(plan.topics)
    }
    expect(c.plan.filter(w => w.keepers).map(w => w.week)).toEqual([1, 3, 5])
  })

  it("swaps a topic above their age for the next of its area they may see and hadn't finished", () => {
    // Week 4 has tac12 and phy05, both from 10. After tac12 come tac13 to tac16 (from 10 or 12), then tac01 (from 8);
    // after phy05, phy06 (from 10), then phy07 (from 8).
    expect(weekFor(c, 4, outfield(9), NONE).map(t => t.id)).toEqual(['tec08', 'tac01', 'phy07', 'att05'])
    // Finished before the week began: the next one instead.
    expect(weekFor(c, 4, outfield(9), playedAll(topic('tac01'), topic('tac02'))).map(t => t.id)).toEqual(['tec08', 'tac03', 'phy07', 'att05'])
    // All of the area finished: the first again, so the week still has four.
    const tac = c.topics.filter(t => t.area === 'tac')
    expect(weekFor(c, 4, outfield(9), playedAll(...tac)).map(t => t.id)).toEqual(['tec08', 'tac01', 'phy07', 'att05'])
  })
})

describe('stations', () => {
  it('hold every topic once, each under a station of its own area, six to an area', () => {
    const ids = STATIONS.flatMap(s => s.topics)
    expect([...ids].sort()).toEqual(c.topics.map(t => t.id).sort())
    for (const s of STATIONS) for (const id of s.topics) expect(topic(id).area).toBe(s.area)
    for (const area of c.areas) expect(STATIONS.filter(s => s.area === area.id)).toHaveLength(6)
  })

  it('have a name in English and Greek', () => {
    for (const s of STATIONS) {
      expect(en.stations[s.id], s.id).toBeTruthy()
      expect(el.stations[s.id], s.id).toBeTruthy()
    }
  })

  it("show only what the player may see, and a station with nothing for them doesn't show", () => {
    const tec = stationsFor(c, 'tec', outfield(9))
    expect(tec.map(s => s.station.id)).not.toContain('goalkeeper')
    expect(stationsFor(c, 'tec', keeper(9)).map(s => s.station.id)).toContain('goalkeeper')
    for (const { topics } of tec) {
      expect(topics.length).toBeGreaterThan(0)
      for (const t of topics) expect(maySee(t, outfield(9))).toBe(true)
    }
    // Every topic a 9-year-old outfielder may see sits under one of the stations shown.
    const shown = (['tec', 'tac', 'phy', 'att'] as const).flatMap(a => stationsFor(c, a, outfield(9)).flatMap(s => s.topics.map(t => t.id)))
    expect(shown.sort()).toEqual(c.topics.filter(t => maySee(t, outfield(9))).map(t => t.id).sort())
  })
})
