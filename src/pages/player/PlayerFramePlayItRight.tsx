import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { startOfWeek } from 'date-fns'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { MobileShell } from '@/components/trak'
import { Button } from '@/components/arc/button/button'
import { SectionLabel } from '@/components/trak/standard/SectionLabel'
import { DevelopmentTabs } from '@/components/player/DevelopmentTabs'
import { Arriving } from '@/components/trak/Outline'
import { MomentOutline, PlayItRightHomeworkOutline, PlayItRightOutline } from '@/components/player/PlayerOutlines'
import { BallBar, PixelArt } from '@/components/player/play-it-right/PixelArt'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { partById, shownOrder, type Moment } from '@/lib/library/play-it-right'
import { finished, maySee, weekFor, type AreaId, type Curriculum, type Player, type Topic } from '@/lib/library/curriculum'
import { stationsFor, type Station } from '@/lib/library/stations'
import { StationPitch } from '@/components/player/play-it-right/StationPitch'
import { PLAY_IT_RIGHT, homeworkPath, nextAfter, planWeek, playMomentPath, runOf, topicPath, useCurriculum, useHomeworkMoments, usePlayed,
  useTopicPlayer } from '@/lib/play-it-right-player'
import { useAnswerTask, useMyTasks } from '@/lib/tasks'
import { TaskCard } from '@/components/trak/TaskCard'
import { LoadError } from '@/components/trak/LoadError'
import { useOnline } from '@/lib/online'
import { toast } from 'sonner'
import { useTranslation } from '@/lib/i18n'
import { usePlayItRightWords } from '@/lib/library/play-it-right-words'
import { CARD, CARD_EDGE, RowButton } from '@/components/trak/standard'

/* TRAK-776 (Stats and Development 3/6, index TRAK-773; mockup Dsj7R9UmG1NQJPHjk77jdN): Development › Play It Right, the
   player's own practice, any time. This week's part of the code in kit lettering with the code's line for it; a bar per
   moment of the week and "N of M moments this week"; all six parts with "This week" on this week's; the line on who to
   talk to. The moments themselves open in TRAK-777; progress is kept in TRAK-778. Private to the player: nothing here
   reaches a coach (Kostas, 5 Dec). The content is the academy's code (as the coach's Play It Right).
   TRAK-777: Play a moment opens the week's next moment, and a part's row its next. A moment: the strip of captions and
   who says or thinks what, the question, the calls in the old page's fixed shuffle; a pick shows Your call and The best
   call with their feedback, then What the coach saw, Why it matters and the Tip; Next moment through the week (or the
   part), Done at its end. Only "played" is kept, never which call (no scores).
   TRAK-787 (Play It Right in Greek 1/4, index TRAK-786): the content shows in the reader's language where it has it
   (play-it-right-words.ts), part by part; the rest stays English until its step. The page waits for the words, so it
   never shows English first. Ids, order and Next stay the content's own.
   TRAK-894 (B1, mockup 18 Dec): a coach's Play It Right homework, opened from its task: the part, the task with its
   Done (the player presses it; playing the five doesn't), and the five moments the coach's send chose. Each moment
   plays as any other, Next goes through the five in order, and the last ends on Done, back to the homework.
   TRAK-1002 (Play It Right, new look 7/15, index TRAK-1011; the mockup's play()): the page moves to the new topics.
   This week: the plan's topics for this player (weekFor: one above their age gives way, a goalkeeper's comes fifth) on
   the ball bar, ticked once every round but the practice is played; the next one has Play. All topics: an area's
   stations and their topics. When you need it: the three safety topics. An old moment's address opens the page; the
   old moments play only in homework a coach already sent (PlayItRightHomework), until step 15.
   TRAK-1018 (new look 8/15): All topics puts an area's stations on a pitch (StationPitch); a station shows its topics. */

type Words = ReturnType<typeof usePlayItRightWords>

const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

/** One line of the strip: a caption, or someone saying or thinking something. */
function StripLine({ panel }: { panel: Moment['panels'][number] }) {
  const { t } = useTranslation()
  if ('cap' in panel) return <li className="rounded-2xl bg-raised px-4 py-3 text-body leading-snug text-ink-2">{panel.cap}</li>
  const thinks = 'think' in panel
  return <li className={`${CARD_EDGE} rounded-bl-md px-4 py-2.5 text-body leading-snug text-ink ${thinks ? 'border-dashed italic' : ''}`}>
    <b className="block text-meta font-semibold not-italic text-ink-3">{thinks ? t('playItRight:thinks', { who: panel.who }) : panel.who}</b>
    {thinks ? panel.think : panel.say}
  </li>
}

/** A call: before a pick a button; after it, the best call and the player's call carry their tag and feedback. */
function Call({ moment, i, picked, onPick }: { moment: Moment; i: number; picked: number | null; onPick: (i: number) => void }) {
  const { t } = useTranslation()
  const best = i === 0
  const shown = picked !== null && (best || i === picked)
  const tag = !shown ? null : best ? t(picked === 0 ? 'playItRight:yourBestCall' : 'playItRight:bestCall') : t('playItRight:yourCall')
  const ring = picked === null ? '' : best ? '!border-success ring-1 ring-inset ring-success' : i === picked ? '!border-ink-3 ring-1 ring-inset ring-ink-3' : ''
  return <li>
    <RowButton disabled={picked !== null} onClick={() => onPick(i)} data-best={picked !== null && best ? '' : undefined}
      className={`grid min-h-12 w-full gap-1 ${CARD_EDGE} px-4 py-3 text-left text-body leading-snug text-ink enabled:hover:bg-raised ${ring}`}>
      {tag && <span className={`text-note font-semibold ${best ? 'text-success' : 'text-ink-3'}`}>{tag}</span>}
      <span>{moment.opts[i]}</span>
      {shown && <span className="text-caption text-ink-2">{moment.fb[i]}</span>}
    </RowButton>
  </li>
}

/** After a pick: what the coach saw, why it matters, the tip; then Next moment (to `next`) or Done (to `done`). */
function AfterPick({ moment, next, done }: { moment: Moment; next: string | null; done: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }) }, [])
  const label = 'm-0 text-caption font-normal text-ink-3'
  return <div ref={ref} className="grid gap-4">
    <div className={`${CARD} grid gap-5`}>
      <div className="grid gap-1"><h3 className={label}>{t('playItRight:coachSaw')}</h3><p className="m-0 text-body text-ink">{moment.coach}</p></div>
      <div className="grid gap-2">
        <h3 className={label}>{t('playItRight:whyMatters')}</h3>
        <dl className="m-0 grid gap-2.5">{([['forYou', moment.why.you], ['forClub', moment.why.club], ['forGame', moment.why.game]] as const).map(([k, v]) =>
          <div key={k} className="grid gap-0.5"><dt className="text-meta text-ink-3">{t(`playItRight:${k}`)}</dt><dd className="m-0 text-body text-ink">{v}</dd></div>)}
        </dl>
      </div>
      <div className="grid gap-1 border-t border-line pt-4"><h3 className={label}>{t('playItRight:tip')}</h3><p className="m-0 text-body text-ink">{moment.tip}</p></div>
    </div>
    <div>{next
      ? <Button onClick={() => navigate(next)}>{t('playItRight:next')}</Button>
      : <Button onClick={() => navigate(done)}>{t('playItRight:done')}</Button>}</div>
  </div>
}

/** A moment: the strip, the question and the calls; a pick marks it played and shows the rest. In `homework`, Next goes
 *  through its five in order, played before or not, and Back and Done go to the homework. */
function PlayMoment({ moment, week, played, markPlayed, words, homework }: {
  moment: Moment; week: number; played: ReadonlySet<string>; markPlayed: (id: string) => void; words: Words
  homework?: { taskId: string; run: Moment[] }
}) {
  const { t } = useTranslation()
  // What the moment says, in the reader's language; `moment` itself still leads (id, shuffle, Next).
  const shown = words.moment(moment)
  const part = partById(moment.sec)
  const [picked, setPicked] = useState<number | null>(null)
  // Next is fixed when the call is made, so marking this one played doesn't move it.
  const [next, setNext] = useState<string | null>(null)
  const back = homework ? homeworkPath(homework.taskId) : PLAY_IT_RIGHT
  const pick = (i: number) => {
    const after = homework ? homework.run[homework.run.findIndex(m => m.id === moment.id) + 1] ?? null : nextAfter(runOf(moment, week), moment, played)
    setNext(after && (homework ? homeworkPath(homework.taskId, after) : playMomentPath(after)))
    setPicked(i)
    markPlayed(moment.id)
  }
  return <article aria-labelledby="pir-moment" className="grid gap-5">
    <Link to={back} className={`inline-flex min-h-11 items-center gap-1 justify-self-start rounded-md text-body font-medium text-brand ${focus}`}>
      <ChevronLeft size={18} aria-hidden="true" />{homework ? t('common:homework') : t('playItRight:tab')}
    </Link>
    <div className="grid gap-1">
      <p className="m-0 text-caption text-ink-3">{t('playItRight:matchMoment', { part: part ? words.part(part).name : '' })}</p>
      <h2 id="pir-moment" className="m-0 text-card font-medium leading-tight text-ink">{shown.title}</h2>
    </div>
    <ol className="m-0 grid list-none gap-2 p-0">{shown.panels.map((p, i) => <StripLine key={i} panel={p} />)}</ol>
    <h3 className="m-0 text-heading font-medium text-ink">{shown.q}</h3>
    <ul aria-label={shown.q} className="m-0 grid list-none gap-2 p-0">
      {shownOrder(moment.id, moment.opts.length).map(i => <Call key={i} moment={shown} i={i} picked={picked} onPick={pick} />)}
    </ul>
    {picked !== null && <AfterPick moment={shown} next={next} done={back} />}
  </article>
}

/** A topic's tick: finished, the next to play, or not yet. */
function Tick({ done, now = false }: { done: boolean; now?: boolean }) {
  return <span aria-hidden="true" className={`grid size-6 flex-none place-items-center rounded-full border-2 ${done ? 'border-ink bg-ink text-surface' : now ? 'border-you' : 'border-line'}`}>
    {done && <Check size={14} />}
  </span>
}

const ROW = 'flex items-center gap-3 border-t border-line first:border-t-0'
const ROW_LINK = `flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-lg py-2 hover:underline hover:underline-offset-4 ${focus}`
const chevron = <ChevronRight size={16} aria-hidden="true" className="flex-none text-ink-3" />

/** This week: the next topic's art, how many are done on the ball bar, and the week's topics; the next one has Play. */
function ThisWeek({ topics, played }: { topics: Topic[]; played: ReadonlySet<string> }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const done = topics.filter(topic => finished(topic, played)).length
  const next = topics.find(topic => !finished(topic, played))
  const count = t('playItRight:ofTotal', { n: done, total: topics.length })
  return <section aria-labelledby="pir-week" className={`${CARD_EDGE} grid overflow-hidden laptop:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]`}>
    <PixelArt move={next?.id ?? 'cheer'} label={next ? t('playItRight:artOf', { name: next.name }) : t('playItRight:artCheer')}
      className="h-[210px] laptop:h-full laptop:min-h-[380px]" />
    <div className="grid content-start gap-3.5 px-5 pb-2 pt-5 laptop:p-6 laptop:pb-3">
      <div className="flex items-end justify-between gap-3">
        <h2 id="pir-week" className="m-0 font-kit kit-card leading-none text-ink">{t('playItRight:thisWeek')}</h2>
        <span className="text-caption text-ink-3">{count}</span>
      </div>
      <BallBar at={done} of={topics.length} label={t('playItRight:topicsThisWeek')} text={count} />
      <ul className="m-0 list-none p-0">{topics.map(topic => {
        const area = t(`playItRight:areas.${topic.area}`)
        const isDone = finished(topic, played)
        return <li key={topic.id} className={ROW}>
          <Link to={topicPath(topic.id)} className={ROW_LINK}>
            <Tick done={isDone} now={topic === next} />
            <span className="grid min-w-0">
              <span className="text-body font-medium text-ink">{topic.name}</span>
              <span className="text-caption text-ink-3">{isDone ? t('playItRight:areaDone', { area }) : area}</span>
            </span>
          </Link>
          {topic === next
            ? <Button size="sm" className="min-w-[92px] flex-none" aria-label={t('playItRight:playNamed', { name: topic.name })}
              onClick={() => navigate(topicPath(topic.id))}>{t('playItRight:playTopic')}</Button>
            : chevron}
        </li>
      })}</ul>
    </div>
  </section>
}

/** Stations on one row of the pitch sit a few percent apart: row by row down it, then left to right, as the eye goes. */
const reading = (a: Station, b: Station) => Math.round(a.at[1] / 10) - Math.round(b.at[1] / 10) || a.at[0] - b.at[0]

/** All topics, by area: its stations on a pitch (StationPitch), and the chosen one's topics beside it on a laptop, under
 *  it on a phone, a row being the name and the idea. It opens on the station with this week's next topic, else on the
 *  first not finished (TRAK-1018). */
function AllTopics({ curriculum, player, played, next }: { curriculum: Curriculum; player: Player; played: ReadonlySet<string>; next?: Topic }) {
  const { t } = useTranslation()
  const [area, setArea] = useState<AreaId>(next?.area ?? 'tec')
  const [chosen, setChosen] = useState<string>()
  const stations = stationsFor(curriculum, area, player).sort((a, b) => reading(a.station, b.station)).map(({ station, topics }) => {
    const counted = topics.filter(topic => !topic.alwaysOpen)
    return { station, topics, done: counted.filter(topic => finished(topic, played)).length, of: counted.length }
  })
  const now = stations.find(s => next && s.topics.includes(next))
  const open = stations.find(s => s.station.id === chosen) ?? now ?? stations.find(s => s.done < s.of) ?? stations[0]
  return <section aria-labelledby="pir-all" className="grid grid-cols-[minmax(0,1fr)] gap-3">
    <SectionLabel id="pir-all">{t('playItRight:allTopics')}</SectionLabel>
    <div className="laptop:max-w-[560px]">
      <SegmentedControl label={t('playItRight:area')} value={area} onValueChange={id => { setArea(id as AreaId); setChosen(undefined) }}
        options={curriculum.areas.map(a => ({ value: a.id, label: t(`playItRight:areas.${a.id}`) }))} />
    </div>
    {open && <div className={`${CARD_EDGE} grid overflow-hidden laptop:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]`}>
      <StationPitch label={t('playItRight:stationsOf', { area: t(`playItRight:areas.${area}`) })} stations={stations}
        chosen={open.station.id} now={now?.station.id} panel="pir-station" onChoose={setChosen} />
      <section id="pir-station" aria-labelledby="pir-station-name" className="grid content-start gap-1.5 p-5 laptop:p-6">
        <SectionLabel as="h3" id="pir-station-name">{t(`playItRight:stations.${open.station.id}`)}</SectionLabel>
        <ul className="m-0 list-none p-0">{open.topics.map(topic => {
          const isDone = finished(topic, played)
          return <li key={topic.id} className={ROW}>
            <Link to={topicPath(topic.id)} className={ROW_LINK}>
              <Tick done={isDone} />
              <span className="grid min-w-0">
                <span className="text-body font-medium text-ink">{topic.name}</span>
                <span className="text-caption text-ink-3">{topic.idea}</span>
                {isDone && <span className="sr-only">{t('playItRight:done')}</span>}
              </span>
            </Link>
            {chevron}
          </li>
        })}</ul>
      </section>
    </div>}
  </section>
}

/** The safety topics, always open: never in a week, never counted. */
function WhenYouNeedIt({ topics }: { topics: Topic[] }) {
  const { t } = useTranslation()
  return <section aria-labelledby="pir-help" className="grid gap-3">
    <SectionLabel id="pir-help">{t('playItRight:whenYouNeed')}</SectionLabel>
    <ul className={`m-0 list-none divide-y divide-line overflow-hidden p-0 ${CARD_EDGE}`}>
      {topics.map(topic => <li key={topic.id}>
        <Link to={topicPath(topic.id)} className={`flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-raised laptop:px-6 ${focus}`}>
          <span className="min-w-0 flex-1 text-body font-medium text-ink">{topic.name}</span>{chevron}
        </Link>
      </li>)}
    </ul>
  </section>
}

function PlayItRightPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const curriculum = useCurriculum()
  const { played, playedBefore, ready } = usePlayed(user?.id)
  const player = useTopicPlayer(user?.id)
  if (!user) return null
  const c = curriculum.data
  let body
  if (curriculum.isError) body = <LoadError what={t('playItRight:tab')} onRetry={() => void curriculum.refetch()} retrying={curriculum.isFetching} />
  else if (!c || !ready || !player) body = <PlayItRightOutline />
  else {
    // A new account starts at week 1; what was played before this week began decides a swap (weekFor).
    const week = weekFor(c, planWeek(user.created_at ? new Date(user.created_at) : null), player,
      playedBefore(startOfWeek(new Date(), { weekStartsOn: 1 })))
    const next = week.find(topic => !finished(topic, played))
    body = <div className="grid gap-6 laptop:gap-8">
      <ThisWeek topics={week} played={played} />
      <AllTopics curriculum={c} player={player} played={played} next={next} />
      <WhenYouNeedIt topics={c.topics.filter(topic => topic.alwaysOpen && maySee(topic, player))} />
    </div>
  }
  return <MobileShell>
    <div className="arc grid gap-6 pb-4 laptop:gap-8">
      <DevelopmentTabs active="play-it-right" />
      <Arriving outline={<PlayItRightOutline />}>{body}</Arriving>
    </div>
  </MobileShell>
}

/** TRAK-1002: an old moment's address (kept in a browser, or a link from before) opens the page. */
export default function PlayerFramePlayItRight() {
  const { momentId } = useParams()
  return momentId ? <Navigate to={PLAY_IT_RIGHT} replace /> : <PlayItRightPage />
}

/** TRAK-894: a coach's homework, by its task: the part, the task with its Done, the five moments; or one of them. */
export function PlayItRightHomework() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { taskId, momentId } = useParams()
  const { played, markPlayed } = usePlayed(user?.id)
  const words = usePlayItRightWords()
  const homework = useHomeworkMoments(user?.id, taskId)
  const tasks = useMyTasks()
  const answer = useAnswerTask()
  const online = useOnline()
  if (!user) return null
  const outline = momentId ? <MomentOutline /> : <PlayItRightHomeworkOutline />
  const week = planWeek(user.created_at ? new Date(user.created_at) : null)
  const task = tasks.data?.find(row => row.task_id === taskId)
  const data = homework.data
  const moment = momentId ? data?.run.find(m => m.id === momentId) : undefined

  let body
  if (homework.isError) body = <LoadError what={t('common:homework')} onRetry={() => void homework.refetch()} retrying={homework.isFetching} />
  else if (homework.isPending || !words.ready) body = outline
  else if (!data || (momentId && !moment)) body = <p className="m-0 text-body text-ink-2">{t('playItRight:notFound')}</p>
  else if (moment) body = <PlayMoment key={moment.id} moment={moment} week={week} played={played} markPlayed={markPlayed} words={words}
    homework={{ taskId: taskId!, run: data.run }} />
  else body = <>
    <section aria-labelledby="pir-homework" className={`${CARD} grid gap-3`}>
      <p className="m-0 text-caption text-ink-3">{t('playItRight:homeworkPart', { n: data.part.n })}</p>
      <h2 id="pir-homework" className="m-0 font-kit kit-card leading-none text-ink">{words.part(data.part).name}</h2>
      <p className="m-0 text-body text-ink-2">{words.part(data.part).line}</p>
    </section>
    {/* The task as Home shows it: Done is the player's to press, with Undo until it's due. */}
    {task && <div className={`${CARD_EDGE} overflow-hidden`}>
      <TaskCard task={task} offline={!online} line={false} opens={false}
        onAnswer={undo => answer.mutate({ taskId: task.task_id, undo }, { onError: () => toast(t('common:taskDidntSave')) })} />
    </div>}
    <section aria-labelledby="pir-five" className="grid gap-3">
      <SectionLabel id="pir-five">{t('playItRight:theFive')}</SectionLabel>
      <ol className={`m-0 list-none divide-y divide-line overflow-hidden p-0 ${CARD_EDGE}`}>
        {data.run.map((m, i) => <li key={m.id}>
          <Link to={homeworkPath(taskId!, m)} className={`flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-raised laptop:px-6 ${focus}`}>
            <span aria-hidden="true" className={`grid size-8 flex-none place-items-center rounded-full text-caption font-medium ${played.has(m.id) ? 'bg-success text-on-brand' : 'bg-raised text-ink-2'}`}>
              {played.has(m.id) ? <Check size={15} /> : i + 1}</span>
            <span className="min-w-0 flex-1 text-body font-medium text-ink">{words.moment(m).title}
              {played.has(m.id) && <span className="sr-only">, {t('playItRight:played')}</span>}</span>
            <ChevronRight size={16} aria-hidden="true" className="flex-none text-ink-3" />
          </Link>
        </li>)}
      </ol>
    </section>
  </>

  return <MobileShell>
    <div className="arc grid gap-6 pb-4 laptop:gap-8">
      <DevelopmentTabs active="play-it-right" />
      <Arriving outline={outline} waiting={!words.ready}><div className="grid gap-6 laptop:gap-8">{body}</div></Arriving>
    </div>
  </MobileShell>
}
