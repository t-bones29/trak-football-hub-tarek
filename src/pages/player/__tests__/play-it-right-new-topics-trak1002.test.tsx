/**
 * TRAK-1002 (Play It Right, new look 7/15, index TRAK-1011): Development › Play It Right is the new topics. This week's
 * four with the next one's Play, a goalkeeper's fifth, All topics by area and station for the player's age, the safety
 * topics always there, and an old moment's address opening the page. Footballers.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { format, subYears } from 'date-fns'
import { renderApp } from '../../../../tests/support/render-app'
import { signInAs } from '../../../../tests/support/session'
import { server } from '../../../../tests/msw/server'
import { table, rpc, rpcRows, SUPABASE_URL } from '../../../../tests/msw/supabase'
import { CALLS } from '@/lib/play-it-right-player'
import { loadCurriculum, topicById, type Curriculum } from '@/lib/library/curriculum'

let c: Curriculum
beforeAll(async () => { c = await loadCurriculum() })
const name = (id: string) => topicById(c, id)!.name
/** Every round of a topic but the practice. */
const rounds = (id: string) => topicById(c, id)!.rounds.filter(r => r.type !== 'do').map(r => r.id)

let n = 0
function backend({ age, position = 'Midfielder', played = [] }: { age: number; position?: string; played?: string[] }) {
  const me = { id: `player-1002-${++n}` }
  signInAs(me)
  server.use(
    table('profiles', [{ id: 'p', user_id: me.id, role: 'player', full_name: 'Rodri Hernández' }]),
    table('player_details', [{ current_club: null, age_group: 'U16', date_of_birth: format(subYears(new Date(), age), 'yyyy-MM-dd') }]),
    table('squad_players', [{ id: 'sq-1002', coach_user_id: 'coach-1002', age_group: 'U16', status: 'active', position }]),
    table('matches', []), table('coach_assessments', []), table('game_for_family', []), table('game_review_for_family', []),
    table('game_for_player', []), table('event_absences', []), table('report_for_player', []),
    rpcRows('child_events', []), rpcRows('child_training_attendance', [{ attended: 0, total: 0 }]), rpcRows('child_training_plan', []),
    rpc('family_training_history', () => []), rpc('get_player_invites_for_current_user', () => []),
    rpc('my_consent_status', () => ({ required: false, invited_parent: null })),
    rpc('family_feature_on', ({ p_feature }) => ['family_look', 'player_frame'].includes(p_feature as string)),
    rpcRows('family_academy', [{ name: 'Crescent Park', logo_url: null }]),
    rpc('my_tasks', () => []), rpc('season_plan_for_player', () => []), rpc('my_locked_reports', () => []),
    table('play_it_right_played', played.map(moment_id => ({ moment_id, played_at: new Date().toISOString() }))),
    http.post(`${SUPABASE_URL}/rest/v1/play_it_right_played`, () => new HttpResponse(null, { status: 201 })),
  )
}

const thisWeek = () => screen.findByRole('region', { name: 'This week' }, { timeout: 8000 })
const rowNames = (region: HTMLElement) => within(region).getAllByRole('link').map(link => link.querySelector('.font-medium')?.textContent)

afterEach(() => { cleanup(); localStorage.clear() })

describe('TRAK-1002: players move to the new topics', () => {
  it("this week's four on the bar, the finished one ticked, Play on the next", async () => {
    const user = userEvent.setup()
    // A new account is in week 1. Of its topics, the first has every round but its practice played.
    const [first, second, ...rest] = c.plan[0].topics
    backend({ age: 16, played: [...rounds(first), ...CALLS.slice(0, 5).map(m => m.id)] })
    renderApp('/player/development/play-it-right')
    const week = await thisWeek()
    expect(rowNames(week)).toEqual([first, second, ...rest].map(name))
    expect(within(week).getByRole('progressbar', { name: 'Topics this week' })).toHaveAttribute('aria-valuetext', '1 of 4')
    expect(within(week).getByText('Technical, done')).toBeInTheDocument()
    // The old moments played before don't count, and none shows.
    expect(screen.queryByRole('button', { name: 'Play a moment' })).toBeNull()
    expect(within(week).getAllByRole('button')).toHaveLength(1)

    await user.click(within(week).getByRole('button', { name: `Play ${name(second)}` }))
    expect(await screen.findByRole('heading', { level: 2, name: name(second) })).toBeInTheDocument()
  })

  it('a goalkeeper has Goalkeeping first, as a fifth, and its station under Technical', async () => {
    const user = userEvent.setup()
    backend({ age: 16, position: 'Goalkeeper' })
    renderApp('/player/development/play-it-right')
    const week = await thisWeek()
    expect(rowNames(week)).toEqual([c.plan[0].keepers!, ...c.plan[0].topics].map(name))
    await user.click(screen.getByRole('button', { name: 'Technical' }))
    expect(screen.getByRole('region', { name: 'Goalkeeper' })).toHaveTextContent(name('tec13'))
  })

  it("All topics shows an area's stations, only with topics for the player's age; the safety topics are always there", async () => {
    const user = userEvent.setup()
    backend({ age: 9 })
    renderApp('/player/development/play-it-right')
    await thisWeek()
    await user.click(screen.getByRole('button', { name: 'Technical' }))
    // Passing has tec04 (from 8) and tec07 (from 10); Duels only topics from 12, so it doesn't show. No Goalkeeper.
    // TRAK-1018: the stations are on a pitch, and a station shows its topics once chosen.
    await user.click(screen.getByRole('button', { name: /^Passing,/ }))
    expect(screen.getByRole('region', { name: 'Passing' })).toHaveTextContent(name('tec04'))
    expect(screen.getByRole('region', { name: 'Passing' })).not.toHaveTextContent(name('tec07'))
    expect(screen.queryByRole('button', { name: /^Duels/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Goalkeeper/ })).toBeNull()
    expect(within(screen.getByRole('region', { name: 'Passing' })).getByText(topicById(c, 'tec04')!.idea)).toBeInTheDocument()

    const help = screen.getByRole('region', { name: 'When you need it' })
    expect(rowNames(help)).toEqual(['phy14', 'phy15', 'att17'].map(name))
  })

  it("an old moment's address opens the page", async () => {
    backend({ age: 16 })
    renderApp(`/player/development/play-it-right/${CALLS[0].id}`)
    expect(await thisWeek()).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: CALLS[0].title })).toBeNull()
  })
})
