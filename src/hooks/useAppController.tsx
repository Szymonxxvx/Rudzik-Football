import { useReturnToPlay } from '@/views/ReturnToPlay/ReturnToPlay'
import type { Arrival, Departure, PositionNeed } from '@/views/Transfers/Transfers'
import type { RastResult } from '@/utils/rast'
import { loginCoach, loginPlayer, logout } from '@/api/auth'
import { submitStatsConsent } from '@/api/consent'
import { fetchState, saveState } from '@/api/state'
import { CLOUD_ROW_ID } from '@/constants/app'
import { STATS_CONSENT_KEY_PREFIX, STATS_CONSENT_TEXT } from '@/constants/consent'
import { FORMATIONS } from '@/constants/formations'
import { POLISH_MONTHS } from '@/constants/months'
import { SEASON_GOAL_METRICS } from '@/constants/seasonGoals'
import { TEST_CATEGORY_LABELS } from '@/constants/tests'
import { useAppStore } from '@/store/appStore'
import type { Athlete } from '@/types/athlete'
import type { CalendarCustomEvent, UnifiedCalendarItem } from '@/types/calendar'
import type { Challenge, ChallengeEntry } from '@/types/challenge'
import type { SeasonGoal, SeasonGoalMetric } from '@/types/goals'
import type { FormationSlot, MatchPlayerStat, MatchRankingRow, MatchRecord, SeasonMatchStatDraft, TacticalInstruction } from '@/types/match'
import type { WeeklyPlayerRating, WeeklyRatingRecord } from '@/types/rating'
import type { AsymmetrySettings, AvatarBodyPart, GoalBodyPart, IndividualNorms, Measurement, RankingRow, SportTest } from '@/types/test'
import type { PlayerTrainingWeekSurvey, TrainingNote, TrainingPlayerAttendance } from '@/types/training'
import { generateAthletePin, getPlayerShirtNumber, withoutAthletePin } from '@/utils/athletes'
import { addDaysToDate, buildMonthCells, getWeekRangeForDate } from '@/utils/dates'
import { normalizeFormScore } from '@/utils/formScore'
import { formatNumber } from '@/utils/format'
import { compressImageFile } from '@/utils/image'
import { getMatchPerformanceRating, getMatchScore, isRoundSummaryMatch, redactHiddenLineupsForStorage } from '@/utils/matchStats'
import { getSeasonGoalProgress } from '@/utils/seasonGoals'
import { bestAttempt, getDifference, getSportTestCategory, getTestBodyPart, parseAttempts } from '@/utils/sportTests'
import { isRecord } from '@/utils/typeGuards'
import { useEffect, useRef, type ChangeEvent } from 'react'

export function useAppController() {
  const active = useAppStore(s => s.active)
  const setActive = useAppStore(s => s.setActive)

  const cloudStatus = useAppStore(s => s.cloudStatus)
  const setCloudStatus = useAppStore(s => s.setCloudStatus)
  const cloudStatusRef = useRef(cloudStatus)
  const cloudPushFailed = useRef(false)
  const cloudRetry = useAppStore(s => s.cloudRetry)
  const setCloudRetry = useAppStore(s => s.setCloudRetry)
  const cloudErrorMsg = useAppStore(s => s.cloudErrorMsg)
  const setCloudErrorMsg = useAppStore(s => s.setCloudErrorMsg)
  const isInitialCloudLoadDone = useRef(false)
  const skipNextCloudPush = useRef(false)
  const sessionStateReady = useRef(false)
  const logoutPending = useRef(false)
  const pullFromCloudRef = useRef<((silent?: boolean) => Promise<void>) | null>(null)
  const cloudRevision = useRef<string | null>(null)
  const completePortalLoginRef = useRef<((athlete: Athlete) => void) | null>(null)
  const serverSessionRole = useAppStore(s => s.serverSessionRole)
  const setServerSessionRole = useAppStore(s => s.setServerSessionRole)
  const cloudSessionReady = useAppStore(s => s.cloudSessionReady)
  const setCloudSessionReady = useAppStore(s => s.setCloudSessionReady)
  const pendingPlayerLoginAthleteId = useAppStore(s => s.pendingPlayerLoginAthleteId)
  const setPendingPlayerLoginAthleteId = useAppStore(s => s.setPendingPlayerLoginAthleteId)

  useEffect(() => {
    cloudStatusRef.current = cloudStatus
  }, [cloudStatus])

  const coachPin = useAppStore(s => s.coachPin)
  const setCoachPin = useAppStore(s => s.setCoachPin)
  const setCoachAuthenticated = useAppStore(s => s.setCoachAuthenticated)
  const roleGateStep = useAppStore(s => s.roleGateStep)
  const setRoleGateStep = useAppStore(s => s.setRoleGateStep)
  const gateCoachPinInput = useAppStore(s => s.gateCoachPinInput)
  const setGateCoachPinInput = useAppStore(s => s.setGateCoachPinInput)
  const gateCoachPinError = useAppStore(s => s.gateCoachPinError)
  const setGateCoachPinError = useAppStore(s => s.setGateCoachPinError)

  const pinModalOpen = useAppStore(s => s.pinModalOpen)
  const setPinModalOpen = useAppStore(s => s.setPinModalOpen)
  const pinAttemptInput = useAppStore(s => s.pinAttemptInput)
  const setPinAttemptInput = useAppStore(s => s.setPinAttemptInput)
  const pinError = useAppStore(s => s.pinError)
  const setPinError = useAppStore(s => s.setPinError)

  const athletes = useAppStore(s => s.athletes)
  const setAthletes = useAppStore(s => s.setAthletes)
  const arrivals = useAppStore(s => s.arrivals)
  const setArrivals = useAppStore(s => s.setArrivals)
  const departures = useAppStore(s => s.departures)
  const setDepartures = useAppStore(s => s.setDepartures)
  const positionNeeds = useAppStore(s => s.positionNeeds)
  const setPositionNeeds = useAppStore(s => s.setPositionNeeds)
  const approvedTransferIds = useRef(new Set<string>())
  const protectedChangesVersion = useRef(0)
  const submittedArrivalNames = useRef(new Set<string>())
  const submittedDepartureIds = useRef(new Set<number>())
  const lastTransferAthleteId = useRef(0)
  const activeAthletes = athletes.filter(athlete => !athlete.inactive)
  const athletePositionFilter = useAppStore(s => s.athletePositionFilter)
  const setAthletePositionFilter = useAppStore(s => s.setAthletePositionFilter)
  const displayAthletesByPosition =
    athletePositionFilter === 'Wszyscy'
      ? activeAthletes
      : activeAthletes.filter(athlete => athlete.position === athletePositionFilter)

  const tests = useAppStore(s => s.tests)
  const setTests = useAppStore(s => s.setTests)

  const measurements = useAppStore(s => s.measurements)
  const setMeasurements = useAppStore(s => s.setMeasurements)

  const matches = useAppStore(s => s.matches)
  const setMatches = useAppStore(s => s.setMatches)

  const challenges = useAppStore(s => s.challenges)
  const setChallenges = useAppStore(s => s.setChallenges)
  const seasonGoals = useAppStore(s => s.seasonGoals)
  const setSeasonGoals = useAppStore(s => s.setSeasonGoals)

  const trainingNotes = useAppStore(s => s.trainingNotes)
  const setTrainingNotes = useAppStore(s => s.setTrainingNotes)

  const calendarEvents = useAppStore(s => s.calendarEvents)
  const setCalendarEvents = useAppStore(s => s.setCalendarEvents)

  const playerTrainingSurveys = useAppStore(s => s.playerTrainingSurveys)
  const setPlayerTrainingSurveys = useAppStore(s => s.setPlayerTrainingSurveys)

  const weeklyRatings = useAppStore(s => s.weeklyRatings)
  const setWeeklyRatings = useAppStore(s => s.setWeeklyRatings)
  const feedbackRead = useAppStore(s => s.feedbackRead)
  const setFeedbackRead = useAppStore(s => s.setFeedbackRead)

  const prevRoundMatchId = useAppStore(s => s.prevRoundMatchId)
  const setPrevRoundMatchId = useAppStore(s => s.setPrevRoundMatchId)

  const previewImage = useAppStore(s => s.previewImage)
  const setPreviewImage = useAppStore(s => s.setPreviewImage)

  const individualNorms = useAppStore(s => s.individualNorms)
  const setIndividualNorms = useAppStore(s => s.setIndividualNorms)

  const asymmetrySettings = useAppStore(s => s.asymmetrySettings)
  const setAsymmetrySettings = useAppStore(s => s.setAsymmetrySettings)

  const latePenaltyPerSession = useAppStore(s => s.latePenaltyPerSession)
  const setLatePenaltyPerSession = useAppStore(s => s.setLatePenaltyPerSession)

  // Stan Kalendarza
  const todayIso = new Date().toLocaleDateString('en-CA')
  const calMonthDate = useAppStore(s => s.calMonthDate)
  const setCalMonthDate = useAppStore(s => s.setCalMonthDate)
  const calSelectedDate = useAppStore(s => s.calSelectedDate)
  const setCalSelectedDate = useAppStore(s => s.setCalSelectedDate)
  const calNewType = useAppStore(s => s.calNewType)
  const setCalNewType = useAppStore(s => s.setCalNewType)
  const calNewTime = useAppStore(s => s.calNewTime)
  const setCalNewTime = useAppStore(s => s.setCalNewTime)
  const calNewTitle = useAppStore(s => s.calNewTitle)
  const setCalNewTitle = useAppStore(s => s.setCalNewTitle)
  const calNewDesc = useAppStore(s => s.calNewDesc)
  const setCalNewDesc = useAppStore(s => s.setCalNewDesc)
  const calNewMatchType = useAppStore(s => s.calNewMatchType)
  const setCalNewMatchType = useAppStore(s => s.setCalNewMatchType)
  const calNewMeetingTime = useAppStore(s => s.calNewMeetingTime)
  const setCalNewMeetingTime = useAppStore(s => s.setCalNewMeetingTime)
  const calNewLocation = useAppStore(s => s.calNewLocation)
  const setCalNewLocation = useAppStore(s => s.setCalNewLocation)

  const seasonMatchFilter = useAppStore(s => s.seasonMatchFilter)
  const setSeasonMatchFilter = useAppStore(s => s.setSeasonMatchFilter)
  const seasonShowPlayersWithoutAppearances = useAppStore(s => s.seasonShowPlayersWithoutAppearances)
  const setSeasonShowPlayersWithoutAppearances = useAppStore(s => s.setSeasonShowPlayersWithoutAppearances)
  const seasonStatsEditorAthleteId = useAppStore(s => s.seasonStatsEditorAthleteId)
  const setSeasonStatsEditorAthleteId = useAppStore(s => s.setSeasonStatsEditorAthleteId)
  const seasonStatsDrafts = useAppStore(s => s.seasonStatsDrafts)
  const setSeasonStatsDrafts = useAppStore(s => s.setSeasonStatsDrafts)
  const formSubTab = useAppStore(s => s.formSubTab)
  const setFormSubTab = useAppStore(s => s.setFormSubTab)
  const ratingModalAthleteId = useAppStore(s => s.ratingModalAthleteId)
  const setRatingModalAthleteId = useAppStore(s => s.setRatingModalAthleteId)

  const setSurveyMode = useAppStore(s => s.setSurveyMode)
  const playerPortalTab = useAppStore(s => s.playerPortalTab)
  const setPlayerPortalTab = useAppStore(s => s.setPlayerPortalTab)

  const portalLoginAthleteId = useAppStore(s => s.portalLoginAthleteId)
  const setPortalLoginAthleteId = useAppStore(s => s.setPortalLoginAthleteId)
  const portalLoginPinInput = useAppStore(s => s.portalLoginPinInput)
  const setPortalLoginPinInput = useAppStore(s => s.setPortalLoginPinInput)
  const loggedInAthleteId = useAppStore(s => s.loggedInAthleteId)
  const setLoggedInAthleteId = useAppStore(s => s.setLoggedInAthleteId)
  const returnToPlay = useReturnToPlay(serverSessionRole, loggedInAthleteId)
  const showReturnToPlay = useAppStore(s => s.showReturnToPlay)
  const setShowReturnToPlay = useAppStore(s => s.setShowReturnToPlay)
  const injuredAthletes = new Set(returnToPlay.records
    .filter(record => (record.data.status === 'Wyłączony całkowicie' || record.data.status === 'Trening indywidualny') &&
      activeAthletes.some(athlete => athlete.id === record.athlete_id))
    .map(record => record.athlete_id)).size
  const portalLoginError = useAppStore(s => s.portalLoginError)
  const setPortalLoginError = useAppStore(s => s.setPortalLoginError)
  const statsConsentModalMode = useAppStore(s => s.statsConsentModalMode)
  const setStatsConsentModalMode = useAppStore(s => s.setStatsConsentModalMode)
  const pendingStatsConsentAthleteId = useAppStore(s => s.pendingStatsConsentAthleteId)
  const setPendingStatsConsentAthleteId = useAppStore(s => s.setPendingStatsConsentAthleteId)
  const statsConsentChecked = useAppStore(s => s.statsConsentChecked)
  const setStatsConsentChecked = useAppStore(s => s.setStatsConsentChecked)
  const statsConsentModalError = useAppStore(s => s.statsConsentModalError)
  const setStatsConsentModalError = useAppStore(s => s.setStatsConsentModalError)
  const playerDisplayNameDraft = useAppStore(s => s.playerDisplayNameDraft)
  const setPlayerDisplayNameDraft = useAppStore(s => s.setPlayerDisplayNameDraft)
  const playerShirtNumberDraft = useAppStore(s => s.playerShirtNumberDraft)
  const setPlayerShirtNumberDraft = useAppStore(s => s.setPlayerShirtNumberDraft)
  const selectedAvatarBodyPart = useAppStore(s => s.selectedAvatarBodyPart)
  const setSelectedAvatarBodyPart = useAppStore(s => s.setSelectedAvatarBodyPart)
  const seasonGoalDraft = useAppStore(s => s.seasonGoalDraft)
  const setSeasonGoalDraft = useAppStore(s => s.setSeasonGoalDraft)
  const seasonGoalSearch = useAppStore(s => s.seasonGoalSearch)
  const setSeasonGoalSearch = useAppStore(s => s.setSeasonGoalSearch)
  const seasonGoalStatusFilter = useAppStore(s => s.seasonGoalStatusFilter)
  const setSeasonGoalStatusFilter = useAppStore(s => s.setSeasonGoalStatusFilter)
  const seasonGoalPositionFilter = useAppStore(s => s.seasonGoalPositionFilter)
  const setSeasonGoalPositionFilter = useAppStore(s => s.setSeasonGoalPositionFilter)
  const seasonGoalDraftLoadedFor = useRef<number | null>(null)

  const surveyMatchId = useAppStore(s => s.surveyMatchId)
  const setSurveyMatchId = useAppStore(s => s.setSurveyMatchId)
  const surveyGameRating = useAppStore(s => s.surveyGameRating)
  const setSurveyGameRating = useAppStore(s => s.setSurveyGameRating)
  const surveyEngagement = useAppStore(s => s.surveyEngagement)
  const setSurveyEngagement = useAppStore(s => s.setSurveyEngagement)
  const surveyFatigue = useAppStore(s => s.surveyFatigue)
  const setSurveyFatigue = useAppStore(s => s.setSurveyFatigue)
  const surveyPlayerNote = useAppStore(s => s.surveyPlayerNote)
  const setSurveyPlayerNote = useAppStore(s => s.setSurveyPlayerNote)
  const toast = useAppStore(s => s.toast)
  const setToast = useAppStore(s => s.setToast)
  const toastTimer = useRef<number | null>(null)

  function closeToast() {
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current)
      toastTimer.current = null
    }
    setToast(null)
  }

  function showToast(message: string, kind: 'success' | 'warning' = 'success') {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    setToast({ message, kind })
    toastTimer.current = window.setTimeout(() => {
      toastTimer.current = null
      setToast(null)
    }, 4000)
  }

  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
  }, [])

  function renderToast() {
    if (!toast) return null
    return (
      <>
        <style>{`
          .app-toast { position: fixed; bottom: 20px; right: 16px; left: 16px; z-index: 10001; }
          @media (min-width: 640px) {
            .app-toast { left: auto; right: 20px; width: min(420px, calc(100vw - 40px)); }
          }
        `}</style>
        <div
          className="app-toast"
          role={toast.kind === 'warning' ? 'alert' : 'status'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 12px 12px 16px',
            borderRadius: 12,
            border: `1px solid ${toast.kind === 'success' ? '#21634b' : '#f97316'}`,
            background: toast.kind === 'success' ? '#12372d' : '#3a2115',
            color: '#ffffff',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
            fontSize: 14,
            lineHeight: 1.5
          }}
        >
          <span aria-hidden="true" style={{ color: toast.kind === 'success' ? '#86efac' : '#f97316', fontSize: 22, fontWeight: 800 }}>
            {toast.kind === 'success' ? '✓' : '!'}
          </span>
          <span style={{ flex: 1, overflowWrap: 'anywhere', maxHeight: 'calc(100vh - 80px)', overflowY: 'auto' }}>{toast.message}</span>
          <button
            type="button"
            aria-label="Zamknij powiadomienie"
            onClick={closeToast}
            style={{ flexShrink: 0, width: 44, height: 44, padding: 0, border: 0, borderRadius: 8, background: 'transparent', color: '#ffffff', fontSize: 28, lineHeight: 1, cursor: 'pointer' }}
          >
            ×
          </button>
        </div>
      </>
    )
  }

  const playerTrainWeekStart = useAppStore(s => s.playerTrainWeekStart)
  const setPlayerTrainWeekStart = useAppStore(s => s.setPlayerTrainWeekStart)
  const playerSessionDrafts = useAppStore(s => s.playerSessionDrafts)
  const setPlayerSessionDrafts = useAppStore(s => s.setPlayerSessionDrafts)

  const playerOpenTestEntryId = useAppStore(s => s.playerOpenTestEntryId)
  const setPlayerOpenTestEntryId = useAppStore(s => s.setPlayerOpenTestEntryId)
  const playerTestDateInput = useAppStore(s => s.playerTestDateInput)
  const setPlayerTestDateInput = useAppStore(s => s.setPlayerTestDateInput)
  const playerTestAttemptsInput = useAppStore(s => s.playerTestAttemptsInput)
  const setPlayerTestAttemptsInput = useAppStore(s => s.setPlayerTestAttemptsInput)
  const playerTestLeftInput = useAppStore(s => s.playerTestLeftInput)
  const setPlayerTestLeftInput = useAppStore(s => s.setPlayerTestLeftInput)
  const playerTestRightInput = useAppStore(s => s.playerTestRightInput)
  const setPlayerTestRightInput = useAppStore(s => s.setPlayerTestRightInput)

  const playerChallengeId = useAppStore(s => s.playerChallengeId)
  const setPlayerChallengeId = useAppStore(s => s.setPlayerChallengeId)
  const playerChallengeValue = useAppStore(s => s.playerChallengeValue)
  const setPlayerChallengeValue = useAppStore(s => s.setPlayerChallengeValue)
  const playerChallengeCompleted = useAppStore(s => s.playerChallengeCompleted)
  const setPlayerChallengeCompleted = useAppStore(s => s.setPlayerChallengeCompleted)
  const playerChallengePhoto = useAppStore(s => s.playerChallengePhoto)
  const setPlayerChallengePhoto = useAppStore(s => s.setPlayerChallengePhoto)
  const playerChallengeNote = useAppStore(s => s.playerChallengeNote)
  const setPlayerChallengeNote = useAppStore(s => s.setPlayerChallengeNote)

  const weekStartInput = useAppStore(s => s.weekStartInput)
  const setWeekStartInput = useAppStore(s => s.setWeekStartInput)
  const weekEndInput = useAppStore(s => s.weekEndInput)
  const setWeekEndInput = useAppStore(s => s.setWeekEndInput)
  const weekManualPlannedSessions = useAppStore(s => s.weekManualPlannedSessions)
  const setWeekManualPlannedSessions = useAppStore(s => s.setWeekManualPlannedSessions)
  const weekForceWinterMode = useAppStore(s => s.weekForceWinterMode)
  const setWeekForceWinterMode = useAppStore(s => s.setWeekForceWinterMode)
  const weekLabelInput = useAppStore(s => s.weekLabelInput)
  const setWeekLabelInput = useAppStore(s => s.setWeekLabelInput)
  const weekDraftAttended = useAppStore(s => s.weekDraftAttended)
  const setWeekDraftAttended = useAppStore(s => s.setWeekDraftAttended)
  const weekDraftLateCount = useAppStore(s => s.weekDraftLateCount)
  const setWeekDraftLateCount = useAppStore(s => s.setWeekDraftLateCount)
  const weekDraftWinsCount = useAppStore(s => s.weekDraftWinsCount)
  const setWeekDraftWinsCount = useAppStore(s => s.setWeekDraftWinsCount)
  const weekDraftGameScore = useAppStore(s => s.weekDraftGameScore)
  const setWeekDraftGameScore = useAppStore(s => s.setWeekDraftGameScore)
  const weekDraftEngagementScore = useAppStore(s => s.weekDraftEngagementScore)
  const setWeekDraftEngagementScore = useAppStore(s => s.setWeekDraftEngagementScore)
  const weekDraftBeyondBonus = useAppStore(s => s.weekDraftBeyondBonus)
  const setWeekDraftBeyondBonus = useAppStore(s => s.setWeekDraftBeyondBonus)
  const weekDraftCoachAdj = useAppStore(s => s.weekDraftCoachAdj)
  const setWeekDraftCoachAdj = useAppStore(s => s.setWeekDraftCoachAdj)
  const weekDraftFeedback = useAppStore(s => s.weekDraftFeedback)
  const setWeekDraftFeedback = useAppStore(s => s.setWeekDraftFeedback)

  const chTitle = useAppStore(s => s.chTitle)
  const setChTitle = useAppStore(s => s.setChTitle)
  const chDescription = useAppStore(s => s.chDescription)
  const setChDescription = useAppStore(s => s.setChDescription)
  const chStartDate = useAppStore(s => s.chStartDate)
  const setChStartDate = useAppStore(s => s.setChStartDate)
  const chEndDate = useAppStore(s => s.chEndDate)
  const setChEndDate = useAppStore(s => s.setChEndDate)
  const chMode = useAppStore(s => s.chMode)
  const setChMode = useAppStore(s => s.setChMode)
  const chUnit = useAppStore(s => s.chUnit)
  const setChUnit = useAppStore(s => s.setChUnit)
  const chDirection = useAppStore(s => s.chDirection)
  const setChDirection = useAppStore(s => s.setChDirection)
  const chRequirePhoto = useAppStore(s => s.chRequirePhoto)
  const setChRequirePhoto = useAppStore(s => s.setChRequirePhoto)

  const coachChEntryAthleteId = useAppStore(s => s.coachChEntryAthleteId)
  const setCoachChEntryAthleteId = useAppStore(s => s.setCoachChEntryAthleteId)
  const coachChEntryValue = useAppStore(s => s.coachChEntryValue)
  const setCoachChEntryValue = useAppStore(s => s.setCoachChEntryValue)

  const name = useAppStore(s => s.name)
  const setName = useAppStore(s => s.setName)
  const position = useAppStore(s => s.position)
  const setPosition = useAppStore(s => s.setPosition)
  const athletePinInput = useAppStore(s => s.athletePinInput)
  const setAthletePinInput = useAppStore(s => s.setAthletePinInput)
  const editingId = useAppStore(s => s.editingId)
  const setEditingId = useAppStore(s => s.setEditingId)
  const selectedAthlete = useAppStore(s => s.selectedAthlete)
  const setSelectedAthlete = useAppStore(s => s.setSelectedAthlete)

  const testName = useAppStore(s => s.testName)
  const setTestName = useAppStore(s => s.setTestName)
  const testDescription = useAppStore(s => s.testDescription)
  const setTestDescription = useAppStore(s => s.setTestDescription)
  const testUnit = useAppStore(s => s.testUnit)
  const setTestUnit = useAppStore(s => s.setTestUnit)
  const testDirection = useAppStore(s => s.testDirection)
  const setTestDirection = useAppStore(s => s.setTestDirection)
  const testType = useAppStore(s => s.testType)
  const setTestType = useAppStore(s => s.setTestType)
  const testTeamNorm = useAppStore(s => s.testTeamNorm)
  const setTestTeamNorm = useAppStore(s => s.setTestTeamNorm)
  const testAllowPlayerEntry = useAppStore(s => s.testAllowPlayerEntry)
  const setTestAllowPlayerEntry = useAppStore(s => s.setTestAllowPlayerEntry)
  const testBodyPart = useAppStore(s => s.testBodyPart)
  const setTestBodyPart = useAppStore(s => s.setTestBodyPart)
  const editingTestId = useAppStore(s => s.editingTestId)
  const setEditingTestId = useAppStore(s => s.setEditingTestId)
  const rastOpen = useAppStore(s => s.rastOpen)
  const setRastOpen = useAppStore(s => s.setRastOpen)
  const rastSavePending = useRef(false)

  const testCategoryView = useAppStore(s => s.testCategoryView)
  const setTestCategoryView = useAppStore(s => s.setTestCategoryView)
  const testFormCategory = useAppStore(s => s.testFormCategory)
  const setTestFormCategory = useAppStore(s => s.setTestFormCategory)
  const measurementCategoryFilter = useAppStore(s => s.measurementCategoryFilter)
  const setMeasurementCategoryFilter = useAppStore(s => s.setMeasurementCategoryFilter)
  const athleteTestCategoryFilter = useAppStore(s => s.athleteTestCategoryFilter)
  const setAthleteTestCategoryFilter = useAppStore(s => s.setAthleteTestCategoryFilter)
  const playerTestCategoryFilter = useAppStore(s => s.playerTestCategoryFilter)
  const setPlayerTestCategoryFilter = useAppStore(s => s.setPlayerTestCategoryFilter)

  const analyticsSection = useAppStore(s => s.analyticsSection)
  const setAnalyticsSection = useAppStore(s => s.setAnalyticsSection)

  const measurementTestId = useAppStore(s => s.measurementTestId)
  const setMeasurementTestId = useAppStore(s => s.setMeasurementTestId)
  const measurementDate = useAppStore(s => s.measurementDate)
  const setMeasurementDate = useAppStore(s => s.setMeasurementDate)
  const attemptsInput = useAppStore(s => s.attemptsInput)
  const setAttemptsInput = useAppStore(s => s.setAttemptsInput)
  const leftAttemptsInput = useAppStore(s => s.leftAttemptsInput)
  const setLeftAttemptsInput = useAppStore(s => s.setLeftAttemptsInput)
  const rightAttemptsInput = useAppStore(s => s.rightAttemptsInput)
  const setRightAttemptsInput = useAppStore(s => s.setRightAttemptsInput)

  // Zakładki w module Mecze + Okienko modalne po kliknięciu zawodnika
  const matchesSubTab = useAppStore(s => s.matchesSubTab)
  const setMatchesSubTab = useAppStore(s => s.setMatchesSubTab)
  const matchModalAthleteId = useAppStore(s => s.matchModalAthleteId)
  const setMatchModalAthleteId = useAppStore(s => s.setMatchModalAthleteId)

  const summaryStartDate = useAppStore(s => s.summaryStartDate)
  const setSummaryStartDate = useAppStore(s => s.setSummaryStartDate)
  const summaryEndDate = useAppStore(s => s.summaryEndDate)
  const setSummaryEndDate = useAppStore(s => s.setSummaryEndDate)
  const summaryFormation = useAppStore(s => s.summaryFormation)
  const setSummaryFormation = useAppStore(s => s.setSummaryFormation)
  const summaryResultInput = useAppStore(s => s.summaryResultInput)
  const setSummaryResultInput = useAppStore(s => s.setSummaryResultInput)
  const summaryDraft = useAppStore(s => s.summaryDraft)
  const setSummaryDraft = useAppStore(s => s.setSummaryDraft)
  const summaryError = useAppStore(s => s.summaryError)
  const setSummaryError = useAppStore(s => s.setSummaryError)

  const matchDate = useAppStore(s => s.matchDate)
  const setMatchDate = useAppStore(s => s.setMatchDate)
  const matchTime = useAppStore(s => s.matchTime)
  const setMatchTime = useAppStore(s => s.setMatchTime)
  const matchMeetingTime = useAppStore(s => s.matchMeetingTime)
  const setMatchMeetingTime = useAppStore(s => s.setMatchMeetingTime)
  const matchLocation = useAppStore(s => s.matchLocation)
  const setMatchLocation = useAppStore(s => s.setMatchLocation)
  const matchDescription = useAppStore(s => s.matchDescription)
  const setMatchDescription = useAppStore(s => s.setMatchDescription)
  const matchHideLineup = useAppStore(s => s.matchHideLineup)
  const setMatchHideLineup = useAppStore(s => s.setMatchHideLineup)
  const matchType = useAppStore(s => s.matchType)
  const setMatchType = useAppStore(s => s.setMatchType)
  const matchTypeFilter = useAppStore(s => s.matchTypeFilter)
  const setMatchTypeFilter = useAppStore(s => s.setMatchTypeFilter)
  const matchOpponent = useAppStore(s => s.matchOpponent)
  const setMatchOpponent = useAppStore(s => s.setMatchOpponent)
  const matchResult = useAppStore(s => s.matchResult)
  const setMatchResult = useAppStore(s => s.setMatchResult)
  const matchFormation = useAppStore(s => s.matchFormation)
  const setMatchFormation = useAppStore(s => s.setMatchFormation)
  const matchStatus = useAppStore(s => s.matchStatus)
  const setMatchStatus = useAppStore(s => s.setMatchStatus)
  const matchCoachNote = useAppStore(s => s.matchCoachNote)
  const setMatchCoachNote = useAppStore(s => s.setMatchCoachNote)
  const editingMatchId = useAppStore(s => s.editingMatchId)
  const setEditingMatchId = useAppStore(s => s.setEditingMatchId)
  const activePitchSlotId = useAppStore(s => s.activePitchSlotId)
  const setActivePitchSlotId = useAppStore(s => s.setActivePitchSlotId)
  const newTacticalInputByPlayer = useAppStore(s => s.newTacticalInputByPlayer)
  const setNewTacticalInputByPlayer = useAppStore(s => s.setNewTacticalInputByPlayer)

  const matchDraftStats = useAppStore(s => s.matchDraftStats)
  const setMatchDraftStats = useAppStore(s => s.setMatchDraftStats)

  const editingMatchNoteId = useAppStore(s => s.editingMatchNoteId)
  const setEditingMatchNoteId = useAppStore(s => s.setEditingMatchNoteId)
  const editingMatchNoteText = useAppStore(s => s.editingMatchNoteText)
  const setEditingMatchNoteText = useAppStore(s => s.setEditingMatchNoteText)
  const postMatchCommentTarget = useAppStore(s => s.postMatchCommentTarget)
  const setPostMatchCommentTarget = useAppStore(s => s.setPostMatchCommentTarget)
  const postMatchCommentDraft = useAppStore(s => s.postMatchCommentDraft)
  const setPostMatchCommentDraft = useAppStore(s => s.setPostMatchCommentDraft)

  const batchWeekMonday = useAppStore(s => s.batchWeekMonday)
  const setBatchWeekMonday = useAppStore(s => s.setBatchWeekMonday)
  const batchTrainingsCount = useAppStore(s => s.batchTrainingsCount)
  const setBatchTrainingsCount = useAppStore(s => s.setBatchTrainingsCount)

  const trainingDate = useAppStore(s => s.trainingDate)
  const setTrainingDate = useAppStore(s => s.setTrainingDate)
  const trainingTime = useAppStore(s => s.trainingTime)
  const setTrainingTime = useAppStore(s => s.setTrainingTime)
  const trainingTitle = useAppStore(s => s.trainingTitle)
  const setTrainingTitle = useAppStore(s => s.setTrainingTitle)
  const trainingStatus = useAppStore(s => s.trainingStatus)
  const setTrainingStatus = useAppStore(s => s.setTrainingStatus)
  const trainingIntro = useAppStore(s => s.trainingIntro)
  const setTrainingIntro = useAppStore(s => s.setTrainingIntro)
  const trainingMain = useAppStore(s => s.trainingMain)
  const setTrainingMain = useAppStore(s => s.setTrainingMain)
  const trainingClosing = useAppStore(s => s.trainingClosing)
  const setTrainingClosing = useAppStore(s => s.setTrainingClosing)
  const trainingDescriptive = useAppStore(s => s.trainingDescriptive)
  const setTrainingDescriptive = useAppStore(s => s.setTrainingDescriptive)
  const trainingImages = useAppStore(s => s.trainingImages)
  const setTrainingImages = useAppStore(s => s.setTrainingImages)
  const trainingRating = useAppStore(s => s.trainingRating)
  const setTrainingRating = useAppStore(s => s.setTrainingRating)
  const trainingComment = useAppStore(s => s.trainingComment)
  const setTrainingComment = useAppStore(s => s.setTrainingComment)
  const trainingWinningEnabled = useAppStore(s => s.trainingWinningEnabled)
  const setTrainingWinningEnabled = useAppStore(s => s.setTrainingWinningEnabled)
  const trainingWinningLabel = useAppStore(s => s.trainingWinningLabel)
  const setTrainingWinningLabel = useAppStore(s => s.setTrainingWinningLabel)
  const editingTrainingId = useAppStore(s => s.editingTrainingId)
  const setEditingTrainingId = useAppStore(s => s.setEditingTrainingId)
  const trainingCoachTab = useAppStore(s => s.trainingCoachTab)
  const setTrainingCoachTab = useAppStore(s => s.setTrainingCoachTab)
  const trainingDraftAttendance = useAppStore(s => s.trainingDraftAttendance)
  const setTrainingDraftAttendance = useAppStore(s => s.setTrainingDraftAttendance)

  function applyCloudPayload(parsed: Record<string, unknown>, includeTransfers = false) {
    skipNextCloudPush.current = true
    if (Array.isArray(parsed.athletes)) {
      setAthletes(current => {
        const currentById = new Map(current.map(athlete => [athlete.id, athlete]))
        return (parsed.athletes as Athlete[]).map(athlete => {
          const previous = currentById.get(athlete.id)
          if (typeof athlete.pin === 'string' && athlete.pin.trim()) return athlete
          const restored = { ...athlete }
          if (previous?.pin) restored.pin = previous.pin
          else delete restored.pin
          return restored
        })
      })
    }
    if (includeTransfers) {
      setArrivals(Array.isArray(parsed.arrivals) ? parsed.arrivals as Arrival[] : [])
      setDepartures(Array.isArray(parsed.departures) ? parsed.departures as Departure[] : [])
      setPositionNeeds(Array.isArray(parsed.positionNeeds) ? parsed.positionNeeds as PositionNeed[] : [])
    }
    if (Array.isArray(parsed.tests)) setTests(parsed.tests as SportTest[])
    if (Array.isArray(parsed.measurements)) setMeasurements(parsed.measurements as Measurement[])
    if (Array.isArray(parsed.matches)) {
      setMatches(
        (parsed.matches as MatchRecord[]).map(m => ({
          ...m,
          status: m.status ?? 'completed',
          playerStats: (m.playerStats ?? []).map(stat => ({
            ...stat,
            goalBodyParts: Array.isArray(stat.goalBodyParts)
              ? stat.goalBodyParts.map(part =>
                  part === 'head' || part === 'leftLeg' || part === 'rightLeg'
                    ? part
                    : null
                )
              : undefined,
            engagement: stat.engagement !== null && stat.engagement !== undefined &&
              String(stat.engagement).trim() !== '' && Number.isFinite(Number(stat.engagement))
              ? Math.min(10, Math.max(1, Math.round(Number(stat.engagement))))
              : undefined,
            gameRating: stat.gameRating !== null && stat.gameRating !== undefined &&
              String(stat.gameRating).trim() !== '' && Number.isFinite(Number(stat.gameRating))
              ? Math.min(10, Math.max(1, Math.round(Number(stat.gameRating))))
              : undefined,
            fatigue: stat.fatigue !== null && stat.fatigue !== undefined &&
              String(stat.fatigue).trim() !== '' && Number.isFinite(Number(stat.fatigue))
              ? Math.min(10, Math.max(1, Math.round(Number(stat.fatigue))))
              : undefined,
            playerNote: typeof stat.playerNote === 'string'
              ? stat.playerNote.trim() || undefined
              : undefined
          }))
        }))
      )
    }
    if (Array.isArray(parsed.challenges)) setChallenges(parsed.challenges as Challenge[])
    if (Array.isArray(parsed.seasonGoals)) setSeasonGoals(parsed.seasonGoals as SeasonGoal[])
    if (Array.isArray(parsed.weeklyRatings)) setWeeklyRatings(parsed.weeklyRatings as WeeklyRatingRecord[])
    setFeedbackRead(isRecord(parsed.feedbackRead)
      ? Object.fromEntries(Object.entries(parsed.feedbackRead).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
      : {})
    if (Array.isArray(parsed.trainingNotes)) {
      setTrainingNotes(
        (parsed.trainingNotes as TrainingNote[]).map(item => ({
          ...item,
          status: item.status ?? 'completed'
        }))
      )
    }
    if (Array.isArray(parsed.calendarEvents)) {
      setCalendarEvents(parsed.calendarEvents as CalendarCustomEvent[])
    }
    if (Array.isArray(parsed.playerTrainingSurveys)) {
      setPlayerTrainingSurveys(parsed.playerTrainingSurveys as PlayerTrainingWeekSurvey[])
    }
    if (parsed.individualNorms && typeof parsed.individualNorms === 'object') {
      setIndividualNorms(parsed.individualNorms as IndividualNorms)
    }
    if (parsed.asymmetrySettings && typeof parsed.asymmetrySettings === 'object') {
      setAsymmetrySettings(parsed.asymmetrySettings as AsymmetrySettings)
    }
    if (typeof parsed.latePenaltyPerSession === 'number' && Number.isFinite(parsed.latePenaltyPerSession)) {
      setLatePenaltyPerSession(
        parsed.latePenaltyPerSession <= 2
          ? Math.round(parsed.latePenaltyPerSession * 10)
          : parsed.latePenaltyPerSession
      )
    }
    if (typeof parsed.prevRoundMatchId === 'string') {
      setPrevRoundMatchId(parsed.prevRoundMatchId)
    }
    if (typeof parsed.coachPin === 'string' && parsed.coachPin.trim()) {
      setCoachPin(parsed.coachPin.trim())
    }
  }

  async function pullFromCloud(silent = false) {
    const requestVersion = protectedChangesVersion.current
    if (!silent) setCloudStatus('loading')
    try {
      const result = await fetchState()
      if (requestVersion !== protectedChangesVersion.current) return
      if (result.authenticated === true && isRecord(result.payload)) {
        const role = result.role === 'coach' || result.role === 'player'
          ? result.role
          : null
        if (!role) throw new Error('Nieprawidłowa rola sesji.')
        cloudRevision.current = typeof result.payload.updatedAt === 'string' ? result.payload.updatedAt : null
        setServerSessionRole(role)
        setCoachAuthenticated(role === 'coach')
        if (role === 'player' && typeof result.athleteId === 'number') {
          setPendingPlayerLoginAthleteId(result.athleteId)
        } else {
          setPendingPlayerLoginAthleteId(null)
        }
        applyCloudPayload(result.payload, role === 'coach')
        sessionStateReady.current = true
        setCloudSessionReady(true)
      } else {
        const roster = Array.isArray(result.roster) ? result.roster : []
        setServerSessionRole(null)
        setCoachAuthenticated(false)
        setLoggedInAthleteId(null)
        setPendingPlayerLoginAthleteId(null)
        setCoachPin('')
        sessionStateReady.current = false
        setCloudSessionReady(false)
        cloudRevision.current = null
        applyCloudPayload({ athletes: roster })
      }
      isInitialCloudLoadDone.current = true
      setCloudStatus('synced')
      setCloudErrorMsg('')
    } catch (err) {
      if (requestVersion !== protectedChangesVersion.current) return
      setCloudStatus('error')
      setCloudErrorMsg(err instanceof Error ? err.message : 'Błąd połączenia z chmurą')
      isInitialCloudLoadDone.current = true
    }
  }

  useEffect(() => {
    pullFromCloudRef.current = pullFromCloud
  })

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void pullFromCloudRef.current?.()
    }, 0)
    const interval = window.setInterval(() => {
      if (sessionStateReady.current && cloudStatusRef.current === 'synced') void pullFromCloudRef.current?.(true)
    }, 30000)
    return () => {
      window.clearTimeout(initialLoad)
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    localStorage.removeItem('rudzik-football-coach-pin')
    localStorage.setItem(
      'rudzik-football-athletes',
      JSON.stringify(athletes.map(withoutAthletePin))
    )
  }, [athletes])

  useEffect(() => {
    submittedArrivalNames.current.clear()
    submittedDepartureIds.current.clear()
  }, [arrivals, departures])

  useEffect(() => {
    try {
      localStorage.setItem('rudzik-football-arrivals', JSON.stringify(arrivals))
      localStorage.setItem('rudzik-football-departures', JSON.stringify(departures))
      localStorage.setItem('rudzik-football-position-needs', JSON.stringify(positionNeeds))
    } catch (error) {
      console.error('Nie udało się zapisać transferów lokalnie.', error)
      showToast('Nie udało się zapisać transferów lokalnie. Sprawdź pamięć przeglądarki.', 'warning')
    }
  }, [arrivals, departures, positionNeeds])

  useEffect(() => {
    localStorage.setItem('rudzik-football-tests', JSON.stringify(tests))
  }, [tests])

  useEffect(() => {
    localStorage.setItem('rudzik-football-measurements', JSON.stringify(measurements.map(measurement => {
      const visible = { ...measurement }
      delete visible.playerComment
      delete visible.playerCommentUpdatedAt
      return visible
    })))
  }, [measurements])

  useEffect(() => {
    localStorage.setItem('rudzik-football-matches', JSON.stringify(redactHiddenLineupsForStorage(matches)))
  }, [matches])

  useEffect(() => {
    try {
      localStorage.setItem('rudzik-football-challenges', JSON.stringify(challenges))
    } catch {
      // ignore local storage quota
    }
  }, [challenges])

  useEffect(() => {
    localStorage.setItem('rudzik-football-season-goals', JSON.stringify(seasonGoals))
  }, [seasonGoals])

  useEffect(() => {
    if (loggedInAthleteId === null) {
      seasonGoalDraftLoadedFor.current = null
      return
    }
    if (cloudStatus === 'loading' || seasonGoalDraftLoadedFor.current === loggedInAthleteId) return

    const goal = seasonGoals.find(item => item.athleteId === loggedInAthleteId)
    setSeasonGoalDraft({
      goals: goal?.goals === undefined ? '' : String(goal.goals),
      assists: goal?.assists === undefined ? '' : String(goal.assists),
      matches: goal?.matches === undefined ? '' : String(goal.matches),
      minutes: goal?.minutes === undefined ? '' : String(goal.minutes),
      wins: goal?.wins === undefined ? '' : String(goal.wins),
      cleanSheets: goal?.cleanSheets === undefined ? '' : String(goal.cleanSheets)
    })
    seasonGoalDraftLoadedFor.current = loggedInAthleteId
  }, [cloudStatus, loggedInAthleteId, seasonGoals])

  useEffect(() => {
    localStorage.setItem('rudzik-football-weekly-ratings', JSON.stringify(weeklyRatings))
  }, [weeklyRatings])

  useEffect(() => {
    try {
      localStorage.setItem('rudzik-football-trainings', JSON.stringify(trainingNotes))
    } catch {
      // ignore local storage quota
    }
  }, [trainingNotes])

  useEffect(() => {
    localStorage.setItem('rudzik-football-calendar-events', JSON.stringify(calendarEvents))
  }, [calendarEvents])

  useEffect(() => {
    localStorage.setItem('rudzik-football-player-training-surveys', JSON.stringify(playerTrainingSurveys))
  }, [playerTrainingSurveys])

  useEffect(() => {
    localStorage.setItem('rudzik-football-individual-norms', JSON.stringify(individualNorms))
  }, [individualNorms])

  useEffect(() => {
    localStorage.setItem(
      'rudzik-football-asymmetry-settings',
      JSON.stringify(asymmetrySettings)
    )
  }, [asymmetrySettings])

  useEffect(() => {
    localStorage.setItem('rudzik-football-late-penalty', JSON.stringify(latePenaltyPerSession))
  }, [latePenaltyPerSession])

  useEffect(() => {
    localStorage.setItem('rudzik-football-prev-round-match-id', JSON.stringify(prevRoundMatchId))
  }, [prevRoundMatchId])

  useEffect(() => {
    if (
      !isInitialCloudLoadDone.current ||
      !sessionStateReady.current ||
      !cloudSessionReady ||
      serverSessionRole === null
    ) return
    if (skipNextCloudPush.current) {
      skipNextCloudPush.current = false
      return
    }

    setCloudStatus('saving')
    const timer = window.setTimeout(async () => {
      try {
        const payload: Record<string, unknown> = {
          version: 15,
          updatedAt: new Date().toISOString(),
          athletes,
          tests,
          measurements,
          matches,
          challenges,
          seasonGoals,
          weeklyRatings,
          trainingNotes,
          calendarEvents,
          playerTrainingSurveys,
          individualNorms,
          asymmetrySettings,
          latePenaltyPerSession,
          prevRoundMatchId
        }
        if (serverSessionRole === 'coach') {
          payload.coachPin = coachPin
          payload.arrivals = arrivals
          payload.departures = departures
          payload.positionNeeds = positionNeeds
          payload.feedbackRead = feedbackRead
        }

        const result = await saveState(payload, cloudRevision.current)
        if (typeof result.updatedAt !== 'string') throw new Error('Serwer nie zwrócił wersji zapisu.')
        cloudRevision.current = result.updatedAt
        cloudPushFailed.current = false
        setCloudStatus('synced')
        setCloudErrorMsg('')
      } catch (err) {
        cloudPushFailed.current = true
        setCloudStatus('error')
        setCloudErrorMsg(err instanceof Error ? err.message : 'Błąd zapisu do chmury')
        showToast(err instanceof Error ? `Błąd zapisu do chmury: ${err.message}` : 'Błąd zapisu do chmury.', 'warning')
      }
    }, 600)

    return () => window.clearTimeout(timer)
  }, [
    athletes,
    arrivals,
    departures,
    positionNeeds,
    tests,
    measurements,
    matches,
    challenges,
    seasonGoals,
    weeklyRatings,
    feedbackRead,
    trainingNotes,
    calendarEvents,
    playerTrainingSurveys,
    individualNorms,
    asymmetrySettings,
    latePenaltyPerSession,
    prevRoundMatchId,
    coachPin,
    cloudSessionReady,
    serverSessionRole,
    cloudRetry
  ])

  function getUnifiedCalendarItems(): UnifiedCalendarItem[] {
    const items: UnifiedCalendarItem[] = []

    matches.forEach(m => {
      const isPlanned = (m.status ?? 'completed') === 'planned'
      const timePrefix = m.time ? `${m.time} ` : ''
      items.push({
        uid: `match-${m.id}`,
        sourceType: 'match',
        sourceId: m.id,
        date: m.date,
        time: m.time ?? '',
        shortLabel: `${timePrefix}vs ${m.opponent}`,
        fullTitle: `${m.matchType === 'friendly' ? 'Sparing' : m.matchType === 'league' ? 'Mecz ligowy' : 'Mecz'}: vs ${m.opponent}${!isPlanned && m.result && m.result !== '—' ? ` (${m.result})` : ''}`,
        subtitle: isPlanned ? '⏳ Zaplanowany mecz' : `✓ Rozegrany (${m.result})`,
        description: m.description,
        status: m.status ?? 'completed',
        matchType: m.matchType,
        meetingTime: m.meetingTime,
        location: m.location
      })
    })

    trainingNotes.forEach(t => {
      const isPlanned = (t.status ?? 'completed') === 'planned'
      const timePrefix = t.time ? `${t.time} ` : ''
      items.push({
        uid: `train-${t.id}`,
        sourceType: 'training',
        sourceId: t.id,
        date: t.date,
        time: t.time ?? '',
        shortLabel: `${timePrefix}${t.title}`,
        fullTitle: `Trening: ${t.title}`,
        subtitle: t.descriptivePlan || (isPlanned ? '⏳ Zaplanowany trening' : '✓ Zakończony trening'),
        status: t.status ?? 'completed'
      })
    })

    calendarEvents.forEach(ev => {
      const timePrefix = ev.time ? `${ev.time} ` : ''
      items.push({
        uid: `cal-${ev.id}`,
        sourceType: ev.category,
        sourceId: ev.id,
        date: ev.date,
        time: ev.time ?? '',
        shortLabel: `${timePrefix}${ev.title}`,
        fullTitle: ev.title,
        subtitle: ev.description
      })
    })

    items.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    return items
  }

  const unifiedCalendarItems = getUnifiedCalendarItems()

  function addCalendarEventFromCoach() {
    if (!calSelectedDate) {
      showToast('Wybierz dzień w kalendarzu.', 'warning')
      return
    }
    if (!calNewTitle.trim()) {
      showToast(calNewType === 'match' ? 'Wpisz nazwę przeciwnika.' : 'Wpisz nazwę wydarzenia / treningu.', 'warning')
      return
    }

    const cleanTime = calNewTime.trim() || undefined
    const cleanTitle = calNewTitle.trim()
    const cleanDesc = calNewDesc.trim() || undefined

    if (calNewType === 'match') {
      const newMatch: MatchRecord = {
        id: Date.now(),
        date: calSelectedDate,
        time: cleanTime,
        meetingTime: calNewMeetingTime.trim() || undefined,
        location: calNewLocation.trim() || undefined,
        matchType: calNewMatchType,
        opponent: cleanTitle,
        result: '—',
        formation: '1-4-3-3',
        status: 'planned',
        description: cleanDesc,
        playerStats: activeAthletes.map(a => ({
          athleteId: a.id,
          role: 'bench',
          minutes: 0,
          goals: 0,
          assists: 0
        }))
      }
      protectedChangesVersion.current += 1
      skipNextCloudPush.current = false
      setMatches(current => [newMatch, ...current])
      showToast(`Dodano zaplanowany mecz „vs ${cleanTitle}” na ${calSelectedDate}! Widzą go już zawodnicy w kalendarzu, a skład na boisku możesz ustawić w zakładce Mecze.`)
    } else if (calNewType === 'training') {
      const newTraining: TrainingNote = {
        id: Date.now(),
        date: calSelectedDate,
        time: cleanTime,
        title: cleanTitle,
        status: 'planned',
        descriptivePlan: cleanDesc,
        attendance: activeAthletes.map(a => ({
          athleteId: a.id,
          present: false
        }))
      }
      setTrainingNotes(current => [newTraining, ...current])
      showToast(`Dodano trening „${cleanTitle}” na ${calSelectedDate}! Od razu pojawił się w kalendarzu oraz w zakładce Treningi.`)
    } else {
      const newEv: CalendarCustomEvent = {
        id: Date.now(),
        date: calSelectedDate,
        time: cleanTime,
        title: cleanTitle,
        category: calNewType,
        description: cleanDesc
      }
      setCalendarEvents(current => [...current, newEv])
      showToast(`Dodano wydarzenie „${cleanTitle}” na ${calSelectedDate}!`)
    }

    setCalNewTitle('')
    setCalNewDesc('')
  }

  function deleteCustomCalendarEvent(id: number) {
    if (window.confirm('Usunąć to wydarzenie z kalendarza?')) {
      setCalendarEvents(current => current.filter(ev => ev.id !== id))
    }
  }

  function changeCalendarMonth(delta: number) {
    setCalMonthDate(prev => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  function jumpCalendarToToday() {
    const now = new Date()
    setCalMonthDate({ year: now.getFullYear(), month: now.getMonth() })
    setCalSelectedDate(now.toLocaleDateString('en-CA'))
  }

  const resolvedPrevRoundMatch: MatchRecord | null = (() => {
    if (matches.length === 0) return null
    if (prevRoundMatchId) {
      const found = matches.find(
        m => m.id === Number(prevRoundMatchId) && !isRoundSummaryMatch(m)
      )
      if (found) return found
    }
    const completed = matches.filter(
      m => (m.status ?? 'completed') === 'completed' && !isRoundSummaryMatch(m)
    )
    const pool = completed.length > 0 ? completed : matches.filter(m => !isRoundSummaryMatch(m))
    const sortedByVolume = [...pool].sort((a, b) => {
      const minA = a.playerStats.reduce((s, p) => s + (p.minutes ?? 0), 0)
      const minB = b.playerStats.reduce((s, p) => s + (p.minutes ?? 0), 0)
      return minB - minA || a.date.localeCompare(b.date)
    })
    return sortedByVolume[0] ?? null
  })()

  function getPreviousRoundFormForAthlete(athlete: Athlete): {
    score: number | null
    minutes: number
    goals: number
    assists: number
    cleanSheet: boolean
  } {
    if (!resolvedPrevRoundMatch) {
      return { score: null, minutes: 0, goals: 0, assists: 0, cleanSheet: false }
    }
    const stat = resolvedPrevRoundMatch.playerStats.find(ps => ps.athleteId === athlete.id)
    if (!stat) {
      return { score: null, minutes: 0, goals: 0, assists: 0, cleanSheet: false }
    }

    const mins = stat.minutes ?? 0
    const isDefOrGk = athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'
    const approxGames = Math.max(1, Math.round(mins / 75))

    let pts = 50
    pts += Math.min(14, Math.round(mins / 45))
    pts += stat.goals * (isDefOrGk ? 7 : 5)
    pts += stat.assists * (isDefOrGk ? 6 : 4)

    if (stat.cleanSheet && isDefOrGk) {
      pts += Math.min(14, 7 + approxGames * 2)
    }

    if (typeof stat.coachMatchGameRating === 'number') {
      pts += Math.round((stat.coachMatchGameRating - 6) * 2.5)
    }
    if (typeof stat.coachMatchEngagementRating === 'number') {
      pts += Math.round((stat.coachMatchEngagementRating - 6) * 2)
    }
    if (typeof stat.coachMatchBeyondScaleBonus === 'number' && stat.coachMatchBeyondScaleBonus > 0) {
      pts += Math.round(stat.coachMatchBeyondScaleBonus * 3)
    }

    const finalPts = Math.round(Math.min(100, Math.max(30, pts)))
    return {
      score: finalPts,
      minutes: mins,
      goals: stat.goals,
      assists: stat.assists,
      cleanSheet: Boolean(stat.cleanSheet)
    }
  }

  function getAutoTrainingWeekStats(athleteId: number, wStart: string, wEnd: string) {
    const weekSessions = trainingNotes
      .filter(t => t.date >= wStart && t.date <= wEnd)
      .sort((a, b) => a.date.localeCompare(b.date))
    const completedSessions = weekSessions.filter(t => (t.status ?? 'completed') === 'completed')

    if (weekSessions.length === 0) {
      return {
        hasAutoData: false,
        autoPlanned: 0,
        autoAttended: 0,
        autoLateCount: 0,
        autoWinsCount: 0,
        autoAvgCoachEngagement: null as number | null,
        playerSelfAvgEngagement: null as number | null,
        playerSelfRatedCount: 0,
        playerSessionNotes: [] as Array<{ title: string; date: string; note: string; engagement?: number }>
      }
    }

    let attendedCount = 0
    let lateCount = 0
    let winsCount = 0
    const coachEngScores: number[] = []
    const playerSelfEngScores: number[] = []
    const playerSessionNotes: Array<{ title: string; date: string; note: string; engagement?: number }> = []

    completedSessions.forEach(session => {
      const rec = session.attendance?.find(a => a.athleteId === athleteId)
      if (rec?.present) {
        attendedCount += 1
        if (rec.late) {
          lateCount += 1
        }
        if (session.winningTeamEnabled && rec.winner) {
          winsCount += 1
        }
        if (typeof rec.coachEngagement === 'number' && Number.isFinite(rec.coachEngagement)) {
          coachEngScores.push(rec.coachEngagement)
        }
      }
      if (rec && typeof rec.playerSelfEngagement === 'number' && Number.isFinite(rec.playerSelfEngagement)) {
        playerSelfEngScores.push(rec.playerSelfEngagement)
      }
      if (rec && (rec.playerSelfNote || typeof rec.playerSelfEngagement === 'number')) {
        playerSessionNotes.push({
          title: session.title,
          date: session.date,
          note: rec.playerSelfNote ?? '',
          engagement: rec.playerSelfEngagement
        })
      }
    })

    const avgCoachEng =
      coachEngScores.length > 0
        ? Math.round(coachEngScores.reduce((a, b) => a + b, 0) / coachEngScores.length)
        : null

    const avgPlayerSelfEng =
      playerSelfEngScores.length > 0
        ? Number((playerSelfEngScores.reduce((a, b) => a + b, 0) / playerSelfEngScores.length).toFixed(1))
        : null

    return {
      hasAutoData: completedSessions.length > 0,
      autoPlanned: weekSessions.length,
      autoAttended: attendedCount,
      autoLateCount: lateCount,
      autoWinsCount: winsCount,
      autoAvgCoachEngagement: avgCoachEng,
      playerSelfAvgEngagement: avgPlayerSelfEng,
      playerSelfRatedCount: playerSelfEngScores.length,
      playerSessionNotes
    }
  }

  const weekTrainingSessionsCount = trainingNotes.filter(
    t => t.date >= weekStartInput && t.date <= weekEndInput
  ).length

  const weekCompletedMatchesCount = matches.filter(
    m =>
      (m.status ?? 'completed') === 'completed' &&
      !isRoundSummaryMatch(m) &&
      m.date >= weekStartInput &&
      m.date <= weekEndInput
  ).length

  const effectiveWinterMode =
    weekForceWinterMode !== null ? weekForceWinterMode : weekCompletedMatchesCount === 0

  const effectiveWeekPlannedSessions =
    weekManualPlannedSessions !== null
      ? weekManualPlannedSessions
      : weekTrainingSessionsCount > 0
        ? weekTrainingSessionsCount
        : 1

  function setAthleteAttendedSessions(athleteId: number, value: number) {
    const clamped = Math.max(0, Math.min(effectiveWeekPlannedSessions, Math.floor(value)))
    setWeekDraftAttended(prev => ({
      ...prev,
      [athleteId]: clamped
    }))
  }

  function incrementAllAthletesAttendance(delta: number) {
    setWeekDraftAttended(prev => {
      const next = { ...prev }
      athletes.forEach(a => {
        const auto = getAutoTrainingWeekStats(a.id, weekStartInput, weekEndInput)
        const baseVal =
          prev[a.id] !== undefined
            ? prev[a.id]
            : auto.hasAutoData
              ? auto.autoAttended
              : 0
        const currentVal = Math.min(baseVal, effectiveWeekPlannedSessions)
        next[a.id] = Math.max(0, Math.min(effectiveWeekPlannedSessions, currentVal + delta))
      })
      return next
    })
  }

  function setAllAthletesFullAttendance() {
    setWeekDraftAttended(() => {
      const next: Record<number, number> = {}
      athletes.forEach(a => {
        next[a.id] = effectiveWeekPlannedSessions
      })
      return next
    })
  }

  function calculateLiveWeeklyRating(
    athlete: Athlete,
    wStart: string,
    wEnd: string
  ): WeeklyPlayerRating {
    const base = 50

    const autoStats = getAutoTrainingWeekStats(athlete.id, wStart, wEnd)
    const planned = Math.max(1, Math.floor(effectiveWeekPlannedSessions) || 1)
    const rawAttended =
      weekDraftAttended[athlete.id] !== undefined
        ? weekDraftAttended[athlete.id]
        : autoStats.hasAutoData
          ? autoStats.autoAttended
          : 0
    const attended = Math.max(0, Math.min(planned, rawAttended))
    const ratio = attended / planned

    const maxAttBonus = effectiveWinterMode ? 22 : 15
    const minAttPenalty = -12
    const attendancePts = Math.round(minAttPenalty + ratio * (maxAttBonus - minAttPenalty))

    const rawLate =
      weekDraftLateCount[athlete.id] !== undefined
        ? weekDraftLateCount[athlete.id]
        : autoStats.autoLateCount
    const lateCount = Math.max(0, Math.min(attended, Math.floor(rawLate)))
    const latePts = Math.round(-lateCount * latePenaltyPerSession)

    const rawWins =
      weekDraftWinsCount[athlete.id] !== undefined
        ? weekDraftWinsCount[athlete.id]
        : autoStats.autoWinsCount
    const winsCount = Math.max(0, Math.min(attended, Math.floor(rawWins)))
    const winPtsPerSession = effectiveWinterMode ? 5 : 4
    const winPts = winsCount * winPtsPerSession

    const isDefenderOrGk = athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'
    let matchPts = 0
    let matchBeyondSum = 0

    matches.forEach(m => {
      if (
        (m.status ?? 'completed') === 'completed' &&
        !isRoundSummaryMatch(m) &&
        m.date >= wStart &&
        m.date <= wEnd
      ) {
        const stat = m.playerStats.find(ps => ps.athleteId === athlete.id)
        if (stat) {
          matchPts += 3
          matchPts += stat.goals * (isDefenderOrGk ? 8 : 6)
          matchPts += stat.assists * (isDefenderOrGk ? 6 : 5)
          if (stat.cleanSheet && isDefenderOrGk) {
            matchPts += 7
          }
          if (typeof stat.coachMatchBeyondScaleBonus === 'number' && stat.coachMatchBeyondScaleBonus > 0) {
            matchBeyondSum += Math.round(stat.coachMatchBeyondScaleBonus * 3)
          }
        }
      }
    })

    let challengePts = 0
    challenges.forEach(ch => {
      const overlapsWeek = ch.startDate <= wEnd && ch.endDate >= wStart
      if (!overlapsWeek) return

      const entry = ch.entries.find(e => e.athleteId === athlete.id)
      if (entry) {
        challengePts += effectiveWinterMode ? 6 : 4
        if (ch.mode === 'metric') {
          const ranking = getChallengeRankingRows(ch)
          const row = ranking.find(r => r.athleteId === athlete.id)
          if (row && row.place <= 3) {
            challengePts += 2
          }
        }
      }
    })

    const gameScore = weekDraftGameScore[athlete.id] ?? 6
    const engagementScore =
      weekDraftEngagementScore[athlete.id] !== undefined
        ? weekDraftEngagementScore[athlete.id]
        : autoStats.autoAvgCoachEngagement !== null
          ? autoStats.autoAvgCoachEngagement
          : 7
    const combinedSkillEngAvg = (gameScore + engagementScore) / 2
    const skillMultiplier = effectiveWinterMode ? 3.5 : 2.5
    const surveyPts = Math.round((combinedSkillEngAvg - 6) * skillMultiplier)

    const coachPts = Math.round(weekDraftCoachAdj[athlete.id] ?? 0)
    const weekBeyondBonus = Math.round(weekDraftBeyondBonus[athlete.id] ?? 0)
    const totalBeyondBonus = weekBeyondBonus + matchBeyondSum

    const rawTotal =
      base + attendancePts + latePts + winPts + matchPts + challengePts + surveyPts + coachPts + totalBeyondBonus
    const clampedScore = Math.round(Math.min(100, Math.max(0, rawTotal)))

    return {
      athleteId: athlete.id,
      plannedSessions: planned,
      attendedSessions: attended,
      lateCount,
      latePenaltyPts: latePts,
      trainingWinsCount: winsCount,
      trainingWinsPts: winPts,
      winterMode: effectiveWinterMode,
      gameScore,
      engagementScore,
      beyondScaleBonus: totalBeyondBonus,
      coachAdjustment: coachPts,
      finalRating: clampedScore,
      displayRating: clampedScore,
      breakdown: {
        base,
        attendancePts,
        latePts,
        winPts,
        matchPts,
        challengePts,
        surveyPts,
        coachPts
      },
      privateFeedback: (weekDraftFeedback[athlete.id] ?? '').trim() || undefined
    }
  }

  function getOverallPlayerRatings() {
    const rows = athletes
      .map(athlete => {
        const playerEntries = weeklyRatings
          .map(w => {
            const en = w.entries.find(e => e.athleteId === athlete.id)
            if (!en) return null
            const rawVal =
              typeof en.displayRating === 'number'
                ? en.displayRating
                : en.finalRating + (en.beyondScaleBonus ?? 0)
            const scoreForAvg = normalizeFormScore(rawVal)
            return {
              ...en,
              scoreForAvg,
              weekStart: w.weekStart,
              label: w.label
            }
          })
          .filter((e): e is NonNullable<typeof e> => e !== null)

        const prevRound = getPreviousRoundFormForAthlete(athlete)

        if (playerEntries.length === 0 && prevRound.score === null) return null

        const avgRating =
          playerEntries.length > 0
            ? Math.round(
                playerEntries.reduce((sum, e) => sum + e.scoreForAvg, 0) / playerEntries.length
              )
            : (prevRound.score ?? 50)

        const bestRating =
          playerEntries.length > 0
            ? Math.max(...playerEntries.map(e => e.scoreForAvg))
            : (prevRound.score ?? 50)

        const totalAttended = playerEntries.reduce((sum, e) => sum + (e.attendedSessions ?? 0), 0)
        const totalPlanned = playerEntries.reduce((sum, e) => sum + (e.plannedSessions ?? 1), 0)
        const attendancePct = totalPlanned > 0 ? Math.round((totalAttended / totalPlanned) * 100) : 0
        const latestWeek = playerEntries[0] ?? null

        return {
          athleteId: athlete.id,
          athleteName: athlete.name,
          position: athlete.position,
          weeksCount: playerEntries.length,
          overallRating: avgRating,
          lastWeekRating: latestWeek ? latestWeek.scoreForAvg : null,
          lastWeekLabel: latestWeek ? latestWeek.label : 'Brak zapisanego tygodnia',
          prevRoundScore: prevRound.score,
          bestRating,
          totalAttended,
          totalPlanned,
          attendancePct
        }
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)

    rows.sort(
      (a, b) =>
        b.overallRating - a.overallRating ||
        b.attendancePct - a.attendancePct ||
        a.athleteName.localeCompare(b.athleteName, 'pl')
    )

    const overallGroupAverage =
      rows.length > 0
        ? Math.round(rows.reduce((sum, r) => sum + r.overallRating, 0) / rows.length)
        : null

    return {
      rows: rows.map((r, idx) => ({ ...r, place: idx + 1 })),
      overallGroupAverage
    }
  }

  function saveWeeklyRatingRecord() {
    if (!weekStartInput || !weekEndInput) {
      showToast('Wybierz datę początku i końca tygodnia.', 'warning')
      return
    }
    if (activeAthletes.length === 0) {
      showToast('Najpierw dodaj zawodników w zakładce Zawodnicy.', 'warning')
      return
    }

    const entries = activeAthletes.map(a =>
      calculateLiveWeeklyRating(a, weekStartInput, weekEndInput)
    )
    const groupAverage =
      entries.length > 0
        ? Math.round(
            entries.reduce(
              (sum, item) => sum + (item.displayRating ?? item.finalRating),
              0
            ) / entries.length
          )
        : 50

    const label =
      weekLabelInput.trim() || `Tydzień: ${weekStartInput} – ${weekEndInput}`

    setWeeklyRatings(current => {
      const previous = current.find(
        w => w.weekStart === weekStartInput && w.weekEnd === weekEndInput
      )
      const filtered = current.filter(
        w => !(w.weekStart === weekStartInput && w.weekEnd === weekEndInput)
      )
      return [
        {
          id: Date.now(),
          weekStart: weekStartInput,
          weekEnd: weekEndInput,
          label,
          plannedSessions: effectiveWeekPlannedSessions,
          groupAverage,
          entries: [
            ...entries,
            ...(previous?.entries.filter(entry =>
              !activeAthletes.some(athlete => athlete.id === entry.athleteId)
            ) ?? [])
          ],
          updatedAt: new Date().toLocaleDateString('en-CA')
        },
        ...filtered
      ].sort((a, b) => b.weekStart.localeCompare(a.weekStart))
    })

    showToast(
      `Stan tygodnia zapisany! Średnia Forma Grupy w tym tygodniu: ${groupAverage} pkt.`
    )
  }

  function loadWeekIntoDraft(record: WeeklyRatingRecord) {
    setWeekStartInput(record.weekStart)
    setWeekEndInput(record.weekEnd)
    setWeekManualPlannedSessions(record.plannedSessions || 1)
    setWeekLabelInput(record.label)
    const attMap: Record<number, number> = {}
    const lateMap: Record<number, number> = {}
    const winsMap: Record<number, number> = {}
    const gameMap: Record<number, number> = {}
    const engMap: Record<number, number> = {}
    const bonusMap: Record<number, number> = {}
    const adjMap: Record<number, number> = {}
    const fbMap: Record<number, string> = {}

    record.entries.forEach(en => {
      attMap[en.athleteId] = en.attendedSessions ?? 0
      lateMap[en.athleteId] = en.lateCount ?? 0
      winsMap[en.athleteId] = en.trainingWinsCount ?? 0
      gameMap[en.athleteId] = en.gameScore ?? 6
      engMap[en.athleteId] = en.engagementScore ?? 7
      bonusMap[en.athleteId] = en.beyondScaleBonus ?? 0
      adjMap[en.athleteId] = en.coachAdjustment
      fbMap[en.athleteId] = en.privateFeedback ?? ''
    })

    setWeekDraftAttended(attMap)
    setWeekDraftLateCount(lateMap)
    setWeekDraftWinsCount(winsMap)
    setWeekDraftGameScore(gameMap)
    setWeekDraftEngagementScore(engMap)
    setWeekDraftBeyondBonus(bonusMap)
    setWeekDraftCoachAdj(adjMap)
    setWeekDraftFeedback(fbMap)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function deleteWeeklyRatingRecord(id: number) {
    if (window.confirm('Czy na pewno chcesz usunąć ten zapisany tydzień z historii formy?')) {
      setWeeklyRatings(current => current.filter(w => w.id !== id))
    }
  }

  function exportBackupFile() {
    const backupData = {
      version: 14,
      app: CLOUD_ROW_ID,
      exportedAt: new Date().toISOString(),
      athletes,
      tests,
      measurements,
      matches,
      challenges,
      weeklyRatings,
      feedbackRead,
      trainingNotes,
      calendarEvents,
      playerTrainingSurveys,
      individualNorms,
      asymmetrySettings,
      latePenaltyPerSession,
      prevRoundMatchId,
      coachPin
    }

    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: 'application/json'
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${CLOUD_ROW_ID}-kopia-${new Date().toLocaleDateString('en-CA')}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  function importBackupFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Nieprawidłowy format pliku.')
        }

        if (
          !window.confirm(
            'Wczytanie kopii zapasowej zastąpi obecne dane danymi z pliku i zsynchronizuje je z chmurą. Kontynuować?'
          )
        ) {
          return
        }

        applyCloudPayload(parsed as Record<string, unknown>)
        showToast('Kopia zapasowa została wczytana.')
      } catch {
        showToast('Nie udało się odczytać pliku kopii zapasowej. Upewnij się, że wybierasz prawidłowy plik .json.', 'warning')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function createChallenge() {
    if (!chTitle.trim()) {
      showToast('Wpisz nazwę wyzwania.', 'warning')
      return
    }
    if (!chStartDate || !chEndDate) {
      showToast('Wybierz datę rozpoczęcia i zakończenia wyzwania.', 'warning')
      return
    }
    if (chMode === 'metric' && !chUnit.trim()) {
      showToast('Wpisz jednostkę pomiaru (np. min, sek, km, podbicia).', 'warning')
      return
    }

    const newChallenge: Challenge = {
      id: Date.now(),
      title: chTitle.trim(),
      description: chDescription.trim() || undefined,
      startDate: chStartDate,
      endDate: chEndDate,
      mode: chMode,
      unit: chMode === 'metric' ? chUnit.trim() : undefined,
      direction: chMode === 'metric' ? chDirection : undefined,
      requirePhoto: chRequirePhoto,
      active: true,
      entries: []
    }

    setChallenges(current => [newChallenge, ...current])
    setChTitle('')
    setChDescription('')
    showToast('Wyzwanie zostało opublikowane!')
  }

  function toggleChallengeActive(id: number) {
    setChallenges(current =>
      current.map(ch => (ch.id === id ? { ...ch, active: !ch.active } : ch))
    )
    showToast('Status wyzwania został zmieniony.')
  }

  function deleteChallenge(id: number) {
    if (window.confirm('Czy na pewno chcesz usunąć to wyzwanie i wszystkie zgłoszenia zawodników?')) {
      setChallenges(current => current.filter(ch => ch.id !== id))
    }
  }

  function saveCoachChallengeEntry(challenge: Challenge) {
    const aId = Number(coachChEntryAthleteId[challenge.id] ?? '')
    if (!aId) {
      showToast('Wybierz zawodnika z listy.', 'warning')
      return
    }

    let numericVal: number | undefined = undefined
    if (challenge.mode === 'metric') {
      const raw = (coachChEntryValue[challenge.id] ?? '').replace(',', '.')
      numericVal = Number(raw)
      if (!Number.isFinite(numericVal) || numericVal <= 0) {
        showToast('Wpisz prawidłowy wynik liczbowy.', 'warning')
        return
      }
    }

    setChallenges(current =>
      current.map(ch => {
        if (ch.id !== challenge.id) return ch
        const existing = ch.entries.find(e => e.athleteId === aId)
        const newEntry: ChallengeEntry = {
          athleteId: aId,
          value: numericVal,
          completed: true,
          proofImage: existing?.proofImage,
          note: existing?.note,
          submittedAt: new Date().toLocaleDateString('en-CA')
        }
        const filtered = ch.entries.filter(e => e.athleteId !== aId)
        return {
          ...ch,
          entries: [...filtered, newEntry]
        }
      })
    )

    setCoachChEntryAthleteId(prev => ({ ...prev, [challenge.id]: '' }))
    setCoachChEntryValue(prev => ({ ...prev, [challenge.id]: '' }))
    showToast('Wynik wyzwania został zapisany.')
  }

  function toggleCompletionByCoach(challengeId: number, athleteId: number) {
    setChallenges(current =>
      current.map(ch => {
        if (ch.id !== challengeId) return ch
        const exists = ch.entries.find(e => e.athleteId === athleteId)
        if (exists) {
          return {
            ...ch,
            entries: ch.entries.filter(e => e.athleteId !== athleteId)
          }
        }
        return {
          ...ch,
          entries: [
            ...ch.entries,
            {
              athleteId,
              completed: true,
              submittedAt: new Date().toLocaleDateString('en-CA')
            }
          ]
        }
      })
    )
    showToast('Zgłoszenie do wyzwania zostało zaktualizowane.')
  }

  function removeChallengeEntry(challengeId: number, athleteId: number) {
    if (window.confirm('Usunąć wpis tego zawodnika z wyzwania?')) {
      setChallenges(current =>
        current.map(ch =>
          ch.id === challengeId
            ? { ...ch, entries: ch.entries.filter(e => e.athleteId !== athleteId) }
            : ch
        )
      )
    }
  }

  function getChallengeRankingRows(challenge: Challenge): RankingRow[] {
    if (challenge.mode !== 'metric') return []

    const validEntries = challenge.entries.filter(
      e => typeof e.value === 'number' && Number.isFinite(e.value)
    )

    const mapped = validEntries.flatMap(entry => {
      const athlete = athletes.find(a => a.id === entry.athleteId)
      if (!athlete || entry.value === undefined) return []
      return [{
        athleteId: athlete.id,
        athleteName: athlete.name,
        value: entry.value,
        proofImage: entry.proofImage,
        note: entry.note
      }]
    })

    const lowerIsBetter = challenge.direction === 'lower'
    mapped.sort((a, b) => {
      const diff = lowerIsBetter ? a.value - b.value : b.value - a.value
      return diff || a.athleteName.localeCompare(b.athleteName, 'pl')
    })

    return mapped.map((row, idx) => ({
      ...row,
      place: idx + 1,
      gap: idx === 0 ? null : Math.abs(mapped[idx - 1].value - row.value)
    }))
  }

  function generateBatchWeekTrainings() {
    if (!batchWeekMonday) {
      showToast('Wybierz datę początku tygodnia.', 'warning')
      return
    }
    const count = Math.max(1, Math.min(10, Math.floor(batchTrainingsCount) || 1))
    const { weekStart } = getWeekRangeForDate(batchWeekMonday)

    const dayOffsetsByCount: Record<number, number[]> = {
      1: [2],
      2: [1, 3],
      3: [0, 2, 4],
      4: [0, 1, 3, 4],
      5: [0, 1, 2, 3, 4],
      6: [0, 1, 2, 3, 4, 5],
      7: [0, 1, 2, 3, 4, 5, 6]
    }
    const offsets =
      dayOffsetsByCount[count] ??
      Array.from({ length: count }, (_, idx) => Math.min(6, idx))

    const baseId = Date.now()
    const createdSessions: TrainingNote[] = offsets.map((offset, idx) => ({
      id: baseId + idx + 1,
      date: addDaysToDate(weekStart, offset),
      time: '18:30',
      title: `Trening #${idx + 1} (wpisz temat)`,
      status: 'planned',
      attendance: activeAthletes.map(a => ({
        athleteId: a.id,
        present: false
      }))
    }))

    setTrainingNotes(current =>
      [...createdSessions, ...current].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    )
    setWeekStartInput(weekStart)
    setWeekEndInput(addDaysToDate(weekStart, 6))
    setWeekManualPlannedSessions(null)
    showToast(`Wygenerowano ${count} gotowe jednostki treningowe w tym tygodniu!`)
  }

  function updateTrainingInlineField(id: number, field: 'title' | 'date', value: string) {
    setTrainingNotes(current =>
      current.map(item => (item.id === id ? { ...item, [field]: value } : item))
    )
    showToast('Zmiany treningu zostały zapisane.')
  }

  function toggleTrainingAthletePresent(athleteId: number, present: boolean) {
    setTrainingDraftAttendance(prev => ({
      ...prev,
      [athleteId]: {
        present,
        late: present ? (prev[athleteId]?.late ?? false) : false,
        winner: present ? (prev[athleteId]?.winner ?? false) : false,
        coachEngagement: prev[athleteId]?.coachEngagement ?? 8
      }
    }))
  }

  function toggleTrainingAthleteLate(athleteId: number, late: boolean) {
    setTrainingDraftAttendance(prev => ({
      ...prev,
      [athleteId]: {
        present: true,
        late,
        winner: prev[athleteId]?.winner ?? false,
        coachEngagement: prev[athleteId]?.coachEngagement ?? 8
      }
    }))
  }

  function toggleTrainingAthleteWinner(athleteId: number, winner: boolean) {
    setTrainingDraftAttendance(prev => ({
      ...prev,
      [athleteId]: {
        present: true,
        late: prev[athleteId]?.late ?? false,
        winner,
        coachEngagement: prev[athleteId]?.coachEngagement ?? 8
      }
    }))
  }

  function setTrainingAthleteEngagement(athleteId: number, rating: number) {
    const clamped = Math.min(10, Math.max(1, Math.floor(rating) || 1))
    setTrainingDraftAttendance(prev => ({
      ...prev,
      [athleteId]: {
        present: true,
        late: prev[athleteId]?.late ?? false,
        winner: prev[athleteId]?.winner ?? false,
        coachEngagement: clamped
      }
    }))
  }

  function setAllTrainingAthletesPresent(present: boolean) {
    setTrainingDraftAttendance(prev => {
      const next: typeof prev = {}
      athletes.forEach(a => {
        next[a.id] = {
          present,
          late: present ? (prev[a.id]?.late ?? false) : false,
          winner: present ? (prev[a.id]?.winner ?? false) : false,
          coachEngagement: prev[a.id]?.coachEngagement ?? 8
        }
      })
      return next
    })
  }

  function setAllTrainingAthletesEngagement(rating: number) {
    setTrainingDraftAttendance(prev => {
      const next: typeof prev = {}
      athletes.forEach(a => {
        const wasPresent = prev[a.id]?.present ?? true
        next[a.id] = {
          present: wasPresent,
          late: wasPresent ? (prev[a.id]?.late ?? false) : false,
          winner: wasPresent ? (prev[a.id]?.winner ?? false) : false,
          coachEngagement: rating
        }
      })
      return next
    })
  }

  function resetTrainingForm() {
    setTrainingTitle('')
    setTrainingTime('18:30')
    setTrainingStatus('planned')
    setTrainingIntro('')
    setTrainingMain('')
    setTrainingClosing('')
    setTrainingDescriptive('')
    setTrainingImages([])
    setTrainingRating(8)
    setTrainingComment('')
    setTrainingWinningEnabled(false)
    setTrainingWinningLabel('')
    setTrainingDraftAttendance({})
    setEditingTrainingId(null)
  }

  async function handleTrainingImagesUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return

    const compressedList: string[] = []
    for (let i = 0; i < files.length; i++) {
      try {
        const base64 = await compressImageFile(files[i])
        compressedList.push(base64)
      } catch {
        showToast(`Nie udało się wczytać pliku: ${files[i].name}`, 'warning')
      }
    }

    setTrainingImages(current => [...current, ...compressedList])
    e.target.value = ''
  }

  function removeDraftTrainingImage(index: number) {
    setTrainingImages(current => current.filter((_, idx) => idx !== index))
  }

  function saveTrainingNote(forceStatus?: 'planned' | 'completed') {
    if (!trainingDate) {
      showToast('Wybierz datę treningu.', 'warning')
      return
    }
    if (!trainingTitle.trim()) {
      showToast('Wpisz nazwę lub temat treningu.', 'warning')
      return
    }

    const finalStatus = forceStatus ?? trainingStatus

    const existingSession =
      editingTrainingId !== null
        ? trainingNotes.find(t => t.id === editingTrainingId)
        : undefined

    const attendanceList: TrainingPlayerAttendance[] = activeAthletes.map(a => {
      const draft = trainingDraftAttendance[a.id]
      const prevRec = existingSession?.attendance?.find(rec => rec.athleteId === a.id)
      const present = draft ? draft.present : Boolean(prevRec?.present)
      const late = finalStatus === 'completed' && present ? Boolean(draft?.late) : false
      const winner =
        finalStatus === 'completed' && trainingWinningEnabled && present
          ? Boolean(draft?.winner)
          : false
      return {
        athleteId: a.id,
        present,
        late: late || undefined,
        winner: winner || undefined,
        coachEngagement:
          finalStatus === 'completed' && present
            ? (draft?.coachEngagement ?? prevRec?.coachEngagement ?? 8)
            : undefined,
        playerDeclared: prevRec?.playerDeclared,
        playerSelfEngagement: prevRec?.playerSelfEngagement,
        playerSelfNote: prevRec?.playerSelfNote
      }
    })

    if (existingSession?.attendance) {
      attendanceList.push(...existingSession.attendance.filter(record =>
        !activeAthletes.some(athlete => athlete.id === record.athleteId)
      ))
    }

    const payload: Omit<TrainingNote, 'id'> = {
      date: trainingDate,
      time: trainingTime.trim() || undefined,
      title: trainingTitle.trim(),
      status: finalStatus,
      introPart: trainingIntro.trim() || undefined,
      mainPart: trainingMain.trim() || undefined,
      closingPart: trainingClosing.trim() || undefined,
      descriptivePlan: trainingDescriptive.trim() || undefined,
      images: trainingImages.length > 0 ? trainingImages : undefined,
      rating: finalStatus === 'completed' ? trainingRating : undefined,
      comment: trainingComment.trim() || undefined,
      winningTeamEnabled: finalStatus === 'completed' && trainingWinningEnabled ? true : undefined,
      winningTeamLabel:
        finalStatus === 'completed' && trainingWinningEnabled && trainingWinningLabel.trim()
          ? trainingWinningLabel.trim()
          : undefined,
      attendance: attendanceList.length > 0 ? attendanceList : undefined
    }

    if (editingTrainingId !== null) {
      setTrainingNotes(current =>
        current.map(item =>
          item.id === editingTrainingId ? { id: item.id, ...payload } : item
        )
      )
    } else {
      setTrainingNotes(current => [
        {
          id: Date.now(),
          ...payload
        },
        ...current
      ])
    }

    setWeekManualPlannedSessions(null)
    setWeekDraftAttended({})
    setWeekDraftLateCount({})
    setWeekDraftWinsCount({})
    setWeekDraftEngagementScore({})
    resetTrainingForm()
    setTrainingCoachTab('list')
    showToast('Trening został zapisany.')
  }

  function startEditTrainingNote(item: TrainingNote, openAsCompleted = false) {
    setTrainingCoachTab('manage')
    setEditingTrainingId(item.id)
    setTrainingDate(item.date)
    setTrainingTime(item.time ?? '18:30')
    setTrainingTitle(item.title)
    setTrainingStatus(openAsCompleted ? 'completed' : (item.status ?? 'completed'))
    setTrainingIntro(item.introPart ?? '')
    setTrainingMain(item.mainPart ?? '')
    setTrainingClosing(item.closingPart ?? '')
    setTrainingDescriptive(item.descriptivePlan ?? '')
    setTrainingImages(item.images ?? [])
    setTrainingRating(item.rating ?? 8)
    setTrainingComment(item.comment ?? '')
    setTrainingWinningEnabled(Boolean(item.winningTeamEnabled))
    setTrainingWinningLabel(item.winningTeamLabel ?? '')

    const attMap: Record<number, { present: boolean; late: boolean; winner: boolean; coachEngagement: number }> = {}
    if (Array.isArray(item.attendance)) {
      item.attendance.forEach(rec => {
        attMap[rec.athleteId] = {
          present: rec.present,
          late: Boolean(rec.late),
          winner: Boolean(rec.winner),
          coachEngagement: rec.coachEngagement ?? 8
        }
      })
    }
    setTrainingDraftAttendance(attMap)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function deleteTrainingNote(id: number) {
    if (window.confirm('Czy na pewno chcesz usunąć ten wpis treningowy?')) {
      setTrainingNotes(current => current.filter(item => item.id !== id))
      if (editingTrainingId === id) resetTrainingForm()
    }
  }

  function setPlayerTrainingSessionPresence(trainingId: number, status: 'yes' | 'no') {
    if (!loggedInAthleteId) return

    setTrainingNotes(current =>
      current.map(session => {
        if (session.id !== trainingId) return session
        const currentList: TrainingPlayerAttendance[] =
          Array.isArray(session.attendance) && session.attendance.length > 0
            ? [...session.attendance]
            : athletes.map(a => ({
                athleteId: a.id,
                present: false
              }))

        const idx = currentList.findIndex(r => r.athleteId === loggedInAthleteId)
        const isPresent = status === 'yes'

        if (idx >= 0) {
          const prev = currentList[idx]
          currentList[idx] = {
            ...prev,
            present: isPresent,
            late: isPresent ? prev.late : false,
            winner: isPresent ? prev.winner : false,
            coachEngagement: isPresent ? (prev.coachEngagement ?? 8) : undefined,
            playerDeclared: status
          }
        } else {
          currentList.push({
            athleteId: loggedInAthleteId,
            present: isPresent,
            coachEngagement: isPresent ? 8 : undefined,
            playerDeclared: status
          })
        }

        return {
          ...session,
          attendance: currentList
        }
      })
    )

    showToast(
      status === 'yes'
        ? 'Potwierdzono Twoją obecność na tym treningu!'
        : 'Zapisano zgłoszenie nieobecności na tym treningu.'
    )
  }

  function submitPlayerSessionFeedback(trainingId: number) {
    if (!loggedInAthleteId) return
    const session = trainingNotes.find(t => t.id === trainingId)
    if (!session) return

    const existingRec = session.attendance?.find(a => a.athleteId === loggedInAthleteId)
    const draft = playerSessionDrafts[trainingId] ?? {
      engagement: existingRec?.playerSelfEngagement ?? 8,
      note: existingRec?.playerSelfNote ?? ''
    }

    setTrainingNotes(current =>
      current.map(item => {
        if (item.id !== trainingId) return item
        const currentList: TrainingPlayerAttendance[] =
          Array.isArray(item.attendance) && item.attendance.length > 0
            ? [...item.attendance]
            : athletes.map(a => ({ athleteId: a.id, present: false }))

        const idx = currentList.findIndex(r => r.athleteId === loggedInAthleteId)
        if (idx >= 0) {
          currentList[idx] = {
            ...currentList[idx],
            present: true,
            playerSelfEngagement: draft.engagement,
            playerSelfNote: draft.note.trim() || undefined
          }
        } else {
          currentList.push({
            athleteId: loggedInAthleteId,
            present: true,
            playerSelfEngagement: draft.engagement,
            playerSelfNote: draft.note.trim() || undefined
          })
        }

        return {
          ...item,
          attendance: currentList
        }
      })
    )

    showToast(
      `Podsumowanie treningu „${session.title}” (zaangażowanie: ${draft.engagement}/10) zostało zapisane!`
    )
  }

  async function openPlayerPortal(tab: 'calendar' | 'match' | 'trainingWeek' | 'challenge' | 'rating' | 'tests', targetId?: number) {
    if (!(await logoutServerSession())) return
    setPlayerPortalTab(tab)
    if (tab === 'match') {
      const mId = targetId ? String(targetId) : matches[0] ? String(matches[0].id) : ''
      setSurveyMatchId(mId)
      setSurveyGameRating(7)
      setSurveyEngagement(8)
      setSurveyFatigue(7)
      setSurveyPlayerNote('')
    } else if (tab === 'challenge') {
      const activeCh = challenges.filter(c => c.active)
      const cId = targetId
        ? String(targetId)
        : activeCh[0]
          ? String(activeCh[0].id)
          : challenges[0]
            ? String(challenges[0].id)
            : ''
      setPlayerChallengeId(cId)
      setPlayerChallengeValue('')
      setPlayerChallengeCompleted(true)
      setPlayerChallengePhoto(undefined)
      setPlayerChallengeNote('')
    }
    setPinModalOpen(false)
    setSurveyMode(true)
  }

  function syncPlayerDraftForMatch(athleteId: number, matchIdStr: string) {
    const m = matches.find(item => item.id === Number(matchIdStr))
    const existing = m?.playerStats.find(ps => ps.athleteId === athleteId)
    setSurveyGameRating(typeof existing?.gameRating === 'number' ? existing.gameRating : 7)
    setSurveyEngagement(typeof existing?.engagement === 'number' ? existing.engagement : 8)
    setSurveyFatigue(typeof existing?.fatigue === 'number' ? existing.fatigue : 7)
    setSurveyPlayerNote(existing?.playerNote ?? '')
  }

  function completePortalLogin(athlete: Athlete) {
    setLoggedInAthleteId(athlete.id)
    const legacyShirtNumber = getPlayerShirtNumber(athlete.name)
    setPlayerDisplayNameDraft(
      athlete.shirtNumber === undefined && legacyShirtNumber !== '—'
        ? athlete.name.replace(/#\d+\s*$/, '').trim()
        : athlete.name
    )
    setPlayerShirtNumberDraft(
      typeof athlete.shirtNumber === 'number'
        ? String(athlete.shirtNumber)
        : legacyShirtNumber === '—'
          ? ''
          : legacyShirtNumber
    )
    setSelectedAvatarBodyPart(null)
    setPortalLoginPinInput('')
    setPortalLoginError('')
    const defaultMatch = surveyMatchId || (matches[0] ? String(matches[0].id) : '')
    setSurveyMatchId(defaultMatch)
    syncPlayerDraftForMatch(athlete.id, defaultMatch)
  }

  useEffect(() => {
    completePortalLoginRef.current = completePortalLogin
  })

  useEffect(() => {
    if (
      serverSessionRole !== 'player' ||
      !cloudSessionReady ||
      pendingPlayerLoginAthleteId === null
    ) return
    const athlete = athletes.find(item => item.id === pendingPlayerLoginAthleteId)
    if (!athlete?.statsConsentAcceptedAt) return
    const timer = window.setTimeout(() => {
      setPendingPlayerLoginAthleteId(null)
      completePortalLoginRef.current?.(athlete)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [
    athletes,
    cloudSessionReady,
    pendingPlayerLoginAthleteId,
    serverSessionRole
  ])

  async function handlePortalLogin() {
    if (logoutPending.current) return
    const aId = Number(portalLoginAthleteId)
    if (!aId) {
      setPortalLoginError('Najpierw wybierz swoje imię i nazwisko z listy.')
      return
    }
    const athlete = athletes.find(a => a.id === aId)
    if (!athlete) return

    try {
      const result = await loginPlayer(athlete.id, portalLoginPinInput.trim())
      if (typeof result.statsConsentAcceptedAt === 'string') {
        setServerSessionRole('player')
        setCoachAuthenticated(false)
        setCoachPin('')
        setPendingPlayerLoginAthleteId(athlete.id)
        sessionStateReady.current = false
        setCloudSessionReady(false)
        setPortalLoginPinInput('')
        setPortalLoginError('')
        await pullFromCloud(true)
        return
      }

      setServerSessionRole(null)
      setCoachAuthenticated(false)
      setCoachPin('')
      setAthletes(current => current.map(withoutAthletePin))
      sessionStateReady.current = false
      setCloudSessionReady(false)
      setPortalLoginPinInput('')
      setPortalLoginError('')
      setPendingStatsConsentAthleteId(athlete.id)
      setStatsConsentChecked(false)
      setStatsConsentModalError('')
      setStatsConsentModalMode('gate')
    } catch (error) {
      setPortalLoginError(
        error instanceof Error && error.message === 'Invalid PIN.'
          ? 'Nieprawidłowy kod PIN. Sprawdź swój PIN u trenera.'
          : error instanceof Error
            ? error.message
            : 'Nie udało się zalogować. Spróbuj ponownie.'
      )
    }
  }

  function updateStatsConsentProfile(athleteId: number, acceptedAt: string) {
    setAthletes(current =>
      current.map(athlete =>
        athlete.id === athleteId
          ? { ...athlete, statsConsentAcceptedAt: acceptedAt }
          : athlete
      )
    )
    setSelectedAthlete(current =>
      current?.id === athleteId
        ? { ...current, statsConsentAcceptedAt: acceptedAt }
        : current
    )
  }

  function cancelStatsConsentGate() {
    void logoutServerSession()
    setPendingStatsConsentAthleteId(null)
    setStatsConsentChecked(false)
    setStatsConsentModalError('')
    setStatsConsentModalMode(null)
  }

  async function acceptStatsConsent() {
    if (pendingStatsConsentAthleteId === null || !statsConsentChecked) return
    const athlete = athletes.find(item => item.id === pendingStatsConsentAthleteId)
    if (!athlete) {
      setStatsConsentModalError('Nie można odnaleźć profilu zawodnika. Wróć do logowania i spróbuj ponownie.')
      showToast('Nie można odnaleźć profilu zawodnika. Wróć do logowania i spróbuj ponownie.', 'warning')
      return
    }

    const acceptedAt = new Date().toISOString()
    try {
      window.localStorage.setItem(
        `${STATS_CONSENT_KEY_PREFIX}${athlete.id}`,
        acceptedAt
      )
    } catch {
      setStatsConsentModalError(
        'Nie udało się zapisać zgody w pamięci przeglądarki. Sprawdź jej ustawienia i spróbuj ponownie.'
      )
      showToast('Nie udało się zapisać zgody w pamięci przeglądarki.', 'warning')
      return
    }

    try {
      const result = await submitStatsConsent()
      const savedAt = typeof result.statsConsentAcceptedAt === 'string'
        ? result.statsConsentAcceptedAt
        : acceptedAt
      updateStatsConsentProfile(athlete.id, savedAt)
      setPendingStatsConsentAthleteId(null)
      setStatsConsentChecked(false)
      setStatsConsentModalError('')
      setStatsConsentModalMode(null)
      setServerSessionRole('player')
      setCoachAuthenticated(false)
      setCoachPin('')
      setPendingPlayerLoginAthleteId(athlete.id)
      sessionStateReady.current = false
      setCloudSessionReady(false)
      await pullFromCloud(true)
      showToast('Zgoda na zasady została zapisana.')
    } catch (error) {
      setStatsConsentModalError(
        error instanceof Error ? error.message : 'Nie udało się zapisać zgody. Spróbuj ponownie.'
      )
      showToast(error instanceof Error ? error.message : 'Nie udało się zapisać zgody. Spróbuj ponownie.', 'warning')
    }
  }

  function openStatsConsentInfo() {
    setStatsConsentChecked(false)
    setStatsConsentModalError('')
    setStatsConsentModalMode('read')
  }

  function formatStatsConsentDate(acceptedAt?: string) {
    if (!acceptedAt) return ''
    const date = new Date(acceptedAt)
    return Number.isNaN(date.getTime()) ? acceptedAt : date.toLocaleString('pl-PL')
  }

  function getStatsConsentStatus(athlete: Athlete) {
    if (!athlete.statsConsentAcceptedAt) return 'Zgoda na statystyki: niezaakceptowana'
    return `Zgoda na statystyki: zaakceptowana · ${formatStatsConsentDate(athlete.statsConsentAcceptedAt)}`
  }

  function renderStatsConsentModal() {
    if (statsConsentModalMode === null) return null
    const isConsentGate = statsConsentModalMode === 'gate'

    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
          background: 'rgba(5, 5, 6, 0.88)'
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="stats-consent-title"
          style={{
            width: '100%',
            maxWidth: 760,
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '22px clamp(16px, 4vw, 28px)',
            border: '1px solid #7c2d12',
            borderTop: '3px solid #f97316',
            borderRadius: 16,
            background: '#141211',
            color: '#f4f4f5',
            boxShadow: '0 24px 80px rgba(0,0,0,.65)'
          }}
        >
          <h2
            id="stats-consent-title"
            style={{ margin: '0 0 14px', color: '#ffffff', fontSize: 20, lineHeight: 1.35 }}
          >
            Zgoda na zapisywanie statystyk i wyników testów
          </h2>
          <p
            style={{
              whiteSpace: 'pre-line',
              lineHeight: 1.65,
              fontSize: 13,
              overflowWrap: 'anywhere',
              margin: 0
            }}
          >
            {STATS_CONSENT_TEXT}
          </p>

          {isConsentGate ? (
            <>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  marginTop: 18,
                  padding: 14,
                  border: '1px solid #3f3531',
                  borderRadius: 10,
                  background: '#0c0a09',
                  fontSize: 13,
                  lineHeight: 1.5
                }}
              >
                <input
                  type="checkbox"
                  checked={statsConsentChecked}
                  onChange={event => setStatsConsentChecked(event.target.checked)}
                  style={{ marginTop: 3, accentColor: '#f97316', flexShrink: 0 }}
                />
                <span>
                  Zapoznałem(-am) się z powyższymi zasadami i wyrażam zgodę na zapisywanie oraz analizowanie moich statystyk meczowych i wyników testów sprawnościowych w celach szkoleniowych.
                </span>
              </label>

              {statsConsentModalError && (
                <div role="alert" style={{ color: '#fca5a5', fontSize: 12, marginTop: 10 }}>
                  {statsConsentModalError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
                <button type="button" className="secondary" onClick={cancelStatsConsentGate}>
                  Anuluj / Wróć
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={!statsConsentChecked}
                  onClick={acceptStatsConsent}
                  style={{
                    width: 'auto',
                    opacity: statsConsentChecked ? 1 : 0.5,
                    cursor: statsConsentChecked ? 'pointer' : 'not-allowed'
                  }}
                >
                  Akceptuję i przechodzę dalej
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className="secondary" onClick={() => setStatsConsentModalMode(null)}>
                Zamknij
              </button>
            </div>
          )}
        </section>
      </div>
    )
  }

  function savePlayerAvatarProfile() {
    if (loggedInAthleteId === null) return
    const displayName = playerDisplayNameDraft.trim()
    if (!displayName) {
      showToast('Wpisz nazwę wyświetlaną zawodnika.', 'warning')
      return
    }

    const numberText = playerShirtNumberDraft.trim()
    const shirtNumber = numberText === '' ? undefined : Number(numberText)
    if (
      shirtNumber !== undefined &&
      (!Number.isInteger(shirtNumber) || shirtNumber < 0 || shirtNumber > 99)
    ) {
      showToast('Numer koszulki musi być liczbą całkowitą od 0 do 99.', 'warning')
      return
    }

    setAthletes(current =>
      current.map(athlete =>
        athlete.id === loggedInAthleteId
          ? { ...athlete, name: displayName, shirtNumber }
          : athlete
      )
    )
    showToast('Nazwa wyświetlana i numer koszulki zostały zapisane.')
  }

  function getAvatarGoalTotals(athleteId: number): Record<GoalBodyPart, number> {
    const totals: Record<GoalBodyPart, number> = {
      head: 0,
      leftLeg: 0,
      rightLeg: 0
    }
    matches.forEach(match => {
      if ((match.status ?? 'completed') !== 'completed' || isRoundSummaryMatch(match)) return
      const stat = match.playerStats.find(item => item.athleteId === athleteId)
      ;(stat?.goalBodyParts ?? []).forEach(bodyPart => {
        if (bodyPart === 'head' || bodyPart === 'leftLeg' || bodyPart === 'rightLeg') {
          totals[bodyPart] += 1
        }
      })
    })
    return totals
  }

  function getAvatarBodyPartTestResults(athleteId: number, bodyPart: AvatarBodyPart) {
    return measurements.flatMap(measurement => {
      if (measurement.athleteId !== athleteId) return []
      const test = tests.find(item => item.id === measurement.testId)
      if (!test) return []
      const assignedBodyPart = getTestBodyPart(test)
      if (
        assignedBodyPart !== bodyPart &&
        !(assignedBodyPart === 'bothLegs' && (bodyPart === 'leftLeg' || bodyPart === 'rightLeg'))
      ) return []

      let value: string | null
      const analysis = getMeasurementAnalysis(measurement, test)
      if (test.type === 'bilateral') {
        if (bodyPart === 'leftLeg') {
          value = analysis.left === null ? null : formatNumber(analysis.left)
        } else if (bodyPart === 'rightLeg') {
          value = analysis.right === null ? null : formatNumber(analysis.right)
        } else {
          const sides = [
            analysis.left === null ? null : `Lewa: ${formatNumber(analysis.left)}`,
            analysis.right === null ? null : `Prawa: ${formatNumber(analysis.right)}`
          ].filter((side): side is string => side !== null)
          value = sides.length > 0 ? sides.join(' · ') : null
        }
      } else {
        value = analysis.best === null ? null : formatNumber(analysis.best)
      }
      return value === null
        ? []
        : [{
            id: measurement.id,
            test,
            date: measurement.date,
            value,
            category: TEST_CATEGORY_LABELS[getSportTestCategory(test)]
          }]
    }).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  }

  async function logoutFromPlayerPortal() {
    if (!(await logoutServerSession())) return
    setPortalLoginAthleteId('')
    setPortalLoginPinInput('')
    setPortalLoginError('')
    setPlayerOpenTestEntryId(null)
    setSelectedAvatarBodyPart(null)
  }

  async function logoutServerSession() {
    if (returnToPlay.pending && !window.confirm('Zmiana w planie powrotu nie została zapisana. Wylogować i ją utracić?')) return false
    logoutPending.current = true
    setServerSessionRole(null)
    setCoachAuthenticated(false)
    setCoachPin('')
    setAthletes(current => current.map(withoutAthletePin))
    setLoggedInAthleteId(null)
    setPendingPlayerLoginAthleteId(null)
    sessionStateReady.current = false
    setCloudSessionReady(false)
    try {
      await logout()
      return true
    } catch (error) {
      setCloudStatus('error')
      setCloudErrorMsg(error instanceof Error ? error.message : 'Nie udało się zamknąć sesji.')
      return false
    } finally {
      logoutPending.current = false
    }
  }

  async function handleCoachGateLogin() {
    try {
      const result = await loginCoach(gateCoachPinInput.trim())
      if (result.role !== 'coach') throw new Error('Nieprawidłowa odpowiedź logowania.')
      sessionStateReady.current = false
      setCloudSessionReady(false)
      setServerSessionRole('coach')
      setGateCoachPinInput('')
      setGateCoachPinError('')
      setRoleGateStep('select')
      await pullFromCloud(true)
    } catch (error) {
      setGateCoachPinError(
        error instanceof Error && error.message === 'Invalid PIN.'
          ? 'Nieprawidłowy PIN Trenera.'
          : error instanceof Error
            ? error.message
            : 'Nie udało się zalogować.'
      )
    }
  }

  async function lockCoachPanel() {
    if (!(await logoutServerSession())) return
    setRoleGateStep('select')
    setGateCoachPinInput('')
    setGateCoachPinError('')
    setSelectedAthlete(null)
  }

  function requestCoachPanelAccess() {
    setPinAttemptInput('')
    setPinError('')
    setPinModalOpen(true)
  }

  async function verifyCoachPinAndExitSurvey() {
    try {
      const result = await loginCoach(pinAttemptInput.trim())
      if (result.role !== 'coach') throw new Error('Nieprawidłowa odpowiedź logowania.')
      sessionStateReady.current = false
      setCloudSessionReady(false)
      setServerSessionRole('coach')
      setPinModalOpen(false)
      setPinAttemptInput('')
      setPinError('')
      setSurveyMode(false)
      setLoggedInAthleteId(null)
      await pullFromCloud(true)
      if (
        window.location.search.includes('ankieta') ||
        window.location.search.includes('wyzwanie') ||
        window.location.search.includes('zawodnik') ||
        window.location.search.includes('rating')
      ) {
        window.history.replaceState({}, '', window.location.pathname)
      }
    } catch (error) {
      setPinError(
        error instanceof Error && error.message === 'Invalid PIN.'
          ? 'Nieprawidłowy PIN trenera.'
          : error instanceof Error
            ? error.message
            : 'Nie udało się zalogować.'
      )
    }
  }

  function copySurveyLink(matchId: number) {
    const url = `${window.location.origin}${window.location.pathname}?ankieta=${matchId}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url)
      alert('Skopiowano link do ankiety pomeczowej!')
    } else {
      alert(`Link do ankiety:\n${url}`)
    }
  }

  function copyChallengeLink(challengeId: number) {
    const url = `${window.location.origin}${window.location.pathname}?wyzwanie=${challengeId}`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url)
      alert('Skopiowano bezpośredni link do wyzwania dla zawodników!')
    } else {
      alert(`Link do wyzwania:\n${url}`)
    }
  }

  async function handlePlayerChallengePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const base64 = await compressImageFile(file)
      setPlayerChallengePhoto(base64)
    } catch {
      showToast('Nie udało się wczytać zdjęcia.', 'warning')
    }
    e.target.value = ''
  }

  function savePlayerSeasonGoals() {
    if (loggedInAthleteId === null) {
      showToast('Najpierw zaloguj się swoim PIN-em.', 'warning')
      return
    }

    const targets: Partial<Record<SeasonGoalMetric, number>> = {}
    for (const metric of SEASON_GOAL_METRICS) {
      const rawValue = seasonGoalDraft[metric.key].trim()
      if (!rawValue) continue

      const target = Number(rawValue)
      if (!Number.isSafeInteger(target) || target <= 0) {
        showToast('Wpisz dodatnie liczby całkowite albo pozostaw pole puste.', 'warning')
        return
      }
      targets[metric.key] = target
    }

    setSeasonGoals(current => {
      const otherAthletes = current.filter(goal => goal.athleteId !== loggedInAthleteId)
      return Object.keys(targets).length > 0
        ? [...otherAthletes, { athleteId: loggedInAthleteId, ...targets }]
        : otherAthletes
    })
    showToast(
      Object.keys(targets).length > 0
        ? 'Twoje cele sezonowe zostały zapisane.'
        : 'Cele sezonowe zostały usunięte.'
    )
  }

  function submitPlayerChallenge() {
    if (!loggedInAthleteId) {
      showToast('Najpierw zaloguj się swoim PIN-em.', 'warning')
      return
    }
    const cId = Number(playerChallengeId)
    const aId = loggedInAthleteId
    const challenge = challenges.find(c => c.id === cId)

    if (!challenge) {
      showToast('Wybierz wyzwanie.', 'warning')
      return
    }

    let numericVal: number | undefined = undefined
    if (challenge.mode === 'metric') {
      numericVal = Number(playerChallengeValue.replace(',', '.'))
      if (!Number.isFinite(numericVal) || numericVal <= 0) {
        showToast(`Wpisz swój wynik (${challenge.unit}).`, 'warning')
        return
      }
    } else if (!playerChallengeCompleted) {
      showToast('Zaznacz potwierdzenie wykonania wyzwania.', 'warning')
      return
    }

    if (challenge.requirePhoto && !playerChallengePhoto) {
      showToast('To wyzwanie wymaga załączenia zdjęcia (np. zrzutu ekranu z zegarka lub aplikacji biegowej).', 'warning')
      return
    }

    const athlete = athletes.find(a => a.id === aId)

    setChallenges(current =>
      current.map(ch => {
        if (ch.id !== cId) return ch
        const filtered = ch.entries.filter(e => e.athleteId !== aId)
        return {
          ...ch,
          entries: [
            ...filtered,
            {
              athleteId: aId,
              value: numericVal,
              completed: true,
              proofImage: playerChallengePhoto,
              note: playerChallengeNote.trim() || undefined,
              submittedAt: new Date().toLocaleDateString('en-CA')
            }
          ]
        }
      })
    )

    showToast(
      `Brawo ${athlete?.name ?? ''}! Twoje zgłoszenie do wyzwania „${challenge.title}” zostało zapisane pod Twoim kontem.`
    )
    setPlayerChallengeValue('')
    setPlayerChallengePhoto(undefined)
    setPlayerChallengeNote('')
  }

  function submitPlayerSurvey() {
    if (!loggedInAthleteId) {
      showToast('Najpierw zaloguj się swoim PIN-em.', 'warning')
      return
    }
    const mId = Number(surveyMatchId)
    const aId = loggedInAthleteId

    if (!mId) {
      showToast('Wybierz mecz.', 'warning')
      return
    }

    const targetMatch = matches.find(m => m.id === mId)
    const playedInMatch = Boolean(targetMatch?.playerStats.some(ps => ps.athleteId === aId))
    if (!playedInMatch) {
      showToast('Nie jesteś przypisany do składu tego wybranego meczu.', 'warning')
      return
    }

    const athlete = athletes.find(a => a.id === aId)
    const gameRating = Math.min(10, Math.max(1, Math.round(surveyGameRating)))
    const engagement = Math.min(10, Math.max(1, Math.round(surveyEngagement)))
    const fatigue = Math.min(10, Math.max(1, Math.round(surveyFatigue)))
    const playerNote = surveyPlayerNote.trim()

    setMatches(current =>
      current.map(match => {
        if (match.id !== mId) return match

        return {
          ...match,
          playerStats: match.playerStats.map(ps =>
            ps.athleteId === aId
              ? {
                  ...ps,
                  gameRating,
                  engagement,
                  fatigue,
                  playerNote: playerNote || undefined
                }
              : ps
          )
        }
      })
    )

    showToast(
      `Dzięki ${athlete?.name ?? ''}! Twoja samoocena meczowa (Gra: ${gameRating}/10, Zaangażowanie: ${engagement}/10, Zmęczenie: ${fatigue}/10) została zapisana.`
    )
  }

  function submitPlayerSelfTestMeasurement(test: SportTest) {
    if (!loggedInAthleteId) {
      showToast('Najpierw zaloguj się swoim PIN-em.', 'warning')
      return
    }
    if (!playerTestDateInput) {
      showToast('Wybierz datę pomiaru.', 'warning')
      return
    }

    const attempts = test.type === 'single' ? parseAttempts(playerTestAttemptsInput) : []
    const leftAttempts = test.type === 'bilateral' ? parseAttempts(playerTestLeftInput) : []
    const rightAttempts = test.type === 'bilateral' ? parseAttempts(playerTestRightInput) : []

    if (
      (test.type === 'single' && attempts.length === 0) ||
      (test.type === 'bilateral' && (!leftAttempts.length || !rightAttempts.length))
    ) {
      showToast('Wpisz przynajmniej jedną prawidłową próbę (liczby większe od zera, oddzielone przecinkami).', 'warning')
      return
    }

    setMeasurements(current => [
      ...current,
      {
        id: Date.now(),
        athleteId: loggedInAthleteId,
        testId: test.id,
        date: playerTestDateInput,
        attempts,
        leftAttempts,
        rightAttempts,
        enteredByPlayer: true
      }
    ])

    setPlayerOpenTestEntryId(null)
    setPlayerTestAttemptsInput('')
    setPlayerTestLeftInput('')
    setPlayerTestRightInput('')
    showToast(
      `Twój wynik testu „${test.name}” został zapisany!`
    )
  }

  function approveArrival(arrival: Arrival, isNew: boolean): boolean {
    if (approvedTransferIds.current.has(arrival.id) || arrival.status === 'approved' && !isNew) return false
    const normalizedName = arrival.name.trim().toLocaleLowerCase('pl')
    if (submittedArrivalNames.current.has(normalizedName) ||
      athletes.some(athlete => athlete.name.trim().toLocaleLowerCase('pl') === normalizedName)) {
      showToast('Zawodnik o tej nazwie już istnieje, również w archiwum. Sprawdź kadrę przed zatwierdzeniem.', 'warning')
      return false
    }
    const id = Math.max(Date.now(), lastTransferAthleteId.current + 1, ...athletes.map(athlete => athlete.id + 1))
    lastTransferAthleteId.current = id
    const athlete: Athlete = {
      id, name: arrival.name, position: arrival.position,
      shirtNumber: arrival.shirtNumber, pin: generateAthletePin()
    }
    approvedTransferIds.current.add(arrival.id)
    submittedArrivalNames.current.add(normalizedName)
    protectedChangesVersion.current += 1
    skipNextCloudPush.current = false
    setAthletes(current => [...current, athlete])
    const approved: Arrival = { ...arrival, status: 'approved', athleteId: id }
    setArrivals(current => isNew ? [...current, approved] : current.map(item => item.id === arrival.id ? approved : item))
    showToast('Transfer zatwierdzony. Profil zawodnika został utworzony.')
    return true
  }

  function addArrival(arrival: Arrival): boolean {
    const normalizedName = arrival.name.trim().toLocaleLowerCase('pl')
    if (!normalizedName) {
      showToast('Wpisz nazwę lub pseudonim.', 'warning')
      return false
    }
    if (submittedArrivalNames.current.has(normalizedName) ||
      arrivals.some(item => item.status === 'pending' && item.name.trim().toLocaleLowerCase('pl') === normalizedName) ||
      athletes.some(athlete => athlete.name.trim().toLocaleLowerCase('pl') === normalizedName)) {
      showToast('Taka nazwa już występuje w kadrze lub wśród oczekujących przyjść.', 'warning')
      return false
    }
    if (arrival.status === 'approved' && !approveArrival(arrival, true)) return false
    submittedArrivalNames.current.add(normalizedName)
    if (arrival.status === 'pending') {
      protectedChangesVersion.current += 1
      skipNextCloudPush.current = false
      setArrivals(current => [...current, arrival])
      showToast('Dodano przyjście w trakcie.')
    }
    return true
  }

  function hasDepartureData(athleteId: number): boolean {
    return seasonGoals.some(goal => goal.athleteId === athleteId) ||
      challenges.some(challenge => challenge.entries.some(entry => entry.athleteId === athleteId)) ||
      measurements.some(measurement => measurement.athleteId === athleteId) ||
      Object.keys(individualNorms).some(key => key.startsWith(`${athleteId}-`)) ||
      weeklyRatings.some(week => week.entries.some(entry => entry.athleteId === athleteId)) ||
      playerTrainingSurveys.some(survey => survey.athleteId === athleteId)
  }

  function removeDepartureData(athleteId: number) {
    protectedChangesVersion.current += 1
    skipNextCloudPush.current = false
    setSeasonGoals(current => current.filter(goal => goal.athleteId !== athleteId))
    setChallenges(current => current.map(challenge => ({
      ...challenge,
      entries: challenge.entries.filter(entry => entry.athleteId !== athleteId)
    })))
    setMeasurements(current => current.filter(measurement => measurement.athleteId !== athleteId))
    setIndividualNorms(current => {
      const next = { ...current }
      Object.keys(next).forEach(key => {
        if (key.startsWith(`${athleteId}-`)) delete next[key]
      })
      return next
    })
    setWeeklyRatings(current => current.map(week => ({
      ...week,
      entries: week.entries.filter(entry => entry.athleteId !== athleteId)
    })))
    setPlayerTrainingSurveys(current => current.filter(survey => survey.athleteId !== athleteId))
  }

  function cleanupApprovedDeparture(departure: Departure) {
    const athlete = athletes.find(item => item.id === departure.athleteId && item.inactive)
    if (departure.status !== 'approved' || !athlete || !hasDepartureData(departure.athleteId)) {
      showToast('Nie ma danych do usunięcia dla tego odejścia.', 'warning')
      return
    }
    if (!window.confirm(
      `Usunąć dane zawodnika „${athlete.name}”? Cele, wpisy w wyzwaniach, wyniki testów, normy, oceny formy i ankiety treningowe zostaną trwale usunięte. Statystyki meczowe i obecności na treningach pozostaną zachowane.`
    )) return
    removeDepartureData(athlete.id)
    showToast('Dane zawodnika zostały usunięte. Statystyki meczowe i obecności pozostają zachowane.')
  }

  function approveDeparture(departure: Departure, isNew: boolean): boolean {
    if (approvedTransferIds.current.has(departure.id) || departure.status === 'approved' && !isNew) return false
    if (submittedDepartureIds.current.has(departure.athleteId)) {
      showToast('Odejście tego zawodnika jest już zatwierdzane.', 'warning')
      return false
    }
    const athlete = athletes.find(item => item.id === departure.athleteId && !item.inactive)
    if (!athlete) {
      showToast('Zawodnik nie jest już w aktywnej kadrze.', 'warning')
      return false
    }
    if (!window.confirm(
      'Zatwierdzić odejście? Cele, wpisy w wyzwaniach, wyniki testów, normy, oceny formy i ankiety treningowe tego zawodnika zostaną trwale usunięte. Statystyki meczowe i obecności na treningach pozostaną zachowane.'
    )) return false

    approvedTransferIds.current.add(departure.id)
    submittedDepartureIds.current.add(departure.athleteId)
    setAthletes(current => current.map(item => item.id === athlete.id ? { ...item, inactive: true } : item))
    removeDepartureData(athlete.id)
    const approved: Departure = { ...departure, status: 'approved' }
    setDepartures(current => isNew ? [...current, approved] : current.map(item => item.id === departure.id ? approved : item))
    showToast('Odejście zatwierdzone. Statystyki meczowe i obecności na treningach pozostają zachowane.')
    return true
  }

  function addDeparture(departure: Departure): boolean {
    if (submittedDepartureIds.current.has(departure.athleteId) ||
      departures.some(item => item.athleteId === departure.athleteId && item.status === 'pending')) {
      showToast('Dla tego zawodnika istnieje już oczekujące odejście.', 'warning')
      return false
    }
    if (!athletes.some(item => item.id === departure.athleteId && !item.inactive)) {
      showToast('Wybierz zawodnika z aktywnej kadry.', 'warning')
      return false
    }
    if (departure.status === 'approved' && !approveDeparture(departure, true)) return false
    submittedDepartureIds.current.add(departure.athleteId)
    if (departure.status === 'pending') {
      protectedChangesVersion.current += 1
      skipNextCloudPush.current = false
      setDepartures(current => [...current, departure])
      showToast('Dodano odejście w trakcie.')
    }
    return true
  }

  function saveAthlete() {
    if (!name.trim()) {
      showToast('Wpisz imię zawodnika.', 'warning')
      return
    }

    if (editingId !== null) {
      setAthletes(current =>
        current.map(a =>
          a.id === editingId
            ? {
                ...a,
                name: name.trim(),
                position,
                pin: athletePinInput.trim() || a.pin || generateAthletePin()
              }
            : a
        )
      )

      if (selectedAthlete?.id === editingId) {
        setSelectedAthlete({
          ...selectedAthlete,
          name: name.trim(),
          position,
          pin: athletePinInput.trim() || selectedAthlete.pin
        })
      }
    } else {
      const newId = Date.now()
      setAthletes(current => [
        ...current,
        {
          id: newId,
          name: name.trim(),
          position,
          pin: athletePinInput.trim() || generateAthletePin()
        }
      ])
    }

    setName('')
    setPosition('Napastnik')
    setAthletePinInput('')
    setEditingId(null)
    showToast('Dane zawodnika zostały zapisane.')
  }

  function editAthlete(athlete: Athlete) {
    setName(athlete.name)
    setPosition(athlete.position)
    setAthletePinInput(athlete.pin ?? generateAthletePin())
    setEditingId(athlete.id)
    setSelectedAthlete(null)
  }

  function deleteAthlete(id: number) {
    if (!returnToPlay.loaded || returnToPlay.error || returnToPlay.pending) {
      showToast('Przed usunięciem zawodnika sprawdź połączenie z rejestrem kontuzji.', 'warning')
      return
    }
    if (returnToPlay.records.some(record => record.athlete_id === id)) {
      showToast('Przed usunięciem zawodnika usuń jego historię kontuzji w module powrotu do gry.', 'warning')
      return
    }
    if (window.confirm('Czy na pewno chcesz usunąć tego zawodnika? Jego wyniki testów, statystyki meczowe i wyzwania również zostaną usunięte.')) {
      setAthletes(current => current.filter(a => a.id !== id))
      setMeasurements(current => current.filter(m => m.athleteId !== id))
      setMatches(current =>
        current.map(match => ({
          ...match,
          playerStats: match.playerStats.filter(ps => ps.athleteId !== id),
          mvpVotes: (match.mvpVotes ?? []).filter(
            vote => vote.voterAthleteId !== id && vote.candidateAthleteId !== id
          )
        }))
      )
      setChallenges(current =>
        current.map(ch => ({
          ...ch,
          entries: ch.entries.filter(e => e.athleteId !== id)
        }))
      )
      setSeasonGoals(current => current.filter(goal => goal.athleteId !== id))
      setWeeklyRatings(current =>
        current.map(w => ({
          ...w,
          entries: w.entries.filter(e => e.athleteId !== id)
        }))
      )
      setPlayerTrainingSurveys(current =>
        current.filter(s => s.athleteId !== id)
      )

      setIndividualNorms(current => {
        const next = { ...current }
        Object.keys(next).forEach(key => {
          if (key.startsWith(`${id}-`)) delete next[key]
        })
        return next
      })

      setSelectedAthlete(null)
    }
  }

  function resetTestForm() {
    setTestName('')
    setTestDescription('')
    setTestUnit('')
    setTestDirection('higher')
    setTestType('single')
    setTestBodyPart('')
    setTestTeamNorm('')
    setTestAllowPlayerEntry(false)
    setEditingTestId(null)
  }

  function saveTest() {
    if (!testName.trim() || !testUnit.trim()) {
      showToast('Wpisz nazwę testu i jednostkę pomiaru.', 'warning')
      return
    }

    const norm = testTeamNorm.trim() === '' ? undefined : Number(testTeamNorm)
    const legTarget =
      testBodyPart === 'leftLeg' || testBodyPart === 'rightLeg' || testBodyPart === 'bothLegs'
        ? testBodyPart
        : undefined

    if (norm !== undefined && (!Number.isFinite(norm) || norm <= 0)) {
      showToast('Norma musi być liczbą większą od zera.', 'warning')
      return
    }

    if (editingTestId !== null) {
      setTests(current =>
        current.map(test =>
          test.id === editingTestId
            ? {
                ...test,
                name: testName.trim(),
                description: testDescription.trim() || undefined,
                unit: testUnit.trim(),
                direction: testDirection,
                type: testType,
                teamNorm: norm,
                category: testFormCategory,
                bodyPart: testBodyPart || undefined,
                legTarget,
                allowPlayerEntry: testAllowPlayerEntry
              }
            : test
        )
      )
    } else {
      setTests(current => [
        ...current,
        {
          id: Date.now(),
          name: testName.trim(),
          description: testDescription.trim() || undefined,
          unit: testUnit.trim(),
          direction: testDirection,
          type: testType,
          teamNorm: norm,
          category: testFormCategory,
          bodyPart: testBodyPart || undefined,
          legTarget,
          allowPlayerEntry: testAllowPlayerEntry
        }
      ])
    }

    resetTestForm()
    showToast('Test został zapisany.')
  }

  function editTest(test: SportTest) {
    setTestName(test.name)
    setTestDescription(test.description ?? '')
    setTestUnit(test.unit)
    setTestDirection(test.direction)
    setTestType(test.type)
    setTestFormCategory(getSportTestCategory(test))
    setTestBodyPart(getTestBodyPart(test) ?? '')
    setTestTeamNorm(test.teamNorm === undefined ? '' : String(test.teamNorm))
    setTestAllowPlayerEntry(Boolean(test.allowPlayerEntry))
    setEditingTestId(test.id)
    setTestCategoryView(getSportTestCategory(test))
  }

  function deleteTest(id: number) {
    if (window.confirm('Czy na pewno chcesz usunąć ten test i wszystkie zapisane dla niego wyniki?')) {
      setTests(current => current.filter(test => test.id !== id))
      setMeasurements(current => current.filter(m => m.testId !== id))

      setIndividualNorms(current => {
        const next = { ...current }
        Object.keys(next).forEach(key => {
          if (key.endsWith(`-${id}`)) delete next[key]
        })
        return next
      })

      if (editingTestId === id) resetTestForm()
    }
  }

  function saveMeasurement() {
    if (!selectedAthlete) return

    const test = tests.find(t => t.id === Number(measurementTestId))

    if (!test) {
      showToast('Wybierz test.', 'warning')
      return
    }

    if (!measurementDate) {
      showToast('Wybierz datę pomiaru.', 'warning')
      return
    }

    const attempts = test.type === 'single' ? parseAttempts(attemptsInput) : []
    const leftAttempts = test.type === 'bilateral' ? parseAttempts(leftAttemptsInput) : []
    const rightAttempts = test.type === 'bilateral' ? parseAttempts(rightAttemptsInput) : []

    if (
      (test.type === 'single' && attempts.length === 0) ||
      (test.type === 'bilateral' && (!leftAttempts.length || !rightAttempts.length))
    ) {
      showToast('Wpisz przynajmniej jedną prawidłową próbę. Oddzielaj próby przecinkami.', 'warning')
      return
    }

    setMeasurements(current => [
      ...current,
      {
        id: Date.now(),
        athleteId: selectedAthlete.id,
        testId: test.id,
        date: measurementDate,
        attempts,
        leftAttempts,
        rightAttempts,
        enteredByPlayer: false
      }
    ])

    setAttemptsInput('')
    setLeftAttemptsInput('')
    setRightAttemptsInput('')
    showToast('Wynik testu został zapisany.')
  }

  function saveRastMeasurement(athleteId: number, date: string, result: RastResult): boolean {
    if (rastSavePending.current) {
      showToast('Trwa zapisywanie wyniku.', 'warning')
      return false
    }
    if (!activeAthletes.some(athlete => athlete.id === athleteId)) {
      showToast('Wybierz zawodnika z aktywnej kadry.', 'warning')
      return false
    }
    const existing = tests.find(test => test.template === 'rast')
    const testId = existing?.id ?? Math.max(Date.now(), ...tests.map(test => test.id + 1))
    const measurementId = Math.max(Date.now(), ...measurements.map(measurement => measurement.id + 1))
    rastSavePending.current = true
    protectedChangesVersion.current += 1
    skipNextCloudPush.current = false
    if (!existing) {
      setTests(current => [...current, {
        id: testId,
        name: 'RAST Test (6 × 35 m)',
        unit: 's',
        direction: 'lower',
        type: 'single',
        category: 'physical',
        template: 'rast'
      }])
    }
    setMeasurements(current => [...current, {
      id: measurementId,
      athleteId,
      testId,
      date,
      attempts: [result.totalTime],
      leftAttempts: [],
      rightAttempts: [],
      rast: result
    }])
    showToast('Wynik RAST został zapisany.')
    return true
  }

  useEffect(() => {
    rastSavePending.current = false
  }, [tests, measurements])

  function getDefaultMatchDraft() {
    return {
      played: false,
      role: 'bench' as 'starter' | 'bench',
      pitchSlotId: undefined as string | undefined,
      pitchRoleLabel: undefined as string | undefined,
      minutes: '90',
      goals: '0',
      goalBodyParts: [],
      assists: '0',
      cleanSheet: false,
      coachGame: '7',
      coachEngagement: '8',
      beyondBonus: '0',
      coachPlayerNote: '',
      tacticalInstructions: [] as TacticalInstruction[],
      showTacticalToPlayer: false
    }
  }

  function assignPlayerToPitchSlot(slot: FormationSlot, athleteId: number, openModal = false) {
    setMatchDraftStats(current => {
      const next = { ...current }
      Object.keys(next).forEach(key => {
        const idNum = Number(key)
        if (idNum !== athleteId && next[idNum]?.played && next[idNum]?.role === 'starter' && next[idNum]?.pitchSlotId === slot.id) {
          next[idNum] = {
            ...next[idNum],
            role: 'bench',
            pitchSlotId: undefined,
            pitchRoleLabel: undefined,
            minutes: '0'
          }
        }
      })

      const prev = next[athleteId] ?? getDefaultMatchDraft()
      next[athleteId] = {
        ...prev,
        played: true,
        role: 'starter',
        pitchSlotId: slot.id,
        pitchRoleLabel: slot.label,
        minutes: !prev.minutes || prev.minutes === '0' ? '90' : prev.minutes
      }
      return next
    })
    if (openModal) {
      setMatchModalAthleteId(athleteId)
    }
  }

  function assignPlayerToBench(athleteId: number, openModal = false) {
    setMatchDraftStats(current => {
      const prev = current[athleteId] ?? getDefaultMatchDraft()
      return {
        ...current,
        [athleteId]: {
          ...prev,
          played: true,
          role: 'bench',
          pitchSlotId: undefined,
          pitchRoleLabel: undefined,
          minutes: prev.role === 'starter' ? '0' : (prev.minutes || '0')
        }
      }
    })
    if (openModal) {
      setMatchModalAthleteId(athleteId)
    }
  }

  function removePlayerFromSquad(athleteId: number) {
    setMatchDraftStats(current => {
      const prev = current[athleteId] ?? getDefaultMatchDraft()
      return {
        ...current,
        [athleteId]: {
          ...prev,
          played: false,
          role: 'bench',
          pitchSlotId: undefined,
          pitchRoleLabel: undefined,
          minutes: '0'
        }
      }
    })
    if (matchModalAthleteId === athleteId) {
      setMatchModalAthleteId(null)
    }
  }

  function handleFormationChange(nextFormation: string) {
    setMatchFormation(nextFormation)
    const slots = FORMATIONS[nextFormation] ?? FORMATIONS['1-4-3-3']
    setMatchDraftStats(current => {
      const next = { ...current }
      const starters = athletes.filter(
        a => next[a.id]?.played && next[a.id]?.role === 'starter'
      )
      starters.forEach((st, idx) => {
        const slot = slots[idx]
        if (slot) {
          next[st.id] = {
            ...next[st.id],
            pitchSlotId: slot.id,
            pitchRoleLabel: slot.label
          }
        } else {
          next[st.id] = {
            ...next[st.id],
            role: 'bench',
            pitchSlotId: undefined,
            pitchRoleLabel: undefined
          }
        }
      })
      return next
    })
  }

  function updateDraftStat(
    athleteId: number,
    field:
      | 'played'
      | 'minutes'
      | 'goals'
      | 'goalBodyParts'
      | 'assists'
      | 'cleanSheet'
      | 'coachGame'
      | 'coachEngagement'
      | 'beyondBonus'
      | 'coachPlayerNote'
      | 'showTacticalToPlayer',
    value: boolean | string | Array<GoalBodyPart | null>
  ) {
    setMatchDraftStats(current => {
      const prev = current[athleteId] ?? getDefaultMatchDraft()
      const updated = { ...prev }

      switch (field) {
        case 'played': updated.played = Boolean(value); break
        case 'minutes': updated.minutes = String(value); break
        case 'goals': updated.goals = String(value); break
        case 'goalBodyParts':
          updated.goalBodyParts = Array.isArray(value) ? value : []
          break
        case 'assists': updated.assists = String(value); break
        case 'cleanSheet': updated.cleanSheet = Boolean(value); break
        case 'coachGame': updated.coachGame = String(value); break
        case 'coachEngagement': updated.coachEngagement = String(value); break
        case 'beyondBonus': updated.beyondBonus = String(value); break
        case 'coachPlayerNote': updated.coachPlayerNote = String(value); break
        case 'showTacticalToPlayer': updated.showTacticalToPlayer = Boolean(value); break
      }

      if (field === 'played' && value === true && (!prev.minutes || prev.minutes === '0')) {
        updated.minutes = prev.role === 'starter' ? '90' : '0'
      }
      if (field === 'minutes' && Number(value) > 0) {
        updated.played = true
      }
      if ((field === 'goals' || field === 'assists') && Number(value) > 0) {
        updated.played = true
      }
      if (field === 'cleanSheet' && value === true) {
        updated.played = true
      }

      return {
        ...current,
        [athleteId]: updated
      }
    })
  }

  function addDraftTacticalInstruction(athleteId: number) {
    const text = (newTacticalInputByPlayer[athleteId] ?? '').trim()
    if (!text) return

    setMatchDraftStats(current => {
      const prev = current[athleteId] ?? getDefaultMatchDraft()
      const newInstr: TacticalInstruction = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        status: 'pending'
      }
      return {
        ...current,
        [athleteId]: {
          ...prev,
          played: true,
          tacticalInstructions: [...prev.tacticalInstructions, newInstr]
        }
      }
    })
    setNewTacticalInputByPlayer(prev => ({ ...prev, [athleteId]: '' }))
  }

  function setDraftTacticalStatus(
    athleteId: number,
    instrId: string,
    status: 'pending' | 'done' | 'failed'
  ) {
    setMatchDraftStats(current => {
      const prev = current[athleteId] ?? getDefaultMatchDraft()
      return {
        ...current,
        [athleteId]: {
          ...prev,
          tacticalInstructions: prev.tacticalInstructions.map(ins =>
            ins.id === instrId ? { ...ins, status } : ins
          )
        }
      }
    })
  }

  function removeDraftTacticalInstruction(athleteId: number, instrId: string) {
    setMatchDraftStats(current => {
      const prev = current[athleteId] ?? getDefaultMatchDraft()
      return {
        ...current,
        [athleteId]: {
          ...prev,
          tacticalInstructions: prev.tacticalInstructions.filter(ins => ins.id !== instrId)
        }
      }
    })
  }

  function toggleCleanSheetForDefendersAndGk() {
    setMatchDraftStats(current => {
      const next: typeof current = { ...current }
      const eligible = athletes.filter(
        a =>
          (a.position === 'Bramkarz' || a.position === 'Obrońca') &&
          current[a.id]?.played
      )

      if (eligible.length === 0) {
        alert('Najpierw przypisz do składu Bramkarzy i Obrońców.')
        return current
      }

      const allChecked = eligible.every(a => current[a.id]?.cleanSheet)
      eligible.forEach(a => {
        const prev = current[a.id]
        if (prev) {
          next[a.id] = { ...prev, cleanSheet: !allChecked }
        }
      })
      return next
    })
  }

  function resetMatchForm() {
    setMatchOpponent('')
    setMatchTime('15:00')
    setMatchMeetingTime('')
    setMatchLocation('')
    setMatchDescription('')
    setMatchHideLineup(false)
    setMatchType('league')
    setMatchResult('')
    setMatchFormation('1-4-3-3')
    setMatchStatus('planned')
    setMatchCoachNote('')
    setMatchDraftStats({})
    setNewTacticalInputByPlayer({})
    setMatchModalAthleteId(null)
    setActivePitchSlotId('st')
    setEditingMatchId(null)
  }

  function startNewMatchBuilder() {
    resetMatchForm()
    setMatchDate(new Date().toLocaleDateString('en-CA'))
    setMatchesSubTab('builder')
  }

  function startEditMatch(match: MatchRecord, openAsCompleted = false) {
    setEditingMatchId(match.id)
    setMatchDate(match.date)
    setMatchTime(match.time ?? '15:00')
    setMatchMeetingTime(match.meetingTime ?? '')
    setMatchLocation(match.location ?? '')
    setMatchDescription(match.description ?? '')
    setMatchHideLineup(match.hideLineup === true)
    setMatchType(match.matchType ?? 'league')
    setMatchOpponent(match.opponent)
    setMatchResult(match.result === '—' ? '' : match.result)
    const formName = match.formation && FORMATIONS[match.formation] ? match.formation : '1-4-3-3'
    setMatchFormation(formName)
    setMatchStatus(openAsCompleted ? 'completed' : (match.status ?? 'completed'))
    setMatchCoachNote(match.coachPrivateNote ?? '')

    const slots = FORMATIONS[formName]
    const draftMap: typeof matchDraftStats = {}
    let autoSlotIdx = 0

    athletes.forEach(a => {
      const st = match.playerStats.find(ps => ps.athleteId === a.id)
      if (st) {
        let role: 'starter' | 'bench' = st.role ?? 'bench'
        let slotId = st.pitchSlotId
        let roleLabel = st.pitchRoleLabel

        if (!st.role && autoSlotIdx < slots.length && (st.minutes ?? 0) >= 45) {
          role = 'starter'
          slotId = slots[autoSlotIdx].id
          roleLabel = slots[autoSlotIdx].label
          autoSlotIdx += 1
        }

        draftMap[a.id] = {
          played: true,
          role,
          pitchSlotId: role === 'starter' ? slotId : undefined,
          pitchRoleLabel: role === 'starter' ? roleLabel : undefined,
          minutes: String(st.minutes ?? (role === 'starter' ? 90 : 0)),
          goals: String(st.goals ?? 0),
          goalBodyParts: st.goalBodyParts ?? [],
          assists: String(st.assists ?? 0),
          cleanSheet: Boolean(st.cleanSheet),
          coachGame: String(st.coachMatchGameRating ?? 7),
          coachEngagement: String(st.coachMatchEngagementRating ?? 8),
          beyondBonus: String(st.coachMatchBeyondScaleBonus ?? 0),
          coachPlayerNote: st.coachMatchPlayerNote ?? '',
          tacticalInstructions: st.tacticalInstructions ?? [],
          showTacticalToPlayer: Boolean(st.showTacticalToPlayer)
        }
      }
    })
    setMatchDraftStats(draftMap)
    setMatchModalAthleteId(null)
    setMatchesSubTab('builder')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function saveMatch(forceStatus?: 'planned' | 'completed') {
    if (!matchDate) {
      showToast('Wybierz datę meczu.', 'warning')
      return
    }
    if (!matchOpponent.trim()) {
      showToast('Wpisz nazwę przeciwnika.', 'warning')
      return
    }

    const finalMatchStatus = forceStatus ?? matchStatus
    const existingMatch =
      editingMatchId !== null ? matches.find(m => m.id === editingMatchId) : undefined

    const playerStats: MatchPlayerStat[] = athletes
      .filter(athlete => matchDraftStats[athlete.id]?.played)
      .map(athlete => {
        const draft = matchDraftStats[athlete.id]
        const prevPs = existingMatch?.playerStats.find(ps => ps.athleteId === athlete.id)
        const minutes =
          finalMatchStatus === 'completed'
            ? Math.max(0, Math.min(5000, Math.floor(Number(draft?.minutes) || 0)))
            : 0
        const goals =
          finalMatchStatus === 'completed'
            ? Math.max(0, Math.floor(Number(draft?.goals) || 0))
            : 0
        const assists =
          finalMatchStatus === 'completed'
            ? Math.max(0, Math.floor(Number(draft?.assists) || 0))
            : 0
        const isDefOrGk = athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'
        const cleanSheet =
          finalMatchStatus === 'completed' && isDefOrGk && Boolean(draft?.cleanSheet)
        const cGame = Math.min(10, Math.max(1, Number(draft?.coachGame) || 7))
        const cEng = Math.min(10, Math.max(1, Number(draft?.coachEngagement) || 8))
        const bonus = Math.max(0, Math.min(3, Number(draft?.beyondBonus) || 0))

        return {
          athleteId: athlete.id,
          role: draft?.role ?? 'bench',
          pitchSlotId: draft?.role === 'starter' ? draft?.pitchSlotId : undefined,
          pitchRoleLabel: draft?.role === 'starter' ? draft?.pitchRoleLabel : undefined,
          minutes,
          goals,
          goalBodyParts: draft?.goalBodyParts?.slice(0, goals).length
            ? draft.goalBodyParts.slice(0, goals)
            : undefined,
          assists,
          cleanSheet: cleanSheet || undefined,
          engagement: prevPs?.engagement,
          gameRating: prevPs?.gameRating,
          fatigue: prevPs?.fatigue,
          playerNote: prevPs?.playerNote,
          coachMatchGameRating: finalMatchStatus === 'completed' ? cGame : undefined,
          coachMatchEngagementRating: finalMatchStatus === 'completed' ? cEng : undefined,
          coachMatchBeyondScaleBonus:
            finalMatchStatus === 'completed' && bonus > 0 ? bonus : undefined,
          coachMatchPlayerNote: (draft?.coachPlayerNote ?? '').trim() || undefined,
          tacticalInstructions:
            draft?.tacticalInstructions && draft.tacticalInstructions.length > 0
              ? draft.tacticalInstructions
              : undefined,
          showTacticalToPlayer: Boolean(draft?.showTacticalToPlayer) || undefined
        }
      })

    if (playerStats.length === 0) {
      showToast('Przypisz przynajmniej jednego zawodnika na boisko lub na ławkę rezerwowych.', 'warning')
      return
    }

    const matchPayload: Omit<MatchRecord, 'id'> = {
      date: matchDate,
      time: matchTime.trim() || undefined,
      meetingTime: matchMeetingTime.trim() || undefined,
      location: matchLocation.trim() || undefined,
      description: matchDescription.trim() || undefined,
      hideLineup: matchHideLineup,
      matchType,
      opponent: matchOpponent.trim(),
      result: matchResult.trim() || '—',
      formation: matchFormation,
      status: finalMatchStatus,
      coachPrivateNote: matchCoachNote.trim() || undefined,
      playerStats
    }

    protectedChangesVersion.current += 1
    skipNextCloudPush.current = false
    if (editingMatchId !== null) {
      setMatches(current =>
        current.map(m =>
          m.id === editingMatchId
            ? { id: m.id, ...matchPayload, ...(m.setPieces ? { setPieces: m.setPieces } : {}), mvpVotes: m.mvpVotes ?? [] }
            : m
        )
      )
    } else {
      setMatches(current => [
        {
          id: Date.now(),
          ...matchPayload,
          mvpVotes: []
        },
        ...current
      ])
    }

    resetMatchForm()
    setMatchesSubTab('list')
    showToast(
      finalMatchStatus === 'planned'
        ? 'Zaplanowany mecz, skład i zadania taktyczne zostały zapisane!'
        : 'Mecz został zapisany wraz ze statystykami i rozliczeniem zadań!'
    )
  }

  function updateMatchTactics(id: number, patch: Pick<MatchRecord, 'hideLineup'> | Pick<MatchRecord, 'setPieces'>) {
    protectedChangesVersion.current += 1
    skipNextCloudPush.current = false
    setMatches(current => current.map(match => match.id === id ? { ...match, ...patch } : match))
  }

  function generateMatchPeriodSummary() {
    setSummaryDraft(null)
    setSummaryError('')

    if (!summaryStartDate || !summaryEndDate || summaryStartDate > summaryEndDate) {
      setSummaryError('Wybierz prawidłowy zakres dat: data początkowa nie może być późniejsza niż końcowa.')
      return
    }

    const formationSlots = FORMATIONS[summaryFormation]
    if (!formationSlots) {
      setSummaryError('Wybierz formację z dostępnej listy.')
      return
    }

    const sourceMatches = matches.filter(
      match =>
        (match.status ?? 'completed') === 'completed' &&
        !isRoundSummaryMatch(match) &&
        match.date >= summaryStartDate &&
        match.date <= summaryEndDate
    )

    if (sourceMatches.length === 0) {
      setSummaryError('W tym okresie nie znaleziono rozegranych meczów do podsumowania.')
      return
    }

    type PlayerPeriodAggregate = {
      athleteId: number
      minutes: number
      goals: number
      assists: number
      cleanSheets: number
      goalBodyParts: Array<GoalBodyPart | null>
      ratingTotal: number
      ratingSamples: number
    }

    const playerAggregates = new Map<number, PlayerPeriodAggregate>()
    const scoreMatches = sourceMatches.flatMap(match => {
      const score = getMatchScore(match.result)
      return score ? [score] : []
    })
    const totalScored = scoreMatches.reduce((sum, score) => sum + score.team, 0)
    const totalConceded = scoreMatches.reduce((sum, score) => sum + score.opponent, 0)
    let periodRatingTotal = 0
    let periodRatingSamples = 0

    sourceMatches.forEach(match => {
      match.playerStats.forEach(stat => {
        let aggregate = playerAggregates.get(stat.athleteId)
        if (!aggregate) {
          aggregate = {
            athleteId: stat.athleteId,
            minutes: 0,
            goals: 0,
            assists: 0,
            cleanSheets: 0,
            goalBodyParts: [],
            ratingTotal: 0,
            ratingSamples: 0
          }
          playerAggregates.set(stat.athleteId, aggregate)
        }

        const minutes = Number(stat.minutes)
        const goals = Math.max(0, Math.floor(Number(stat.goals) || 0))
        const assists = Math.max(0, Math.floor(Number(stat.assists) || 0))
        aggregate.minutes += Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0
        aggregate.goals += goals
        aggregate.assists += assists
        aggregate.cleanSheets += Math.max(
          0,
          Math.floor(Number(stat.periodCleanSheets ?? (stat.cleanSheet ? 1 : 0)) || 0)
        )
        if (Array.isArray(stat.goalBodyParts)) {
          aggregate.goalBodyParts.push(...stat.goalBodyParts.slice(0, goals))
        }

        const athlete = athletes.find(item => item.id === stat.athleteId) ?? {
          id: stat.athleteId,
          name: `Zawodnik ${stat.athleteId}`,
          position: 'Pomocnik'
        }
        const rating = getMatchPerformanceRating(stat, athlete)
        aggregate.ratingTotal += rating
        aggregate.ratingSamples += 1
        periodRatingTotal += rating
        periodRatingSamples += 1
      })
    })

    const rankedPlayers = [...playerAggregates.values()].sort((a, b) => {
      const athleteA = athletes.find(item => item.id === a.athleteId)
      const athleteB = athletes.find(item => item.id === b.athleteId)
      return (
        b.minutes - a.minutes ||
        (b.goals + b.assists) - (a.goals + a.assists) ||
        (athleteA?.name ?? `Zawodnik ${a.athleteId}`).localeCompare(
          athleteB?.name ?? `Zawodnik ${b.athleteId}`,
          'pl'
        )
      )
    })

    const playerStats: MatchPlayerStat[] = rankedPlayers.map((aggregate, index) => {
      const slot = formationSlots[index]
      const averageRating =
        aggregate.ratingSamples > 0
          ? Math.round((aggregate.ratingTotal / aggregate.ratingSamples) * 10) / 10
          : undefined

      return {
        athleteId: aggregate.athleteId,
        role: slot ? 'starter' : 'bench',
        pitchSlotId: slot?.id,
        pitchRoleLabel: slot?.label,
        minutes: aggregate.minutes,
        goals: aggregate.goals,
        goalBodyParts: aggregate.goalBodyParts.length ? aggregate.goalBodyParts : undefined,
        assists: aggregate.assists,
        cleanSheet: aggregate.cleanSheets > 0 || undefined,
        periodCleanSheets: aggregate.cleanSheets,
        periodAverageRating: averageRating,
        periodRatingSamples: aggregate.ratingSamples || undefined
      }
    })

    setSummaryDraft({
      startDate: summaryStartDate,
      endDate: summaryEndDate,
      formation: summaryFormation,
      sourceMatchCount: sourceMatches.length,
      scoredMatchesCount: scoreMatches.length,
      averageRating:
        periodRatingSamples > 0
          ? Math.round((periodRatingTotal / periodRatingSamples) * 10) / 10
          : null,
      ratingSamples: periodRatingSamples,
      playerStats
    })
    setSummaryResultInput(`${totalScored}:${totalConceded}`)
  }

  function saveMatchPeriodSummary() {
    if (!summaryDraft) return
    const score = getMatchScore(summaryResultInput)
    if (!score) {
      setSummaryError('Wynik musi mieć format liczba:liczba, np. 3:1.')
      showToast('Wynik musi mieć format liczba:liczba, np. 3:1.', 'warning')
      return
    }

    const newSummary: MatchRecord = {
      id: Date.now(),
      date: summaryDraft.endDate,
      opponent: `Podsumowanie rundy ${summaryDraft.startDate} – ${summaryDraft.endDate}`,
      result: `${score.team}:${score.opponent}`,
      formation: summaryDraft.formation,
      status: 'completed',
      coachPrivateNote:
        `Zbiorcze podsumowanie ${summaryDraft.startDate} – ${summaryDraft.endDate}; ` +
        `uwzględniono ${summaryDraft.sourceMatchCount} rozegranych meczów.`,
      periodAverageRating: summaryDraft.averageRating ?? undefined,
      periodRatingSamples: summaryDraft.ratingSamples || undefined,
      playerStats: summaryDraft.playerStats,
      mvpVotes: []
    }

    setMatches(current => [newSummary, ...current])
    setMatchTypeFilter('all')
    setSummaryDraft(null)
    setSummaryResultInput('')
    setSummaryError('')
    setMatchesSubTab('list')
    showToast('Podsumowanie okresu zostało zapisane jako nowy rekord meczu.')
  }

  function saveEditedCoachMatchNote(matchId: number) {
    setMatches(current =>
      current.map(m =>
        m.id === matchId
          ? { ...m, coachPrivateNote: editingMatchNoteText.trim() || undefined }
          : m
      )
    )
    setEditingMatchNoteId(null)
    setEditingMatchNoteText('')
    showToast('Notatka meczowa została zapisana.')
  }

  function savePostMatchComment() {
    if (!postMatchCommentTarget) return

    const comment = postMatchCommentDraft.trim()
    setMatches(current =>
      current.map(match =>
        match.id !== postMatchCommentTarget.matchId
          ? match
          : {
              ...match,
              playerStats: match.playerStats.map(stat =>
                stat.athleteId === postMatchCommentTarget.athleteId
                  ? { ...stat, coachMatchPlayerNote: comment || undefined }
                  : stat
              )
            }
      )
    )
    setPostMatchCommentTarget(null)
    setPostMatchCommentDraft('')
    showToast('Komentarz meczowy został zapisany.')
  }

  function castMatchMvpVote(matchId: number, candidateAthleteId: number) {
    if (loggedInAthleteId === null) return

    const match = matches.find(item => item.id === matchId)
    const isEligibleVoter = match?.playerStats.some(
      stat => stat.athleteId === loggedInAthleteId
    )
    const isValidCandidate = match?.playerStats.some(
      stat => stat.athleteId === candidateAthleteId
    )
    if (
      !match ||
      (match.status ?? 'completed') === 'planned' ||
      !isEligibleVoter ||
      !isValidCandidate
    ) {
      return
    }

    const previousVote = match.mvpVotes?.find(
      vote => vote.voterAthleteId === loggedInAthleteId
    )
    if (previousVote?.candidateAthleteId === candidateAthleteId) return
    if (previousVote && (previousVote.changeCount ?? 0) >= 1) {
      showToast('Wykorzystałeś jedyną możliwość zmiany głosu na MVP.', 'warning')
      return
    }

    setMatches(current =>
      current.map(item =>
        item.id !== matchId
          ? item
          : {
              ...item,
              mvpVotes: [
                ...(item.mvpVotes ?? []).filter(
                  vote => vote.voterAthleteId !== loggedInAthleteId
                ),
                {
                  voterAthleteId: loggedInAthleteId,
                  candidateAthleteId,
                  changeCount: previousVote ? (previousVote.changeCount ?? 0) + 1 : 0
                }
              ]
            }
      )
    )
    showToast(
      previousVote
        ? 'Twój głos został zmieniony. Nie możesz zmienić go ponownie.'
        : 'Twój głos na MVP meczu został zapisany. Możesz zmienić go jeszcze raz.'
    )
  }

  function deleteMatch(id: number) {
    if (window.confirm('Czy na pewno chcesz usunąć ten mecz i powiązane z nim statystyki?')) {
      setMatches(current => current.filter(m => m.id !== id))
      if (editingMatchId === id) {
        resetMatchForm()
        setMatchesSubTab('list')
      }
    }
  }

  function getMatchAverages(match: MatchRecord) {
    const engValues = match.playerStats
      .map(ps => ps.engagement)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))

    const fatValues = match.playerStats
      .map(ps => ps.fatigue)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))

    const avgEngagement =
      engValues.length > 0
        ? engValues.reduce((a, b) => a + b, 0) / engValues.length
        : null

    const avgFatigue =
      fatValues.length > 0
        ? fatValues.reduce((a, b) => a + b, 0) / fatValues.length
        : null

    return {
      avgEngagement,
      avgFatigue,
      responsesCount: Math.max(engValues.length, fatValues.length)
    }
  }

  function getMatchRankingRows(
    sortBy: 'points' | 'minutes' | 'goals' | 'assists' | 'cleanSheets' | 'matches' | 'engagement' | 'fatigue',
    includeZeroMatches = false,
    matchType: 'all' | 'league' | 'friendly' = 'all'
  ): MatchRankingRow[] {
    const completedMatches = matches.filter(
      m =>
        (m.status ?? 'completed') === 'completed' &&
        !isRoundSummaryMatch(m) &&
        (matchType === 'all' || m.matchType === matchType)
    )

    const rows = athletes
      .map(athlete => {
        let playedMatches = 0
        let totalMinutes = 0
        let totalGoals = 0
        let totalAssists = 0
        let totalWins = 0
        let totalCleanSheets = 0
        const engList: number[] = []
        const fatList: number[] = []

        const isDefOrGk = athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'

        completedMatches.forEach(match => {
          const stat = match.playerStats.find(ps => ps.athleteId === athlete.id)
          if (stat && ((stat.minutes ?? 0) > 0 || stat.goals > 0 || stat.assists > 0 || stat.cleanSheet || stat.role === 'starter')) {
            playedMatches += 1
            totalMinutes += stat.minutes ?? 0
            totalGoals += stat.goals
            totalAssists += stat.assists
            const score = getMatchScore(match.result)
            if (score && score.team > score.opponent) totalWins += 1
            if (stat.cleanSheet && (isDefOrGk || stat.cleanSheet)) {
              totalCleanSheets += 1
            }
            if (typeof stat.engagement === 'number') engList.push(stat.engagement)
            if (typeof stat.fatigue === 'number') fatList.push(stat.fatigue)
          }
        })

        const points = totalGoals + totalAssists
        const per90 = totalMinutes > 0 ? (points / totalMinutes) * 90 : 0
        const avgEngagement =
          engList.length > 0 ? engList.reduce((a, b) => a + b, 0) / engList.length : null
        const avgFatigue =
          fatList.length > 0 ? fatList.reduce((a, b) => a + b, 0) / fatList.length : null

        return {
          athleteId: athlete.id,
          athleteName: athlete.name,
          position: athlete.position,
          matches: playedMatches,
          minutes: totalMinutes,
          goals: totalGoals,
          assists: totalAssists,
          wins: totalWins,
          cleanSheets: totalCleanSheets,
          points,
          per90,
          avgEngagement,
          avgFatigue
        }
      })
      .filter(row => {
        if (includeZeroMatches) return true
        if (sortBy === 'engagement') return row.avgEngagement !== null
        if (sortBy === 'fatigue') return row.avgFatigue !== null
        return row.matches > 0
      })

    rows.sort((a, b) => {
      if (sortBy === 'minutes') {
        return (
          b.minutes - a.minutes ||
          b.matches - a.matches ||
          b.points - a.points ||
          a.athleteName.localeCompare(b.athleteName, 'pl')
        )
      }
      if (sortBy === 'goals') {
        return (
          b.goals - a.goals ||
          b.points - a.points ||
          b.minutes - a.minutes ||
          a.athleteName.localeCompare(b.athleteName, 'pl')
        )
      }
      if (sortBy === 'assists') {
        return (
          b.assists - a.assists ||
          b.points - a.points ||
          b.minutes - a.minutes ||
          a.athleteName.localeCompare(b.athleteName, 'pl')
        )
      }
      if (sortBy === 'cleanSheets') {
        return (
          b.cleanSheets - a.cleanSheets ||
          b.minutes - a.minutes ||
          b.matches - a.matches ||
          a.athleteName.localeCompare(b.athleteName, 'pl')
        )
      }
      if (sortBy === 'matches') {
        return (
          b.matches - a.matches ||
          b.minutes - a.minutes ||
          b.points - a.points ||
          a.athleteName.localeCompare(b.athleteName, 'pl')
        )
      }
      if (sortBy === 'engagement') {
        return (
          (b.avgEngagement ?? 0) - (a.avgEngagement ?? 0) ||
          b.matches - a.matches ||
          a.athleteName.localeCompare(b.athleteName, 'pl')
        )
      }
      if (sortBy === 'fatigue') {
        return (
          (b.avgFatigue ?? 0) - (a.avgFatigue ?? 0) ||
          b.matches - a.matches ||
          a.athleteName.localeCompare(b.athleteName, 'pl')
        )
      }
      return (
        b.points - a.points ||
        b.goals - a.goals ||
        b.cleanSheets - a.cleanSheets ||
        b.minutes - a.minutes ||
        a.athleteName.localeCompare(b.athleteName, 'pl')
      )
    })

    return rows.map((row, index) => ({
      ...row,
      place: index + 1
    }))
  }

  function setIndividualNorm(athleteId: number, testId: number, value: string) {
    const key = `${athleteId}-${testId}`

    setIndividualNorms(current => {
      const next = { ...current }

      if (value.trim() === '') {
        delete next[key]
      } else {
        const number = Number(value)
        if (Number.isFinite(number) && number > 0) next[key] = number
      }

      return next
    })
    if (value.trim() === '' || (Number.isFinite(Number(value)) && Number(value) > 0)) {
      showToast('Norma indywidualna została zapisana.')
    }
  }

  function getMeasurementAnalysis(measurement: Measurement, test: SportTest) {
    const left = bestAttempt(measurement.leftAttempts, test.direction)
    const right = bestAttempt(measurement.rightAttempts, test.direction)
    const best = bestAttempt(measurement.attempts, test.direction)

    let asymmetry: number | null = null
    let difference: number | null = null

    if (left !== null && right !== null) {
      difference = Math.abs(left - right)
      const largest = Math.max(Math.abs(left), Math.abs(right))
      asymmetry = largest === 0 ? 0 : difference / largest * 100
    }

    return { left, right, best, asymmetry, difference }
  }

  function getRankingRows(
    test: SportTest,
    metric: 'single' | 'left' | 'right' | 'asymmetry'
  ): RankingRow[] {
    const rows: Omit<RankingRow, 'place' | 'gap'>[] = athletes.flatMap(athlete => {
      const athleteMeasurements = measurements.filter(
        measurement =>
          measurement.athleteId === athlete.id &&
          measurement.testId === test.id
      )

      let values: number[] = []

      if (metric === 'single') {
        values = athleteMeasurements.flatMap(m => m.attempts ?? [])
      }

      if (metric === 'left') {
        values = athleteMeasurements.flatMap(m => m.leftAttempts ?? [])
      }

      if (metric === 'right') {
        values = athleteMeasurements.flatMap(m => m.rightAttempts ?? [])
      }

      if (metric === 'asymmetry') {
        const asymmetries = athleteMeasurements
          .map(m => getMeasurementAnalysis(m, test).asymmetry)
          .filter((value): value is number => value !== null)

        if (asymmetries.length === 0) return []

        return [{
          athleteId: athlete.id,
          athleteName: athlete.name,
          value: Math.min(...asymmetries)
        }]
      }

      const best = bestAttempt(values, test.direction)

      if (best === null) return []

      return [{
        athleteId: athlete.id,
        athleteName: athlete.name,
        value: best
      }]
    })

    const lowerIsBetter =
      metric === 'asymmetry' || test.direction === 'lower'

    rows.sort((a, b) => {
      const difference = lowerIsBetter
        ? a.value - b.value
        : b.value - a.value

      return difference || a.athleteName.localeCompare(b.athleteName, 'pl')
    })

    return rows.map((row, index) => ({
      ...row,
      place: index + 1,
      gap: index === 0
        ? null
        : Math.abs(rows[index - 1].value - row.value)
    }))
  }

  function renderRankingTable(
    title: string,
    rows: RankingRow[],
    unit: string
  ) {
    const positionRows =
      athletePositionFilter === 'Wszyscy'
        ? rows
        : rows.filter(
            row =>
              athletes.find(athlete => athlete.id === row.athleteId)?.position ===
              athletePositionFilter
          )
    const visibleRows =
      athletePositionFilter === 'Wszyscy'
        ? positionRows
        : positionRows.map((row, index) => ({
            ...row,
            place: index + 1,
            gap: index === 0 ? null : Math.abs(positionRows[index - 1].value - row.value)
          }))

    return (
      <div className="test-card">
        <h3 style={{ marginTop: 0 }}>{title}</h3>

        {visibleRows.length === 0 ? (
          <div className="empty-state">
            Brak zapisanych wyników dla tego zestawienia.
          </div>
        ) : (
          <div className="table-scroll">
            <div className="ranking-table-inner">
              <div className="ranking-header">
                <div>MIEJSCE</div>
                <div>ZAWODNIK</div>
                <div>WYNIK</div>
                <div>RÓŻNICA</div>
              </div>

              {visibleRows.map(row => (
                <div className="ranking-row" key={row.athleteId}>
                  <div className="ranking-place">
                    {row.place}.
                  </div>

                  <div className="ranking-athlete">
                    {row.athleteName}
                    {row.proofImage && (
                      <button
                        type="button"
                        onClick={() => setPreviewImage(row.proofImage!)}
                        style={{
                          marginLeft: 8,
                          background: '#2c1810',
                          border: '1px solid #9a3412',
                          color: '#fdba74',
                          borderRadius: 6,
                          padding: '2px 7px',
                          fontSize: 11,
                          fontWeight: 700
                        }}
                      >
                        📷 Dowód
                      </button>
                    )}
                    {row.note && (
                      <div className="small-label" style={{ fontStyle: 'italic', marginTop: 2 }}>
                        „{row.note}”
                      </div>
                    )}
                  </div>

                  <div className="ranking-value">
                    {formatNumber(row.value)} {unit}
                  </div>

                  <div className="ranking-gap">
                    {row.gap === null
                      ? '—'
                      : `${formatNumber(row.gap)} ${unit}`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  function openSeasonStatsEditor(
    athleteId: number,
    matchType: 'all' | 'league' | 'friendly'
  ) {
    const completedMatches = matches.filter(
      match =>
        (match.status ?? 'completed') === 'completed' &&
        !isRoundSummaryMatch(match) &&
        (matchType === 'all' || match.matchType === matchType)
    )
    const drafts: Record<number, SeasonMatchStatDraft> = {}

    completedMatches.forEach(match => {
      const stat = match.playerStats.find(item => item.athleteId === athleteId)
      drafts[match.id] = {
        included: Boolean(stat),
        minutes: String(stat?.minutes ?? 0),
        goals: String(stat?.goals ?? 0),
        assists: String(stat?.assists ?? 0),
        cleanSheet: Boolean(stat?.cleanSheet)
      }
    })

    setSeasonStatsDrafts(drafts)
    setSeasonStatsEditorAthleteId(athleteId)
  }

  function saveSeasonStatsEditor() {
    if (seasonStatsEditorAthleteId === null) return

    const athlete = athletes.find(item => item.id === seasonStatsEditorAthleteId)
    if (!athlete) return

    const isDefOrGk = athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'
    const parseStatValue = (value: string, max: number) => {
      const parsed = Number(value)
      if (!Number.isFinite(parsed)) return 0
      return Math.max(0, Math.min(max, Math.floor(parsed)))
    }

    setMatches(current =>
      current.map(match => {
        const draft = seasonStatsDrafts[match.id]
        if (!draft) return match

        const stat = match.playerStats.find(item => item.athleteId === athlete.id)
        if (!stat && !draft.included) return match

        const updatedStat: MatchPlayerStat = {
          ...(stat ?? {
            athleteId: athlete.id,
            role: 'bench' as const,
            goals: 0,
            assists: 0
          }),
          minutes: parseStatValue(draft.minutes, 5000),
          goals: parseStatValue(draft.goals, Number.MAX_SAFE_INTEGER),
          assists: parseStatValue(draft.assists, Number.MAX_SAFE_INTEGER),
          cleanSheet: isDefOrGk && draft.cleanSheet ? true : undefined
        }
        updatedStat.goalBodyParts = stat?.goalBodyParts?.slice(0, updatedStat.goals)

        return {
          ...match,
          playerStats: stat
            ? match.playerStats.map(item =>
                item.athleteId === athlete.id ? updatedStat : item
              )
            : [...match.playerStats, updatedStat]
        }
      })
    )

    setSeasonStatsEditorAthleteId(null)
    setSeasonStatsDrafts({})
    showToast('Statystyki sezonu zostały zapisane.')
  }

  function updateSeasonStatsDraft(
    matchId: number,
    updates: Partial<SeasonMatchStatDraft>
  ) {
    setSeasonStatsDrafts(current => {
      const draft = current[matchId]
      if (!draft) return current
      return {
        ...current,
        [matchId]: { ...draft, ...updates }
      }
    })
  }

  function closeSeasonStatsEditor() {
    setSeasonStatsEditorAthleteId(null)
    setSeasonStatsDrafts({})
  }

  function renderSeasonStatsTable(
    sortKey: 'points' | 'minutes' | 'goals' | 'assists' | 'cleanSheets' | 'matches' = 'points',
    showAllPlayers = false,
    matchType: 'all' | 'league' | 'friendly' = 'all',
    editable = false
  ) {
    const fullRanking = getMatchRankingRows(sortKey, showAllPlayers, matchType)
    const positionRanking =
      athletePositionFilter === 'Wszyscy'
        ? fullRanking
        : fullRanking.filter(row => row.position === athletePositionFilter)
    const ranking =
      athletePositionFilter === 'Wszyscy'
        ? positionRanking
        : positionRanking.map((row, index) => ({
            ...row,
            place: index + 1
          }))

    if (ranking.length === 0) {
      return (
        <div className="empty-state">
          Brak rozegranych meczów lub zawodników. Dodaj pierwszy mecz w zakładce <strong>Mecze</strong>, aby wygenerować statystyki sezonu.
        </div>
      )
    }

    return (
      <div className="test-card" style={{ padding: '14px 18px' }}>
        <div className="table-scroll">
          <div className="match-table-inner">
            <div className="match-rank-header">
              <div>MIEJSCE</div>
              <div>ZAWODNIK</div>
              <div className="num-col">MECZE</div>
              <div className="num-col">MINUTY</div>
              <div className="num-col">BR.</div>
              <div className="num-col">AS.</div>
              <div className="num-col">🧤 CZ. KONTA</div>
              <div className="num-col">PKT (B+A)</div>
            </div>

            {ranking.map(row => {
              const isDefOrGk = row.position === 'Bramkarz' || row.position === 'Obrońca'
              return (
                <div className="match-rank-row" key={row.athleteId}>
                  <div className="ranking-place">{row.place}.</div>
                  <div className="ranking-athlete">
                    <div style={{ color: '#ffffff' }}>{row.athleteName}</div>
                    <div className="small-label" style={{ fontSize: 11, marginTop: 2 }}>{row.position}</div>
                    {editable && (
                      <button
                        type="button"
                        className="secondary"
                        style={{ padding: '4px 8px', fontSize: 11, marginTop: 7 }}
                        onClick={() => openSeasonStatsEditor(row.athleteId, matchType)}
                      >
                        ✏️ Edytuj dane meczowe
                      </button>
                    )}
                  </div>
                  <div className="num-col">{row.matches}</div>
                  <div className="num-col" style={{ fontWeight: 700, color: '#e4e4e7' }}>
                    {row.minutes}&apos;
                  </div>
                  <div className="num-col" style={{ fontWeight: 800, color: '#ffffff' }}>{row.goals}</div>
                  <div className="num-col" style={{ fontWeight: 800, color: '#ffffff' }}>{row.assists}</div>
                  <div
                    className="num-col"
                    style={{
                      fontWeight: 800,
                      color: row.cleanSheets > 0 ? '#fdba74' : isDefOrGk ? '#a1a1aa' : '#52525b'
                    }}
                  >
                    {isDefOrGk || row.cleanSheets > 0 ? row.cleanSheets : '—'}
                  </div>
                  <div className="num-col">
                    <span className="points-pill">{row.points}</span>
                    {row.minutes > 0 && (
                      <div className="small-label" style={{ fontSize: 10, marginTop: 3 }}>
                        {row.per90.toFixed(2)} / 90&apos;
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  function getAsymmetryColor(value: number) {
    if (value <= asymmetrySettings.greenMax) return '#86efac'
    if (value <= asymmetrySettings.yellowMax) return '#fcd34d'
    return '#fca5a5'
  }

  function getAsymmetryLabel(value: number) {
    if (value <= asymmetrySettings.greenMax) return 'niewielka'
    if (value <= asymmetrySettings.yellowMax) return 'umiarkowana'
    return 'duża'
  }

  function renderNormStatus(value: number, norm: number, test: SportTest) {
    const difference = getDifference(value, norm, test.direction)
    const passed = difference <= 0

    return (
      <div style={{
        marginTop: 10,
        padding: 12,
        borderRadius: 9,
        background: passed ? '#12372d' : '#48232c',
        border: `1px solid ${passed ? '#21634b' : '#783743'}`,
        color: passed ? '#86efac' : '#fecaca',
        fontSize: 13
      }}>
        <strong>{passed ? '✓ Norma spełniona' : '✕ Norma niespełniona'}</strong>
        <div style={{ marginTop: 5 }}>
          {passed
            ? `Wynik lepszy od normy o ${formatNumber(Math.abs(difference))} ${test.unit}.`
            : `Brakuje ${formatNumber(difference)} ${test.unit} do wymaganej normy.`}
        </div>
      </div>
    )
  }

  function renderSharedMonthCalendar(isCoachView: boolean) {
    const cells = buildMonthCells(calMonthDate.year, calMonthDate.month)
    const selectedDayItems = unifiedCalendarItems.filter(it => it.date === calSelectedDate)

    return (
      <div className="cal-layout">
        <div className="panel" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <div>
              <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
                HARMONOGRAM DRUŻYNY • NA ŻYWO
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: 21 }}>
                📅 {POLISH_MONTHS[calMonthDate.month]} {calMonthDate.year}
              </h2>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="secondary"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={() => changeCalendarMonth(-1)}
              >
                ◀ Poprzedni
              </button>
              <button
                type="button"
                className="secondary"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={jumpCalendarToToday}
              >
                Dziś
              </button>
              <button
                type="button"
                className="secondary"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={() => changeCalendarMonth(1)}
              >
                Następny ▶
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 14, fontSize: 11 }}>
            <span style={{ color: '#fdba74', fontWeight: 700 }}>🟠 Mecze</span>
            <span style={{ color: '#86efac', fontWeight: 700 }}>🟢 Treningi</span>
            <span style={{ color: '#93c5fd', fontWeight: 700 }}>🔵 Odprawy / Wydarzenia</span>
          </div>

          <div className="cal-weekdays">
            {['PON', 'WT', 'ŚR', 'CZW', 'PT', 'SOB', 'ND'].map(dayName => (
              <div key={dayName} className="cal-weekday-cell">
                {dayName}
              </div>
            ))}
          </div>

          <div className="cal-grid">
            {cells.map(cell => {
              const dayItems = unifiedCalendarItems.filter(it => it.date === cell.dateStr)
              const isSelected = cell.dateStr === calSelectedDate
              const isToday = cell.dateStr === todayIso

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setCalSelectedDate(cell.dateStr)}
                  className={`cal-day-cell ${!cell.inMonth ? 'outside' : ''} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                >
                  <div className="cal-day-top">
                    <span className="cal-day-num">{cell.dayNumber}</span>
                    {isToday && <span className="cal-today-dot">DZIŚ</span>}
                  </div>

                  <div className="cal-events-stack">
                    {dayItems.slice(0, 3).map(ev => (
                      <div
                        key={ev.uid}
                        title={ev.fullTitle}
                        className={`cal-pill cal-pill-${ev.sourceType}`}
                      >
                        {ev.shortLabel}
                      </div>
                    ))}
                    {dayItems.length > 3 && (
                      <div className="cal-more-label">+{dayItems.length - 3} więcej</div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="cal-side-col">
          <div className="panel" style={{ marginBottom: 16 }}>
            <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
              WYBRANY DZIEŃ
            </div>
            <h3 style={{ margin: '6px 0 12px', fontSize: 18 }}>📌 {calSelectedDate}</h3>

            {selectedDayItems.length === 0 ? (
              <div className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
                Brak zaplanowanych wydarzeń w tym dniu.
              </div>
            ) : (
              selectedDayItems.map(ev => (
                <div
                  key={ev.uid}
                  style={{
                    padding: '11px 12px',
                    borderRadius: 10,
                    background: '#0c0a09',
                    border: '1px solid #2e2521',
                    marginBottom: 10
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <span className={`cal-pill cal-pill-${ev.sourceType}`} style={{ display: 'inline-block', marginBottom: 5 }}>
                        {ev.sourceType === 'match'
                          ? ev.matchType === 'friendly'
                            ? '🤝 Sparing'
                            : ev.matchType === 'league'
                              ? '🏆 Mecz ligowy'
                              : '🏆 Mecz'
                          : ev.sourceType === 'training'
                            ? '⚽ Trening'
                            : ev.sourceType === 'briefing'
                              ? '📋 Odprawa'
                              : '📌 Wydarzenie'}
                        {ev.time ? ` • ${ev.time}` : ''}
                      </span>
                      <div style={{ fontWeight: 800, fontSize: 14, color: '#ffffff' }}>
                        {ev.fullTitle}
                      </div>
                      {ev.subtitle && (
                        <div className="muted" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                          {ev.subtitle}
                        </div>
                      )}
                      {ev.sourceType === 'match' && ev.description && (
                        <div style={{ fontSize: 13, marginTop: 8, whiteSpace: 'pre-wrap' }}>
                          <strong>Opis meczu:</strong> {ev.description}
                        </div>
                      )}
                      {ev.sourceType === 'match' && (ev.meetingTime || ev.location) && (
                        <div className="muted" style={{ fontSize: 12, marginTop: 5, lineHeight: 1.5 }}>
                          {ev.meetingTime && <div>🕒 Zbiórka: {ev.meetingTime}</div>}
                          {ev.location && <div>📍 Miejsce: {ev.location}</div>}
                        </div>
                      )}
                    </div>

                    {isCoachView && (ev.sourceType === 'briefing' || ev.sourceType === 'event') && (
                      <button
                        type="button"
                        className="danger"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => deleteCustomCalendarEvent(ev.sourceId)}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {isCoachView && ev.sourceType === 'match' && (
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="secondary"
                        style={{ padding: '5px 10px', fontSize: 11 }}
                        onClick={() => {
                          const target = matches.find(m => m.id === ev.sourceId)
                          setActive('Mecze')
                          if (target) startEditMatch(target, false)
                        }}
                      >
                        ✏️ Edytuj mecz, opis i skład →
                      </button>
                    </div>
                  )}

                  {isCoachView && ev.sourceType === 'training' && (
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="secondary"
                        style={{ padding: '5px 10px', fontSize: 11 }}
                        onClick={() => {
                          const target = trainingNotes.find(t => t.id === ev.sourceId)
                          setActive('Treningi')
                          if (target) startEditTrainingNote(target, false)
                        }}
                      >
                        📋 Otwórz konspekt treningu →
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {isCoachView && (
            <div className="panel" style={{ marginBottom: 0 }}>
              <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
                DODAJ DO KALENDARZA ({calSelectedDate})
              </div>
              <h3 style={{ margin: '6px 0 8px', fontSize: 17 }}>+ Nowy wpis w kalendarzu</h3>
              <p className="muted" style={{ fontSize: 12, marginTop: 0, lineHeight: 1.5 }}>
                Wszystkie wpisy od razu widzą zawodnicy w swoim kalendarzu.
              </p>

              <label style={{ display: 'block', marginTop: 10 }}>
                <span className="muted" style={{ fontSize: 12 }}>Rodzaj wydarzenia</span>
                <select
                  className="field"
                  value={calNewType}
                  onChange={e => {
                    const nextType = e.target.value as 'match' | 'training' | 'briefing' | 'event'
                    setCalNewType(nextType)
                    if (nextType === 'match') setCalNewTime('15:00')
                    else if (nextType === 'training') setCalNewTime('18:30')
                    else setCalNewTime('19:00')
                  }}
                >
                  <option value="match">🏆 Mecz zaplanowany (trafia też do Mecze)</option>
                  <option value="training">⚽ Trening (trafia też do Treningi)</option>
                  <option value="briefing">📋 Odprawa taktyczna / analiza</option>
                  <option value="event">📌 Inne wydarzenie drużynowe</option>
                </select>
              </label>

              <label style={{ display: 'block', marginTop: 10 }}>
                <span className="muted" style={{ fontSize: 12 }}>
                  {calNewType === 'match' ? 'Godzina rozpoczęcia meczu' : 'Godzina'}
                </span>
                <input
                  className="field"
                  type="time"
                  value={calNewTime}
                  onChange={e => setCalNewTime(e.target.value)}
                />
              </label>

              {calNewType === 'match' && (
                <>
                  <label style={{ display: 'block', marginTop: 10 }}>
                    <span className="muted" style={{ fontSize: 12 }}>Rodzaj meczu</span>
                    <select
                      className="field"
                      value={calNewMatchType}
                      onChange={e => setCalNewMatchType(e.target.value as 'league' | 'friendly')}
                    >
                      <option value="league">🏆 Mecz ligowy</option>
                      <option value="friendly">🤝 Sparing</option>
                    </select>
                  </label>
                  <label style={{ display: 'block', marginTop: 10 }}>
                    <span className="muted" style={{ fontSize: 12 }}>Godzina zbiórki</span>
                    <input
                      className="field"
                      type="time"
                      value={calNewMeetingTime}
                      onChange={e => setCalNewMeetingTime(e.target.value)}
                    />
                  </label>
                  <label style={{ display: 'block', marginTop: 10 }}>
                    <span className="muted" style={{ fontSize: 12 }}>Miejsce rozegrania meczu</span>
                    <input
                      className="field"
                      value={calNewLocation}
                      onChange={e => setCalNewLocation(e.target.value)}
                      placeholder="Np. Stadion Rudzik, boisko główne"
                    />
                  </label>
                </>
              )}

              <label style={{ display: 'block', marginTop: 10 }}>
                <span className="muted" style={{ fontSize: 12 }}>
                  {calNewType === 'match'
                    ? 'Przeciwnik'
                    : calNewType === 'training'
                      ? 'Temat treningu'
                      : 'Tytuł wydarzenia'}
                </span>
                <input
                  className="field"
                  value={calNewTitle}
                  onChange={e => setCalNewTitle(e.target.value)}
                  placeholder={
                    calNewType === 'match'
                      ? 'Np. Orzeł Rzeszów'
                      : calNewType === 'training'
                        ? 'Np. Trening taktyczny przed meczem'
                        : 'Np. Odprawa wideo przed kolejką'
                  }
                />
              </label>

              <label style={{ display: 'block', marginTop: 10 }}>
                <span className="muted" style={{ fontSize: 12 }}>
                  {calNewType === 'match' ? 'Opis meczu / wytyczne przedmeczowe (opcjonalnie)' : 'Miejsce / krótki opis (opcjonalnie)'}
                </span>
                <textarea
                  className="field"
                  rows={2}
                  maxLength={calNewType === 'match' ? 2000 : undefined}
                  value={calNewDesc}
                  onChange={e => setCalNewDesc(e.target.value)}
                  placeholder="Np. Zbiórka 45 min przed meczem w szatni..."
                />
              </label>

              <div style={{ marginTop: 14 }}>
                <button type="button" className="primary" style={{ width: '100%' }} onClick={addCalendarEventFromCoach}>
                  + Dodaj do kalendarza
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }
  function getPageTitle() {
    if (selectedAthlete) return `Profil: ${selectedAthlete.name}`
    if (active === 'Testy sportowe' && testCategoryView !== 'all') {
      return TEST_CATEGORY_LABELS[testCategoryView]
    }
    if (active === 'Analityka' && analyticsSection !== null) {
      if (analyticsSection === 'matches') return 'Analityka: Mecze i Statystyki Sezonu'
      if (analyticsSection === 'physical') return 'Analityka: Testy i trening fizyczny'
      if (analyticsSection === 'technical') return 'Analityka: Testy techniczne'
      if (analyticsSection === 'trainings') return 'Analityka: Dziennik Treningów'
    }
    if (active === 'Kalendarz') return 'Kalendarz Drużyny (Trener i Zawodnicy)'
    if (active === 'Statystyki sezonu') return 'Statystyki sezonu (Kadra Seniorów)'
    if (active === 'Cele zawodników') return 'Cele zawodników na sezon'
    if (active === 'Treningi') return 'Treningi (Konspekty, Wygrane i Podsumowania)'
    if (active === 'Wyzwania') return 'Wyzwania Drużyny'
    if (active === 'Forma zawodników') return 'Forma zawodników (0–100 pkt i Poprzednia Runda)'
    if (active === 'Mecze') return 'Mecze, Składy i Zadania Taktyczne'
    return active
  }

  const visibleTests = tests.filter(
    test => testCategoryView === 'all' || getSportTestCategory(test) === testCategoryView
  )

  const visibleMeasurementTests = tests.filter(
    test => test.template !== 'rast' &&
      (measurementCategoryFilter === 'all' || getSportTestCategory(test) === measurementCategoryFilter)
  )
  const selectedAthleteTestSummaries = selectedAthlete
    ? tests.flatMap(test => {
        const latestMeasurement = measurements
          .filter(measurement => measurement.athleteId === selectedAthlete.id && measurement.testId === test.id)
          .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)[0]
        return latestMeasurement
          ? [{ test, measurement: latestMeasurement, analysis: getMeasurementAnalysis(latestMeasurement, test) }]
          : []
      }).sort((a, b) => b.measurement.date.localeCompare(a.measurement.date) || b.measurement.id - a.measurement.id)
    : []
  const visibleSelectedAthleteTestSummaries = selectedAthleteTestSummaries.filter(
    item => athleteTestCategoryFilter === 'all' ||
      getSportTestCategory(item.test) === athleteTestCategoryFilter
  )
  const visibleAthleteNormTests = selectedAthlete
    ? tests.filter(test => athleteTestCategoryFilter === 'all' ||
      getSportTestCategory(test) === athleteTestCategoryFilter)
    : []

  const physicalTests = tests.filter(test => (test.category ?? 'physical') === 'physical')
  const technicalTests = tests.filter(test => test.category === 'technical')

  const completedMatchesOnly = matches.filter(
    m => (m.status ?? 'completed') === 'completed' && !isRoundSummaryMatch(m)
  )

  const totalTeamCleanSheets = completedMatchesOnly.reduce(
    (sum, m) => sum + (m.playerStats.some(ps => ps.cleanSheet) ? 1 : 0),
    0
  )

  const ratedTrainings = trainingNotes.filter(
    t => (t.status ?? 'completed') === 'completed' && typeof t.rating === 'number'
  )
  const avgTrainingRating =
    ratedTrainings.length > 0
      ? ratedTrainings.reduce((sum, t) => sum + (t.rating ?? 0), 0) / ratedTrainings.length
      : null

  const activeChallenges = challenges.filter(c => c.active)
  const featuredChallenge = activeChallenges[0] ?? challenges[0] ?? null
  const seasonStatsByAthlete = new Map(
    getMatchRankingRows('points', true).map(row => [row.athleteId, row])
  )
  const seasonGoalsWithProgress = seasonGoals.flatMap(goal => {
    const athlete = athletes.find(item => item.id === goal.athleteId)
    const stats = seasonStatsByAthlete.get(goal.athleteId)
    if (!athlete || !stats) return []

    const progress = getSeasonGoalProgress(goal, stats)
    return progress.length > 0 ? [{ athlete, progress }] : []
  })
  const seasonGoalsCompletedCount = seasonGoalsWithProgress.filter(
    item => item.progress.every(goal => goal.remaining === 0)
  ).length
  const visibleSeasonGoalsWithProgress = seasonGoalsWithProgress
    .filter(({ athlete, progress }) => {
      const isCompleted = progress.every(goal => goal.remaining === 0)
      const matchesStatus =
        seasonGoalStatusFilter === 'all' ||
        (seasonGoalStatusFilter === 'completed' && isCompleted) ||
        (seasonGoalStatusFilter === 'in-progress' && !isCompleted)
      const matchesPosition =
        seasonGoalPositionFilter === 'Wszyscy' || athlete.position === seasonGoalPositionFilter
      const matchesSearch = athlete.name
        .toLocaleLowerCase()
        .includes(seasonGoalSearch.trim().toLocaleLowerCase())
      return matchesStatus && matchesPosition && matchesSearch
    })
    .sort((a, b) => a.athlete.name.localeCompare(b.athlete.name, 'pl'))

  const liveWeeklyEntries = activeAthletes.map(a =>
    calculateLiveWeeklyRating(a, weekStartInput, weekEndInput)
  )
  const liveGroupAverage =
    liveWeeklyEntries.length > 0
      ? Math.round(
          liveWeeklyEntries.reduce(
            (sum, e) => sum + (e.displayRating ?? e.finalRating),
            0
          ) / liveWeeklyEntries.length
        )
      : null

  const { rows: overallRatingRows, overallGroupAverage } = getOverallPlayerRatings()
  const positionFilteredOverallRatingRows =
    athletePositionFilter === 'Wszyscy'
      ? overallRatingRows
      : overallRatingRows
          .filter(row => row.position === athletePositionFilter)
          .map((row, index) => ({ ...row, place: index + 1 }))

  return {
    active,
    activeAthletes,
    activeChallenges,
    activePitchSlotId,
    addArrival,
    addDeparture,
    addDraftTacticalInstruction,
    analyticsSection,
    approveArrival,
    approveDeparture,
    arrivals,
    assignPlayerToBench,
    assignPlayerToPitchSlot,
    asymmetrySettings,
    athletePinInput,
    athletePositionFilter,
    athleteTestCategoryFilter,
    athletes,
    attemptsInput,
    avgTrainingRating,
    batchTrainingsCount,
    batchWeekMonday,
    calculateLiveWeeklyRating,
    castMatchMvpVote,
    chDescription,
    chDirection,
    chEndDate,
    chMode,
    chRequirePhoto,
    chStartDate,
    chTitle,
    chUnit,
    challenges,
    cleanupApprovedDeparture,
    closeSeasonStatsEditor,
    cloudErrorMsg,
    cloudPushFailed,
    cloudStatus,
    coachChEntryAthleteId,
    coachChEntryValue,
    coachPin,
    completedMatchesOnly,
    copyChallengeLink,
    copySurveyLink,
    createChallenge,
    deleteAthlete,
    deleteChallenge,
    deleteMatch,
    deleteTest,
    deleteTrainingNote,
    deleteWeeklyRatingRecord,
    departures,
    displayAthletesByPosition,
    editAthlete,
    editTest,
    editingId,
    editingMatchId,
    editingMatchNoteId,
    editingMatchNoteText,
    editingTestId,
    editingTrainingId,
    effectiveWeekPlannedSessions,
    effectiveWinterMode,
    exportBackupFile,
    featuredChallenge,
    formSubTab,
    gateCoachPinError,
    gateCoachPinInput,
    generateBatchWeekTrainings,
    generateMatchPeriodSummary,
    getAsymmetryColor,
    getAsymmetryLabel,
    getAutoTrainingWeekStats,
    getAvatarBodyPartTestResults,
    getAvatarGoalTotals,
    getChallengeRankingRows,
    getMatchAverages,
    getMeasurementAnalysis,
    getPageTitle,
    feedbackRead,
    getPreviousRoundFormForAthlete,
    getRankingRows,
    getStatsConsentStatus,
    handleCoachGateLogin,
    handleFormationChange,
    handlePlayerChallengePhotoUpload,
    handlePortalLogin,
    handleTrainingImagesUpload,
    hasDepartureData,
    importBackupFile,
    incrementAllAthletesAttendance,
    individualNorms,
    injuredAthletes,
    latePenaltyPerSession,
    leftAttemptsInput,
    liveGroupAverage,
    loadWeekIntoDraft,
    lockCoachPanel,
    loggedInAthleteId,
    logoutFromPlayerPortal,
    matchCoachNote,
    matchDate,
    matchDescription,
    matchHideLineup,
    matchDraftStats,
    matchFormation,
    matchLocation,
    matchMeetingTime,
    matchModalAthleteId,
    matchOpponent,
    matchResult,
    matchStatus,
    matchTime,
    matchType,
    matchTypeFilter,
    matches,
    matchesSubTab,
    measurementCategoryFilter,
    measurementDate,
    measurementTestId,
    measurements,
    name,
    newTacticalInputByPlayer,
    openPlayerPortal,
    openStatsConsentInfo,
    overallGroupAverage,
    overallRatingRows,
    physicalTests,
    pinAttemptInput,
    pinError,
    pinModalOpen,
    playerChallengeCompleted,
    playerChallengeId,
    playerChallengeNote,
    playerChallengePhoto,
    playerChallengeValue,
    playerDisplayNameDraft,
    playerOpenTestEntryId,
    playerPortalTab,
    playerSessionDrafts,
    playerShirtNumberDraft,
    playerTestAttemptsInput,
    playerTestCategoryFilter,
    playerTestDateInput,
    playerTestLeftInput,
    playerTestRightInput,
    playerTrainWeekStart,
    playerTrainingSurveys,
    portalLoginAthleteId,
    portalLoginError,
    portalLoginPinInput,
    position,
    positionFilteredOverallRatingRows,
    positionNeeds,
    postMatchCommentDraft,
    postMatchCommentTarget,
    previewImage,
    protectedChangesVersion,
    pullFromCloud,
    rastOpen,
    ratedTrainings,
    ratingModalAthleteId,
    removeChallengeEntry,
    removeDraftTacticalInstruction,
    removeDraftTrainingImage,
    removePlayerFromSquad,
    renderNormStatus,
    renderRankingTable,
    renderSeasonStatsTable,
    renderSharedMonthCalendar,
    renderStatsConsentModal,
    renderToast,
    requestCoachPanelAccess,
    resetMatchForm,
    resetTestForm,
    resetTrainingForm,
    resolvedPrevRoundMatch,
    returnToPlay,
    rightAttemptsInput,
    roleGateStep,
    saveAthlete,
    saveCoachChallengeEntry,
    saveEditedCoachMatchNote,
    saveMatch,
    saveMatchPeriodSummary,
    saveMeasurement,
    savePlayerAvatarProfile,
    savePlayerSeasonGoals,
    savePostMatchComment,
    saveRastMeasurement,
    saveSeasonStatsEditor,
    saveTest,
    saveTrainingNote,
    saveWeeklyRatingRecord,
    seasonGoalDraft,
    seasonGoalPositionFilter,
    seasonGoalSearch,
    seasonGoalStatusFilter,
    seasonGoalsCompletedCount,
    seasonGoalsWithProgress,
    seasonMatchFilter,
    seasonShowPlayersWithoutAppearances,
    seasonStatsByAthlete,
    seasonStatsDrafts,
    seasonStatsEditorAthleteId,
    selectedAthlete,
    selectedAthleteTestSummaries,
    selectedAvatarBodyPart,
    setActive,
    setActivePitchSlotId,
    setAllAthletesFullAttendance,
    setAllTrainingAthletesEngagement,
    setAllTrainingAthletesPresent,
    setAnalyticsSection,
    setAsymmetrySettings,
    setAthleteAttendedSessions,
    setAthletePinInput,
    setAthletePositionFilter,
    setAthleteTestCategoryFilter,
    setAttemptsInput,
    setBatchTrainingsCount,
    setBatchWeekMonday,
    setChDescription,
    setChDirection,
    setChEndDate,
    setChMode,
    setChRequirePhoto,
    setChStartDate,
    setChTitle,
    setChUnit,
    setCloudRetry,
    setCoachChEntryAthleteId,
    setCoachChEntryValue,
    setCoachPin,
    setDraftTacticalStatus,
    setEditingId,
    setEditingMatchNoteId,
    setEditingMatchNoteText,
    setFormSubTab,
    setFeedbackRead,
    setGateCoachPinError,
    setGateCoachPinInput,
    setIndividualNorm,
    setLatePenaltyPerSession,
    setLeftAttemptsInput,
    setMatchCoachNote,
    setMatchDate,
    setMatchDescription,
    setMatchHideLineup,
    setMatchLocation,
    setMatchMeetingTime,
    setMatchModalAthleteId,
    setMatchOpponent,
    setMatchResult,
    setMatchStatus,
    setMatchTime,
    setMatchType,
    setMatchTypeFilter,
    setMatchesSubTab,
    setMeasurementCategoryFilter,
    setMeasurementDate,
    setMeasurementTestId,
    setName,
    setNewTacticalInputByPlayer,
    setPinAttemptInput,
    setPinModalOpen,
    setPlayerChallengeCompleted,
    setPlayerChallengeId,
    setPlayerChallengeNote,
    setPlayerChallengePhoto,
    setPlayerChallengeValue,
    setPlayerDisplayNameDraft,
    setPlayerOpenTestEntryId,
    setPlayerPortalTab,
    setPlayerSessionDrafts,
    setPlayerShirtNumberDraft,
    setPlayerTestAttemptsInput,
    setPlayerTestCategoryFilter,
    setPlayerTestDateInput,
    setPlayerTestLeftInput,
    setPlayerTestRightInput,
    setPlayerTrainWeekStart,
    setPlayerTrainingSessionPresence,
    setPortalLoginAthleteId,
    setPortalLoginError,
    setPortalLoginPinInput,
    setPosition,
    setPositionNeeds,
    setPostMatchCommentDraft,
    setPostMatchCommentTarget,
    setPrevRoundMatchId,
    setPreviewImage,
    setRastOpen,
    setRatingModalAthleteId,
    setRightAttemptsInput,
    setRoleGateStep,
    setSeasonGoalDraft,
    setSeasonGoalPositionFilter,
    setSeasonGoalSearch,
    setSeasonGoalStatusFilter,
    setSeasonMatchFilter,
    setSeasonShowPlayersWithoutAppearances,
    setSelectedAthlete,
    setSelectedAvatarBodyPart,
    setShowReturnToPlay,
    setSummaryDraft,
    setSummaryEndDate,
    setSummaryError,
    setSummaryFormation,
    setSummaryResultInput,
    setSummaryStartDate,
    setSurveyEngagement,
    setSurveyFatigue,
    setSurveyGameRating,
    setSurveyMatchId,
    setSurveyPlayerNote,
    setTestAllowPlayerEntry,
    setTestBodyPart,
    setTestCategoryView,
    setTestDirection,
    setTestDescription,
    setTestFormCategory,
    setTestName,
    setTestTeamNorm,
    setTestType,
    setTestUnit,
    setTrainingAthleteEngagement,
    setTrainingClosing,
    setTrainingCoachTab,
    setTrainingComment,
    setTrainingDate,
    setTrainingDescriptive,
    setTrainingIntro,
    setTrainingMain,
    setTrainingRating,
    setTrainingStatus,
    setTrainingTime,
    setTrainingTitle,
    setTrainingWinningEnabled,
    setTrainingWinningLabel,
    setWeekDraftAttended,
    setWeekDraftBeyondBonus,
    setWeekDraftCoachAdj,
    setWeekDraftEngagementScore,
    setWeekDraftFeedback,
    setWeekDraftGameScore,
    setWeekDraftLateCount,
    setWeekDraftWinsCount,
    setWeekEndInput,
    setWeekForceWinterMode,
    setWeekLabelInput,
    setWeekManualPlannedSessions,
    setWeekStartInput,
    showReturnToPlay,
    showToast,
    skipNextCloudPush,
    startEditMatch,
    startEditTrainingNote,
    startNewMatchBuilder,
    submitPlayerChallenge,
    submitPlayerSelfTestMeasurement,
    submitPlayerSessionFeedback,
    submitPlayerSurvey,
    summaryDraft,
    summaryEndDate,
    summaryError,
    summaryFormation,
    summaryResultInput,
    summaryStartDate,
    surveyEngagement,
    surveyFatigue,
    surveyGameRating,
    surveyMatchId,
    surveyPlayerNote,
    syncPlayerDraftForMatch,
    technicalTests,
    testAllowPlayerEntry,
    testBodyPart,
    testCategoryView,
    testDirection,
    testDescription,
    testFormCategory,
    testName,
    testTeamNorm,
    testType,
    testUnit,
    tests,
    toggleChallengeActive,
    toggleCleanSheetForDefendersAndGk,
    toggleCompletionByCoach,
    toggleTrainingAthleteLate,
    toggleTrainingAthletePresent,
    toggleTrainingAthleteWinner,
    totalTeamCleanSheets,
    trainingClosing,
    trainingCoachTab,
    trainingComment,
    trainingDate,
    trainingDescriptive,
    trainingDraftAttendance,
    trainingImages,
    trainingIntro,
    trainingMain,
    trainingNotes,
    trainingRating,
    trainingStatus,
    trainingTime,
    trainingTitle,
    trainingWinningEnabled,
    trainingWinningLabel,
    updateDraftStat,
    updateMatchTactics,
    updateSeasonStatsDraft,
    updateTrainingInlineField,
    verifyCoachPinAndExitSurvey,
    visibleAthleteNormTests,
    visibleMeasurementTests,
    visibleSeasonGoalsWithProgress,
    visibleSelectedAthleteTestSummaries,
    visibleTests,
    weekCompletedMatchesCount,
    weekDraftBeyondBonus,
    weekDraftEngagementScore,
    weekDraftFeedback,
    weekEndInput,
    weekForceWinterMode,
    weekLabelInput,
    weekManualPlannedSessions,
    weekStartInput,
    weekTrainingSessionsCount,
    weeklyRatings
  }
}

export type AppController = ReturnType<typeof useAppController>
