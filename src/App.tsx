import { CoachApp } from '@/components/layout/CoachApp'
import { RoleGate } from '@/components/layout/RoleGate'
import { useAppController } from '@/hooks/useAppController'
import { useAppStore } from '@/store/appStore'
import { PlayerPortal } from '@/views/PlayerPortal/PlayerPortal'

function App() {
  const ctx = useAppController()
  const surveyMode = useAppStore(s => s.surveyMode)
  const coachAuthenticated = useAppStore(s => s.coachAuthenticated)
  if (!surveyMode && !coachAuthenticated) return <RoleGate ctx={ctx} />
  if (surveyMode) return <PlayerPortal ctx={ctx} />
  return <CoachApp ctx={ctx} />
}

export default App
