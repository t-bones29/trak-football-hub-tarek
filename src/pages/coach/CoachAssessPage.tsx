import { useLocation, useNavigate } from 'react-router-dom'
import { NavBar } from '@/components/trak'
import { QuickAdd } from '@/components/coach/QuickAdd'
import { CoachTrail } from '@/components/coach/CoachTrail'
import { AssessmentSteps } from '@/components/coach/AssessmentSteps'
import { useTranslation } from '@/lib/i18n'

/* The Assessment page (/coach/assess): the three steps (AssessmentSteps, TRAK-715) in the coach's page frame. Home's
   Assess Player, a player's page, Feedback, a match, an assessment card's Edit (?assessment=<id>) and a typed link open
   it. Saving goes Home. */
export default function CoachAssessPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  // TRAK-425: the page width every coach page uses (a laptop filled, not a 640 px column); a phone is unchanged.
  return (
    <div className="flex flex-col mx-auto w-full trak-wide bg-ground h-dvh">
      {/* ---- header: always visible, never scrolls ---- */}
      <div className="flex items-center gap-3 px-5 py-3 shrink-0"
        style={{ borderBottom: '1px solid rgb(var(--t-line))' }}>
        {/* TRAK-334: the trail, in place of TRAK-179's Back: the screens the coach came through (Squad, the player,
            Home); opened from a link, Home. */}
        <CoachTrail current={t('coachAssess:assessment')} />
        <h1 className="sr-only">{t('coachAssess:assessment')}</h1>
      </div>

      <AssessmentSteps preselectedPlayerId={(location.state as { preselectedPlayerId?: string } | null)?.preselectedPlayerId}
        openId={new URLSearchParams(location.search).get('assessment')} onSaved={() => navigate('/coach/home')} />

      {/* ---- 10. bottom nav ---- */}
      {/* TRAK-254: "+ Create" in the side menu on a laptop; no "+" here on a phone. */}
      <QuickAdd sideMenuOnly />
      <NavBar role="coach" activeTab="/coach/assess" onNavigate={p => navigate(p)} />
    </div>
  )
}
