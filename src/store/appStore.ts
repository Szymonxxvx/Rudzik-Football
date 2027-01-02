import { create } from 'zustand'
import type { Dispatch, SetStateAction } from 'react'
import type { Arrival, Departure, PositionNeed } from '@/views/Transfers/Transfers'
import { DEFAULT_LATE_PENALTY } from '@/constants/app'
import { DEFAULT_ASYMMETRY_SETTINGS } from '@/constants/tests'
import { readStorage } from '@/storage/localStorage'
import type { AnalyticsSection } from '@/types/analytics'
import type { Athlete, PositionFilter } from '@/types/athlete'
import type { CalendarCustomEvent } from '@/types/calendar'
import type { Challenge } from '@/types/challenge'
import type { SeasonGoal, SeasonGoalDraft } from '@/types/goals'
import type { MatchPeriodSummaryDraft, MatchRecord, SeasonMatchStatDraft, TacticalInstruction } from '@/types/match'
import type { WeeklyRatingRecord } from '@/types/rating'
import type { AsymmetrySettings, AvatarBodyPart, GoalBodyPart, IndividualNorms, Measurement, SportTest, SportTestCategory, TestBodyPart, TestCategoryFilter } from '@/types/test'
import type { PlayerTrainingWeekSurvey, TrainingNote } from '@/types/training'
import { withoutAthletePin } from '@/utils/athletes'
import { getCurrentMondayDate, getCurrentSundayDate } from '@/utils/dates'

export type AppValues = {
  active: string
  cloudStatus: 'loading' | 'synced' | 'saving' | 'error'
  cloudRetry: number
  cloudErrorMsg: string
  serverSessionRole: 'coach' | 'player' | null
  cloudSessionReady: boolean
  pendingPlayerLoginAthleteId: number | null
  coachPin: string
  coachAuthenticated: boolean
  roleGateStep: 'select' | 'coach-pin'
  gateCoachPinInput: string
  gateCoachPinError: string
  pinModalOpen: boolean
  pinAttemptInput: string
  pinError: string
  athletes: Athlete[]
  arrivals: Arrival[]
  departures: Departure[]
  positionNeeds: PositionNeed[]
  athletePositionFilter: PositionFilter
  tests: SportTest[]
  measurements: Measurement[]
  matches: MatchRecord[]
  challenges: Challenge[]
  seasonGoals: SeasonGoal[]
  trainingNotes: TrainingNote[]
  calendarEvents: CalendarCustomEvent[]
  playerTrainingSurveys: PlayerTrainingWeekSurvey[]
  weeklyRatings: WeeklyRatingRecord[]
  feedbackRead: Record<string, string>
  prevRoundMatchId: string
  previewImage: string | null
  individualNorms: IndividualNorms
  asymmetrySettings: AsymmetrySettings
  latePenaltyPerSession: number
  calMonthDate: { year: number; month: number }
  calSelectedDate: string
  calNewType: 'match' | 'training' | 'briefing' | 'event'
  calNewTime: string
  calNewTitle: string
  calNewDesc: string
  calNewMatchType: 'league' | 'friendly'
  calNewMeetingTime: string
  calNewLocation: string
  seasonMatchFilter: 'all' | 'league' | 'friendly'
  seasonShowPlayersWithoutAppearances: boolean
  seasonStatsEditorAthleteId: number | null
  seasonStatsDrafts: Record<number, SeasonMatchStatDraft>
  formSubTab: 'week' | 'ranking' | 'history'
  ratingModalAthleteId: number | null
  surveyMode: boolean
  playerPortalTab: 'calendar' | 'match' | 'trainingWeek' | 'challenge' | 'goals' | 'rating' | 'tests'
  portalLoginAthleteId: string
  portalLoginPinInput: string
  loggedInAthleteId: number | null
  showReturnToPlay: boolean
  portalLoginError: string
  statsConsentModalMode: 'gate' | 'read' | null
  pendingStatsConsentAthleteId: number | null
  statsConsentChecked: boolean
  statsConsentModalError: string
  playerDisplayNameDraft: string
  playerShirtNumberDraft: string
  selectedAvatarBodyPart: AvatarBodyPart | null
  seasonGoalDraft: SeasonGoalDraft
  seasonGoalSearch: string
  seasonGoalStatusFilter: 'all' | 'in-progress' | 'completed'
  seasonGoalPositionFilter: PositionFilter
  surveyMatchId: string
  surveyGameRating: number
  surveyEngagement: number
  surveyFatigue: number
  surveyPlayerNote: string
  toast: { message: string; kind: 'success' | 'warning' } | null
  playerTrainWeekStart: string
  playerSessionDrafts: Record<number, { engagement: number; note: string }>
  playerOpenTestEntryId: number | null
  playerTestDateInput: string
  playerTestAttemptsInput: string
  playerTestLeftInput: string
  playerTestRightInput: string
  playerChallengeId: string
  playerChallengeValue: string
  playerChallengeCompleted: boolean
  playerChallengePhoto: string | undefined
  playerChallengeNote: string
  weekStartInput: string
  weekEndInput: string
  weekManualPlannedSessions: number | null
  weekForceWinterMode: boolean | null
  weekLabelInput: string
  weekDraftAttended: Record<number, number>
  weekDraftLateCount: Record<number, number>
  weekDraftWinsCount: Record<number, number>
  weekDraftGameScore: Record<number, number>
  weekDraftEngagementScore: Record<number, number>
  weekDraftBeyondBonus: Record<number, number>
  weekDraftCoachAdj: Record<number, number>
  weekDraftFeedback: Record<number, string>
  chTitle: string
  chDescription: string
  chStartDate: string
  chEndDate: string
  chMode: 'metric' | 'completion'
  chUnit: string
  chDirection: 'higher' | 'lower'
  chRequirePhoto: boolean
  coachChEntryAthleteId: Record<number, string>
  coachChEntryValue: Record<number, string>
  name: string
  position: string
  athletePinInput: string
  editingId: number | null
  selectedAthlete: Athlete | null
  testName: string
  testDescription: string
  testUnit: string
  testDirection: 'higher' | 'lower'
  testType: 'single' | 'bilateral'
  testTeamNorm: string
  testAllowPlayerEntry: boolean
  testBodyPart: TestBodyPart | ''
  editingTestId: number | null
  rastOpen: boolean
  testCategoryView: TestCategoryFilter
  testFormCategory: SportTestCategory
  measurementCategoryFilter: TestCategoryFilter
  athleteTestCategoryFilter: TestCategoryFilter
  playerTestCategoryFilter: TestCategoryFilter
  analyticsSection: AnalyticsSection
  measurementTestId: string
  measurementDate: string
  attemptsInput: string
  leftAttemptsInput: string
  rightAttemptsInput: string
  matchesSubTab: 'list' | 'builder' | 'summary'
  matchModalAthleteId: number | null
  summaryStartDate: string
  summaryEndDate: string
  summaryFormation: string
  summaryResultInput: string
  summaryDraft: MatchPeriodSummaryDraft | null
  summaryError: string
  matchDate: string
  matchTime: string
  matchMeetingTime: string
  matchLocation: string
  matchDescription: string
  matchHideLineup: boolean
  matchType: 'league' | 'friendly'
  matchTypeFilter: 'all' | 'league' | 'friendly'
  matchOpponent: string
  matchResult: string
  matchFormation: string
  matchStatus: 'planned' | 'completed'
  matchCoachNote: string
  editingMatchId: number | null
  activePitchSlotId: string | null
  newTacticalInputByPlayer: Record<number, string>
  matchDraftStats: Record<
      number,
      {
        played: boolean
        role: 'starter' | 'bench'
        pitchSlotId?: string
        pitchRoleLabel?: string
        minutes: string
        goals: string
        goalBodyParts: Array<GoalBodyPart | null>
        assists: string
        cleanSheet: boolean
        coachGame: string
        coachEngagement: string
        beyondBonus: string
        coachPlayerNote: string
        tacticalInstructions: TacticalInstruction[]
        showTacticalToPlayer: boolean
      }
    >
  editingMatchNoteId: number | null
  editingMatchNoteText: string
  postMatchCommentTarget: {
    matchId: number
    athleteId: number
  } | null
  postMatchCommentDraft: string
  batchWeekMonday: string
  batchTrainingsCount: number
  trainingDate: string
  trainingTime: string
  trainingTitle: string
  trainingStatus: 'planned' | 'completed'
  trainingIntro: string
  trainingMain: string
  trainingClosing: string
  trainingDescriptive: string
  trainingImages: string[]
  trainingRating: number
  trainingComment: string
  trainingWinningEnabled: boolean
  trainingWinningLabel: string
  editingTrainingId: number | null
  trainingCoachTab: 'list' | 'manage'
  trainingDraftAttendance: Record<number, { present: boolean; late: boolean; winner: boolean; coachEngagement: number }>
}

type Setters = {
  [K in keyof AppValues as `set${Capitalize<K>}`]: Dispatch<SetStateAction<AppValues[K]>>
}

export type AppState = AppValues & Setters

function createInitialValues(): AppValues {
  return {
    active: 'Dashboard',
    cloudStatus: 'loading',
    cloudRetry: 0,
    cloudErrorMsg: '',
    serverSessionRole: null,
    cloudSessionReady: false,
    pendingPlayerLoginAthleteId: null,
    coachPin: '',
    coachAuthenticated: false,
    roleGateStep: 'select',
    gateCoachPinInput: '',
    gateCoachPinError: '',
    pinModalOpen: false,
    pinAttemptInput: '',
    pinError: '',
    athletes: (() =>
    readStorage<Athlete[]>('rudzik-football-athletes', []).map(withoutAthletePin))(),
    arrivals: (() => readStorage('rudzik-football-arrivals', []))(),
    departures: (() => readStorage('rudzik-football-departures', []))(),
    positionNeeds: (() => readStorage('rudzik-football-position-needs', []))(),
    athletePositionFilter: 'Wszyscy',
    tests: (() =>
    readStorage<SportTest[]>('rudzik-football-tests', []).map(test => ({
      ...test,
      category: test.category ?? 'physical'
    })))(),
    measurements: (() =>
    readStorage('rudzik-football-measurements', []))(),
    matches: (() =>
    readStorage<MatchRecord[]>('rudzik-football-matches', []).map(m => ({
      ...m,
      status: m.status ?? 'completed'
    })))(),
    challenges: (() =>
    readStorage('rudzik-football-challenges', []))(),
    seasonGoals: (() =>
    readStorage('rudzik-football-season-goals', []))(),
    trainingNotes: (() =>
    readStorage<TrainingNote[]>('rudzik-football-trainings', []).map(item => ({
      ...item,
      status: item.status ?? 'completed'
    })))(),
    calendarEvents: (() =>
    readStorage('rudzik-football-calendar-events', []))(),
    playerTrainingSurveys: (() =>
    readStorage('rudzik-football-player-training-surveys', []))(),
    weeklyRatings: (() =>
    readStorage('rudzik-football-weekly-ratings', []))(),
    feedbackRead: {},
    prevRoundMatchId: (() =>
    readStorage('rudzik-football-prev-round-match-id', ''))(),
    previewImage: null,
    individualNorms: (() =>
    readStorage('rudzik-football-individual-norms', {}))(),
    asymmetrySettings: (() => {
    const saved = readStorage<AsymmetrySettings>(
      'rudzik-football-asymmetry-settings',
      DEFAULT_ASYMMETRY_SETTINGS
    )

    if (
      !Number.isFinite(saved.greenMax) ||
      !Number.isFinite(saved.yellowMax) ||
      saved.greenMax < 0 ||
      saved.yellowMax <= saved.greenMax ||
      saved.yellowMax > 100
    ) {
      return DEFAULT_ASYMMETRY_SETTINGS
    }

    return saved
  })(),
    latePenaltyPerSession: (() => {
    const saved = readStorage<number>('rudzik-football-late-penalty', DEFAULT_LATE_PENALTY)
    if (!Number.isFinite(saved) || saved < 0) return DEFAULT_LATE_PENALTY
    return saved <= 2 ? Math.round(saved * 10) : Math.min(20, saved)
  })(),
    calMonthDate: (() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })(),
    calSelectedDate: new Date().toLocaleDateString('en-CA'),
    calNewType: 'match',
    calNewTime: '18:00',
    calNewTitle: '',
    calNewDesc: '',
    calNewMatchType: 'league',
    calNewMeetingTime: '',
    calNewLocation: '',
    seasonMatchFilter: 'all',
    seasonShowPlayersWithoutAppearances: false,
    seasonStatsEditorAthleteId: null,
    seasonStatsDrafts: {},
    formSubTab: 'week',
    ratingModalAthleteId: null,
    surveyMode: (() => {
    const params = new URLSearchParams(window.location.search)
    return params.has('ankieta') || params.has('wyzwanie') || params.has('zawodnik') || params.has('rating')
  })(),
    playerPortalTab: (() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('wyzwanie')) return 'challenge'
    if (params.has('rating')) return 'rating'
    return 'calendar'
  })(),
    portalLoginAthleteId: '',
    portalLoginPinInput: '',
    loggedInAthleteId: null,
    showReturnToPlay: false,
    portalLoginError: '',
    statsConsentModalMode: null,
    pendingStatsConsentAthleteId: null,
    statsConsentChecked: false,
    statsConsentModalError: '',
    playerDisplayNameDraft: '',
    playerShirtNumberDraft: '',
    selectedAvatarBodyPart: null,
    seasonGoalDraft: {
    goals: '',
    assists: '',
    matches: '',
    minutes: '',
    wins: '',
    cleanSheets: ''
  },
    seasonGoalSearch: '',
    seasonGoalStatusFilter: 'all',
    seasonGoalPositionFilter: 'Wszyscy',
    surveyMatchId: (() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('ankieta') ?? ''
  })(),
    surveyGameRating: 7,
    surveyEngagement: 8,
    surveyFatigue: 7,
    surveyPlayerNote: '',
    toast: null,
    playerTrainWeekStart: (getCurrentMondayDate)(),
    playerSessionDrafts: {},
    playerOpenTestEntryId: null,
    playerTestDateInput: new Date().toLocaleDateString('en-CA'),
    playerTestAttemptsInput: '',
    playerTestLeftInput: '',
    playerTestRightInput: '',
    playerChallengeId: (() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('wyzwanie') ?? ''
  })(),
    playerChallengeValue: '',
    playerChallengeCompleted: true,
    playerChallengePhoto: undefined,
    playerChallengeNote: '',
    weekStartInput: (getCurrentMondayDate)(),
    weekEndInput: (getCurrentSundayDate)(),
    weekManualPlannedSessions: null,
    weekForceWinterMode: null,
    weekLabelInput: '',
    weekDraftAttended: {},
    weekDraftLateCount: {},
    weekDraftWinsCount: {},
    weekDraftGameScore: {},
    weekDraftEngagementScore: {},
    weekDraftBeyondBonus: {},
    weekDraftCoachAdj: {},
    weekDraftFeedback: {},
    chTitle: '',
    chDescription: '',
    chStartDate: new Date().toLocaleDateString('en-CA'),
    chEndDate: (() => {
    const d = new Date()
    d.setDate(d.getDate() + 7)
    return d.toLocaleDateString('en-CA')
  })(),
    chMode: 'metric',
    chUnit: 'min',
    chDirection: 'lower',
    chRequirePhoto: true,
    coachChEntryAthleteId: {},
    coachChEntryValue: {},
    name: '',
    position: 'Napastnik',
    athletePinInput: '',
    editingId: null,
    selectedAthlete: null,
    testName: '',
    testDescription: '',
    testUnit: '',
    testDirection: 'higher',
    testType: 'single',
    testTeamNorm: '',
    testAllowPlayerEntry: false,
    testBodyPart: '',
    editingTestId: null,
    rastOpen: false,
    testCategoryView: 'all',
    testFormCategory: 'speed',
    measurementCategoryFilter: 'all',
    athleteTestCategoryFilter: 'all',
    playerTestCategoryFilter: 'all',
    analyticsSection: null,
    measurementTestId: '',
    measurementDate: new Date().toLocaleDateString('en-CA'),
    attemptsInput: '',
    leftAttemptsInput: '',
    rightAttemptsInput: '',
    matchesSubTab: 'list',
    matchModalAthleteId: null,
    summaryStartDate: (() => {
    const today = new Date().toLocaleDateString('en-CA')
    return `${today.slice(0, 7)}-01`
  })(),
    summaryEndDate: (() => new Date().toLocaleDateString('en-CA'))(),
    summaryFormation: '1-4-3-3',
    summaryResultInput: '',
    summaryDraft: null,
    summaryError: '',
    matchDate: new Date().toLocaleDateString('en-CA'),
    matchTime: '15:00',
    matchMeetingTime: '',
    matchLocation: '',
    matchDescription: '',
    matchHideLineup: false,
    matchType: 'league',
    matchTypeFilter: 'all',
    matchOpponent: '',
    matchResult: '',
    matchFormation: '1-4-3-3',
    matchStatus: 'planned',
    matchCoachNote: '',
    editingMatchId: null,
    activePitchSlotId: 'st',
    newTacticalInputByPlayer: {},
    matchDraftStats: {},
    editingMatchNoteId: null,
    editingMatchNoteText: '',
    postMatchCommentTarget: null,
    postMatchCommentDraft: '',
    batchWeekMonday: (getCurrentMondayDate)(),
    batchTrainingsCount: 1,
    trainingDate: new Date().toLocaleDateString('en-CA'),
    trainingTime: '18:30',
    trainingTitle: '',
    trainingStatus: 'planned',
    trainingIntro: '',
    trainingMain: '',
    trainingClosing: '',
    trainingDescriptive: '',
    trainingImages: [],
    trainingRating: 8,
    trainingComment: '',
    trainingWinningEnabled: false,
    trainingWinningLabel: '',
    editingTrainingId: null,
    trainingCoachTab: 'list',
    trainingDraftAttendance: {}
  }
}

export const useAppStore = create<AppState>()(set => {
  const values = createInitialValues()
  const setters: Record<string, unknown> = {}
  for (const key of Object.keys(values) as Array<keyof AppValues>) {
    setters[`set${key.charAt(0).toUpperCase()}${key.slice(1)}`] = (action: unknown) =>
      set(state => {
        const next = typeof action === 'function' ? (action as (prev: unknown) => unknown)(state[key]) : action
        return Object.is(next, state[key]) ? state : ({ [key]: next } as Partial<AppValues>)
      })
  }
  return { ...values, ...setters } as AppState
})
