import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import Transfers, { type Arrival, type Departure, type PositionNeed } from './Transfers'
import RastTest, { RastResultView } from './RastTest'
import type { RastResult } from './rast'
import { CoachReturnToPlay, PlayerReturnToPlay, ReturnToPlayNotice, useReturnToPlay } from './ReturnToPlay'

const CLOUD_ROW_ID = 'rudzik_football'
const STATS_CONSENT_KEY_PREFIX = 'rudzik-football-stats-consent-'
const STATS_CONSENT_TEXT = `1. Zakres statystyk: W ewidencji treningowej i meczowej używamy pseudonimu lub numeru na koszulce, statystyk meczowych (m.in. minut, bramek, asyst i ocen) oraz wyników testów motorycznych i sprawnościowych. Nie wpisuj imienia i nazwiska, daty urodzenia, numeru PESEL ani danych kontaktowych.
2. Cel i dostęp: Zebrane statystyki wykorzystywane są wyłącznie w celach szkoleniowo-analitycznych przez trenera prowadzącego drużynę oraz udostępniane Tobie za pomocą indywidualnego kodu PIN.
3. Dobrowolność i usunięcie wyników: Zapisywanie Twoich wyników w aplikacji jest dobrowolne. W każdej chwili możesz poprosić trenera bezpośrednio na treningu o wgląd w swoje zapisy, ich poprawienie lub trwałe usunięcie z systemu.
4. Osobny moduł kontuzji może zawierać dane o zdrowiu. Pseudonim nie czyni ich anonimowymi, a zgoda na statystyki nie jest zgodą na ich przetwarzanie. O zasadach korzystania z modułu i usuwania danych poinformuje Cię administrator.`

type Athlete = {
  id: number
  name: string
  position: string
  pin?: string
  shirtNumber?: number
  statsConsentAcceptedAt?: string
  inactive?: boolean
}

type AvatarBodyPart = 'chest' | 'backShoulders' | 'arms' | 'core' | 'leftLeg' | 'rightLeg'
type TestBodyPart = AvatarBodyPart | 'bothLegs'
type GoalBodyPart = 'head' | 'leftLeg' | 'rightLeg'

const BODY_PART_LABELS: Record<TestBodyPart, string> = {
  chest: 'Klatka piersiowa',
  backShoulders: 'Plecy / Barki',
  arms: 'Ramiona',
  core: 'Brzuch / Core',
  bothLegs: 'Obie nogi',
  rightLeg: 'Prawa noga',
  leftLeg: 'Lewa noga'
}

const TEST_BODY_PART_OPTIONS: Array<{ value: TestBodyPart; label: string }> = [
  { value: 'chest', label: BODY_PART_LABELS.chest },
  { value: 'backShoulders', label: BODY_PART_LABELS.backShoulders },
  { value: 'arms', label: BODY_PART_LABELS.arms },
  { value: 'core', label: BODY_PART_LABELS.core },
  { value: 'bothLegs', label: BODY_PART_LABELS.bothLegs },
  { value: 'rightLeg', label: BODY_PART_LABELS.rightLeg },
  { value: 'leftLeg', label: BODY_PART_LABELS.leftLeg }
]

type SportTestCategory = 'speed' | 'strength' | 'asymmetry'
type TestCategoryFilter = 'all' | SportTestCategory

type SportTest = {
  id: number
  name: string
  unit: string
  direction: 'higher' | 'lower'
  type: 'single' | 'bilateral'
  teamNorm?: number
  category?: SportTestCategory | 'physical' | 'technical'
  allowPlayerEntry?: boolean
  bodyPart?: TestBodyPart
  legTarget?: 'leftLeg' | 'rightLeg' | 'bothLegs'
  template?: 'rast'
}

const TEST_CATEGORY_LABELS: Record<SportTestCategory, string> = {
  speed: 'Szybkościowe',
  strength: 'Siłowe',
  asymmetry: 'Asymetryczne'
}

function getSportTestCategory(test: SportTest): SportTestCategory {
  if (test.category === 'speed' || test.category === 'strength' || test.category === 'asymmetry') {
    return test.category
  }
  if (test.type === 'bilateral') return 'asymmetry'
  return test.category === 'technical' ? 'strength' : 'speed'
}

function getTestBodyPart(test: SportTest): TestBodyPart | null {
  return test.bodyPart ?? test.legTarget ?? null
}

type Measurement = {
  id: number
  athleteId: number
  testId: number
  date: string
  attempts: number[]
  leftAttempts: number[]
  rightAttempts: number[]
  enteredByPlayer?: boolean
  rast?: RastResult
}

type TacticalInstruction = {
  id: string
  text: string
  status: 'pending' | 'done' | 'failed'
}

type MatchPlayerStat = {
  athleteId: number
  role?: 'starter' | 'bench'
  pitchSlotId?: string
  pitchRoleLabel?: string
  minutes?: number
  goals: number
  goalBodyParts?: Array<GoalBodyPart | null>
  assists: number
  cleanSheet?: boolean
  engagement?: number
  gameRating?: number
  fatigue?: number
  playerNote?: string
  coachMatchGameRating?: number
  coachMatchEngagementRating?: number
  coachMatchBeyondScaleBonus?: number
  periodAverageRating?: number
  periodRatingSamples?: number
  periodCleanSheets?: number
  coachMatchPlayerNote?: string
  tacticalInstructions?: TacticalInstruction[]
  showTacticalToPlayer?: boolean
}

type MatchMvpVote = {
  voterAthleteId: number
  candidateAthleteId: number
  changeCount?: number
}

type MatchRecord = {
  id: number
  date: string
  time?: string
  meetingTime?: string
  location?: string
  matchType?: 'league' | 'friendly'
  opponent: string
  result: string
  formation?: string
  status?: 'planned' | 'completed'
  coachPrivateNote?: string
  periodAverageRating?: number
  periodRatingSamples?: number
  mvpVotes?: MatchMvpVote[]
  playerStats: MatchPlayerStat[]
}

type MatchPeriodSummaryDraft = {
  startDate: string
  endDate: string
  formation: string
  sourceMatchCount: number
  scoredMatchesCount: number
  averageRating: number | null
  ratingSamples: number
  playerStats: MatchPlayerStat[]
}

type MatchScoreboardEntry = {
  athlete: Athlete
  stat: MatchPlayerStat
}

type MatchRankingRow = {
  athleteId: number
  athleteName: string
  position: string
  matches: number
  minutes: number
  goals: number
  assists: number
  wins: number
  cleanSheets: number
  points: number
  per90: number
  avgEngagement: number | null
  avgFatigue: number | null
  place: number
}

type SeasonMatchStatDraft = {
  included: boolean
  minutes: string
  goals: string
  assists: string
  cleanSheet: boolean
}

type TrainingPlayerAttendance = {
  athleteId: number
  present: boolean
  late?: boolean
  winner?: boolean
  coachEngagement?: number
  playerDeclared?: 'yes' | 'no'
  playerSelfEngagement?: number
  playerSelfNote?: string
}

type TrainingNote = {
  id: number
  date: string
  time?: string
  title: string
  status?: 'planned' | 'completed'
  introPart?: string
  mainPart?: string
  closingPart?: string
  descriptivePlan?: string
  images?: string[]
  rating?: number
  comment?: string
  winningTeamEnabled?: boolean
  winningTeamLabel?: string
  attendance?: TrainingPlayerAttendance[]
}

type CalendarCustomEvent = {
  id: number
  date: string
  time?: string
  title: string
  category: 'briefing' | 'event'
  description?: string
}

type PlayerTrainingWeekSurvey = {
  id: string
  athleteId: number
  weekStart: string
  weekEnd: string
  engagement: number
  note?: string
  submittedAt: string
}

type ChallengeEntry = {
  athleteId: number
  value?: number
  completed: boolean
  proofImage?: string
  note?: string
  submittedAt: string
}

type Challenge = {
  id: number
  title: string
  description?: string
  startDate: string
  endDate: string
  mode: 'metric' | 'completion'
  unit?: string
  direction?: 'higher' | 'lower'
  requirePhoto: boolean
  active: boolean
  entries: ChallengeEntry[]
}

type SeasonGoalMetric = 'goals' | 'assists' | 'matches' | 'minutes' | 'wins' | 'cleanSheets'
type SeasonGoal = { athleteId: number } & Partial<Record<SeasonGoalMetric, number>>
type SeasonGoalDraft = Record<SeasonGoalMetric, string>

type WeeklyPlayerRating = {
  athleteId: number
  plannedSessions: number
  attendedSessions: number
  lateCount?: number
  latePenaltyPts?: number
  trainingWinsCount?: number
  trainingWinsPts?: number
  winterMode?: boolean
  gameScore?: number
  engagementScore?: number
  beyondScaleBonus?: number
  coachAdjustment: number
  finalRating: number
  displayRating?: number
  breakdown: {
    base: number
    attendancePts: number
    latePts?: number
    winPts?: number
    matchPts: number
    challengePts: number
    surveyPts: number
    coachPts: number
  }
  privateFeedback?: string
}

type WeeklyRatingRecord = {
  id: number
  weekStart: string
  weekEnd: string
  label: string
  plannedSessions: number
  groupAverage: number
  entries: WeeklyPlayerRating[]
  updatedAt: string
}

type IndividualNorms = Record<string, number>

type AsymmetrySettings = {
  greenMax: number
  yellowMax: number
}

type RankingRow = {
  athleteId: number
  athleteName: string
  value: number
  place: number
  gap: number | null
  proofImage?: string
  note?: string
}

type PlayerTestSummary =
  | {
      kind: 'single'
      test: SportTest
      latestDate: string | null
      bestValue: number | null
      norm: number | undefined
      place: number | null
      totalParticipants: number
      gapToAhead: number | null
      lastEnteredByPlayer?: boolean
    }
  | {
      kind: 'bilateral'
      test: SportTest
      latestDate: string | null
      leftBest: number | null
      rightBest: number | null
      asymmetryBest: number | null
      norm: number | undefined
      leftPlace: number | null
      rightPlace: number | null
      asymPlace: number | null
      totalParticipants: number
      lastEnteredByPlayer?: boolean
    }

type AnalyticsSection = 'matches' | 'physical' | 'technical' | 'trainings' | null

type FormationSlot = {
  id: string
  label: string
  x: number
  y: number
}

// Szeroko rozstawione współrzędne Y (z zapasem wolnej murawy, zero nachodzenia etykiet)
const FORMATIONS: Record<string, FormationSlot[]> = {
  '1-4-3-3': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lb', label: 'LO', x: 14, y: 74 },
    { id: 'lcb', label: 'ŚO', x: 37, y: 76 },
    { id: 'rcb', label: 'ŚO', x: 63, y: 76 },
    { id: 'rb', label: 'PO', x: 86, y: 74 },
    { id: 'cdm', label: 'ŚPD', x: 50, y: 54 },
    { id: 'lcm', label: 'ŚP', x: 25, y: 37 },
    { id: 'rcm', label: 'ŚP', x: 75, y: 37 },
    { id: 'lw', label: 'LS', x: 16, y: 15 },
    { id: 'st', label: 'N', x: 50, y: 10 },
    { id: 'rw', label: 'PS', x: 84, y: 15 }
  ],
  '1-4-2-3-1': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lb', label: 'LO', x: 14, y: 75 },
    { id: 'lcb', label: 'ŚO', x: 37, y: 77 },
    { id: 'rcb', label: 'ŚO', x: 63, y: 77 },
    { id: 'rb', label: 'PO', x: 86, y: 75 },
    { id: 'ldm', label: 'ŚPD', x: 34, y: 55 },
    { id: 'rdm', label: 'ŚPD', x: 66, y: 55 },
    { id: 'lam', label: 'LP', x: 16, y: 33 },
    { id: 'cam', label: 'ŚPO', x: 50, y: 31 },
    { id: 'ram', label: 'PP', x: 84, y: 33 },
    { id: 'st', label: 'N', x: 50, y: 10 }
  ],
  '1-4-4-2': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lb', label: 'LO', x: 14, y: 74 },
    { id: 'lcb', label: 'ŚO', x: 37, y: 76 },
    { id: 'rcb', label: 'ŚO', x: 63, y: 76 },
    { id: 'rb', label: 'PO', x: 86, y: 74 },
    { id: 'lm', label: 'LP', x: 14, y: 45 },
    { id: 'lcm', label: 'ŚP', x: 38, y: 47 },
    { id: 'rcm', label: 'ŚP', x: 62, y: 47 },
    { id: 'rm', label: 'PP', x: 86, y: 45 },
    { id: 'lst', label: 'N', x: 35, y: 13 },
    { id: 'rst', label: 'N', x: 65, y: 13 }
  ],
  '1-3-5-2': [
    { id: 'gk', label: 'BR', x: 50, y: 92 },
    { id: 'lcb', label: 'ŚO', x: 24, y: 75 },
    { id: 'ccb', label: 'ŚO', x: 50, y: 77 },
    { id: 'rcb', label: 'ŚO', x: 76, y: 75 },
    { id: 'lwb', label: 'LW', x: 12, y: 47 },
    { id: 'cdm', label: 'ŚPD', x: 50, y: 55 },
    { id: 'lcm', label: 'ŚP', x: 31, y: 36 },
    { id: 'rcm', label: 'ŚP', x: 69, y: 36 },
    { id: 'rwb', label: 'PW', x: 88, y: 47 },
    { id: 'lst', label: 'N', x: 35, y: 13 },
    { id: 'rst', label: 'N', x: 65, y: 13 }
  ]
}

const DEFAULT_ASYMMETRY_SETTINGS: AsymmetrySettings = {
  greenMax: 10,
  yellowMax: 15
}

const DEFAULT_LATE_PENALTY = 3

const positions = ['Bramkarz', 'Obrońca', 'Pomocnik', 'Napastnik'] as const
type PositionFilter = 'Wszyscy' | (typeof positions)[number]

function getPositionOrder(position: string) {
  const index = positions.indexOf(position as (typeof positions)[number])
  return index < 0 ? positions.length : index
}

function sortAthletesByPosition<T extends Athlete>(players: T[]) {
  return [...players].sort(
    (a, b) =>
      getPositionOrder(a.position) - getPositionOrder(b.position) ||
      a.name.localeCompare(b.name, 'pl')
  )
}

function getSortedMatchPlayers(
  match: MatchRecord,
  athletes: Athlete[],
  includeMissingAthletes = false
): MatchScoreboardEntry[] {
  return match.playerStats
    .map(stat => {
      const athlete = athletes.find(item => item.id === stat.athleteId)
      if (athlete) return { athlete, stat }
      if (!includeMissingAthletes) return null
      return {
        athlete: {
          id: stat.athleteId,
          name: `Zawodnik ${stat.athleteId}`,
          position: '—'
        },
        stat
      }
    })
    .filter((entry): entry is MatchScoreboardEntry => entry !== null)
    .sort(
      (a, b) =>
        getPositionOrder(a.athlete.position) - getPositionOrder(b.athlete.position) ||
        a.athlete.name.localeCompare(b.athlete.name, 'pl')
    )
}

function getPlayerShirtNumber(name: string) {
  return name.match(/#(\d+)\s*$/)?.[1] ?? '—'
}

function getAthleteShirtNumber(athlete: Athlete) {
  return typeof athlete.shirtNumber === 'number' && Number.isInteger(athlete.shirtNumber)
    ? String(athlete.shirtNumber)
    : getPlayerShirtNumber(athlete.name)
}

function isRoundSummaryMatch(match: MatchRecord) {
  return Object.values(match)
    .filter((value): value is string => typeof value === 'string')
    .some(value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('podsumowanie rundy'))
}

function PlayerSilhouette({
  name,
  shirtNumber,
  headGoals,
  leftLegGoals,
  rightLegGoals,
  selectedBodyPart,
  onSelectBodyPart
}: {
  name: string
  shirtNumber: string
  headGoals: number
  leftLegGoals: number
  rightLegGoals: number
  selectedBodyPart: AvatarBodyPart | null
  onSelectBodyPart: (bodyPart: AvatarBodyPart) => void
}) {
  const [hoveredBodyPart, setHoveredBodyPart] = useState<AvatarBodyPart | null>(null)
  const displayNumber = shirtNumber === '—' ? '' : shirtNumber
  const zones: Array<{
    key: AvatarBodyPart
    label: string
    paths: string[]
  }> = [
    {
      key: 'backShoulders',
      label: 'Plecy / Barki',
      paths: [
        'M296 188 C309 178 329 171 350 165 C359 176 369 183 382 183 C395 183 405 177 414 166 C431 170 449 176 462 188 C478 203 482 230 484 258 L449 270 C441 240 430 219 410 207 L410 242 C394 252 369 252 354 242 L354 207 C334 219 325 240 318 270 L283 258 C286 231 285 204 296 188 Z'
      ]
    },
    {
      key: 'arms',
      label: 'Ramiona',
      paths: [
        'M293 184 C281 196 276 219 282 259 L318 270 C325 244 332 222 347 209 L354 244 C345 278 335 315 324 350 L305 392 C299 405 297 414 302 423 L311 433 C316 439 313 446 306 449 C296 452 284 445 279 435 C269 418 270 398 273 378 L280 329 C283 304 286 281 282 260 C277 237 281 207 293 184 Z',
        'M469 184 C481 196 486 219 480 259 L444 270 C437 244 430 222 415 209 L408 244 C417 278 427 315 438 350 L457 392 C463 405 465 414 460 423 L451 433 C446 439 449 446 456 449 C466 452 478 445 483 435 C493 418 492 398 489 378 L482 329 C479 304 476 281 480 260 C485 237 481 207 469 184 Z'
      ]
    },
    {
      key: 'chest',
      label: 'Klatka piersiowa',
      paths: [
        'M321 229 C333 212 345 203 356 198 L356 241 C371 252 394 252 410 241 L410 198 C423 206 436 220 444 239 C451 257 451 284 449 315 C426 326 404 331 382 331 C359 331 337 326 312 315 C310 284 312 251 321 229 Z'
      ]
    },
    {
      key: 'core',
      label: 'Brzuch / Core',
      paths: [
        'M312 315 C334 326 357 332 382 332 C407 332 430 326 449 315 L447 376 C431 386 407 390 382 391 C356 390 330 386 309 375 Z'
      ]
    },
    {
      key: 'rightLeg',
      label: 'Prawa noga',
      paths: [
        'M309 390 C330 397 352 401 379 396 L376 438 C375 461 373 481 369 494 C362 512 358 533 356 555 L353 604 C352 637 347 671 338 692 C332 701 319 705 307 703 C296 702 289 697 292 688 C297 678 308 662 311 644 C316 621 317 594 317 570 C318 543 316 518 310 496 C306 477 306 424 309 390 Z'
      ]
    },
    {
      key: 'leftLeg',
      label: 'Lewa noga',
      paths: [
        'M385 396 C412 401 434 397 455 390 C458 424 458 477 454 496 C450 513 451 535 453 557 L456 605 C458 638 463 671 472 692 C478 701 471 705 459 706 C447 706 435 701 429 692 C420 675 415 645 411 616 C408 590 408 570 408 549 C407 528 404 510 399 497 C394 483 390 462 389 438 Z'
      ]
    }
  ]

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        width: '100%',
        maxWidth: 270,
        margin: '0 auto'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: 132,
          padding: '3px 10px',
          borderRadius: 999,
          background: '#18181b',
          border: '1px solid #3f3f46',
          fontSize: 11,
          fontWeight: 700
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#d4d4d8' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f97316' }} />
          Głowa
        </span>
        <span style={{ color: '#f97316', fontWeight: 800 }}>{headGoals}</span>
      </div>

      <div
        role="group"
        aria-label={`Sylwetka zawodnika ${name}, numer ${shirtNumber}`}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          borderRadius: 12,
          overflow: 'hidden',
          background: 'transparent'
        }}
      >
        <img
          src="/player-silhouette.png"
          alt={`Sylwetka zawodnika ${name}`}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
            userSelect: 'none'
          }}
        />

        <svg
          viewBox="0 0 768 768"
          preserveAspectRatio="none"
          role="group"
          aria-label="Klikalne partie ciała"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }}
        >
          {zones.map(zone => {
            const isSelected = selectedBodyPart === zone.key
            const isHovered = hoveredBodyPart === zone.key
            const active = isSelected || isHovered
            return (
              <g
                key={zone.key}
                role="button"
                tabIndex={0}
                aria-label={`${zone.label}. Pokaż wyniki przypisanych testów.`}
                aria-pressed={isSelected}
                onClick={() => onSelectBodyPart(zone.key)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onSelectBodyPart(zone.key)
                  }
                }}
                onMouseEnter={() => setHoveredBodyPart(zone.key)}
                onMouseLeave={() => setHoveredBodyPart(null)}
                onFocus={() => setHoveredBodyPart(zone.key)}
                onBlur={() => setHoveredBodyPart(null)}
                style={{ cursor: 'pointer', outline: 'none' }}
              >
                <title>{zone.label}</title>
                {zone.paths.map((path, index) => (
                  <path
                    key={`${zone.key}-${index}`}
                    d={path}
                    fill={active ? '#f97316' : 'transparent'}
                    fillOpacity={isSelected ? 0.18 : isHovered ? 0.1 : 0}
                    stroke={active ? '#f97316' : 'transparent'}
                    strokeWidth={active ? 3 : 0}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    pointerEvents="all"
                  />
                ))}
              </g>
            )
          })}
        </svg>

        {/* Numer zawodnika zgrabnie wyśrodkowany na klatce piersiowej */}
        {displayNumber && (
          <span
            style={{
              position: 'absolute',
              top: '33.5%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 2,
              color: '#f97316',
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1,
              textShadow: '0 2px 6px rgba(0, 0, 0, 0.9)',
              pointerEvents: 'none',
              userSelect: 'none'
            }}
          >
            {displayNumber}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%' }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '3px 9px',
            borderRadius: 999,
            background: '#18181b',
            border: '1px solid #3f3f46',
            fontSize: 10.5,
            fontWeight: 700
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#d4d4d8' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f97316' }} />
            Prawa noga
          </span>
          <span style={{ color: '#f97316', fontWeight: 800 }}>{rightLegGoals}</span>
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '3px 9px',
            borderRadius: 999,
            background: '#18181b',
            border: '1px solid #3f3f46',
            fontSize: 10.5,
            fontWeight: 700
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#d4d4d8' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f97316' }} />
            Lewa noga
          </span>
          <span style={{ color: '#f97316', fontWeight: 800 }}>{leftLegGoals}</span>
        </div>
      </div>
    </div>
  )
}

function getMatchLineup(
  match: MatchRecord,
  athletes: Athlete[],
  includeMissingAthletes = false
) {
  const formation = match.formation && FORMATIONS[match.formation] ? match.formation : '1-4-3-3'
  const slots = FORMATIONS[formation]
  const players = getSortedMatchPlayers(match, athletes, includeMissingAthletes)
  const starters = players.filter(
    ({ stat }) => stat.role === 'starter' || (!stat.role && (stat.minutes ?? 0) >= 45)
  )
  const bench = players.filter(player => !starters.includes(player))
  const startersBySlot: Record<string, MatchScoreboardEntry> = {}
  const unassignedStarters: MatchScoreboardEntry[] = []

  starters.forEach(player => {
    const slotId = player.stat.pitchSlotId
    if (slotId && slots.some(slot => slot.id === slotId) && !startersBySlot[slotId]) {
      startersBySlot[slotId] = player
    } else {
      unassignedStarters.push(player)
    }
  })

  const remainingSlots = slots.filter(slot => !startersBySlot[slot.id])
  unassignedStarters.forEach((player, index) => {
    const slot = remainingSlots[index]
    if (slot) startersBySlot[slot.id] = player
    else bench.push(player)
  })

  return { slots, startersBySlot, bench }
}

function getMatchMvpVoteCounts(match: MatchRecord) {
  return (match.mvpVotes ?? []).reduce<Record<number, number>>((counts, vote) => {
    counts[vote.candidateAthleteId] = (counts[vote.candidateAthleteId] ?? 0) + 1
    return counts
  }, {})
}

function getMatchMvpLeaders(
  players: MatchScoreboardEntry[],
  voteCounts: Record<number, number>
) {
  const maxVotes = players.reduce(
    (max, player) => Math.max(max, voteCounts[player.athlete.id] ?? 0),
    0
  )

  return {
    maxVotes,
    leaders:
      maxVotes > 0
        ? players.filter(player => (voteCounts[player.athlete.id] ?? 0) === maxVotes)
        : []
  }
}

function getMatchPerformanceRating(stat: MatchPlayerStat, athlete: Athlete) {
  if (typeof stat.periodAverageRating === 'number' && Number.isFinite(stat.periodAverageRating)) {
    return Math.round(Math.min(10, Math.max(1, stat.periodAverageRating)) * 10) / 10
  }

  const isDefenderOrGoalkeeper =
    athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'
  const goals = Math.max(0, Number(stat.goals) || 0)
  const assists = Math.max(0, Number(stat.assists) || 0)
  const minutes = Math.max(0, Number(stat.minutes) || 0)
  const gameRating = stat.coachMatchGameRating ?? 6
  const engagementRating = stat.coachMatchEngagementRating ?? 6
  const tacticalBonus = (stat.tacticalInstructions ?? []).reduce(
    (bonus, instruction) =>
      bonus +
      (instruction.status === 'done'
        ? 0.2
        : instruction.status === 'failed'
          ? -0.25
          : 0),
    0
  )

  let rating =
    6 +
    (gameRating - 6) * 0.25 +
    (engagementRating - 6) * 0.2 +
    (stat.coachMatchBeyondScaleBonus ?? 0) * 0.25 +
    goals * (isDefenderOrGoalkeeper ? 0.8 : 0.6) +
    assists * (isDefenderOrGoalkeeper ? 0.55 : 0.45) +
    tacticalBonus

  if (isDefenderOrGoalkeeper && stat.cleanSheet) {
    rating += minutes >= 45 ? 0.5 : 0.25
  }

  rating = Math.min(10, Math.max(1, rating))
  return Math.round(rating * 10) / 10
}

function formatMatchSelfRating(value: unknown): string {
  const numericValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numericValue)) return '—'
  const clamped = Math.min(10, Math.max(1, Math.round(numericValue)))
  return `${clamped}/10`
}

const menu = [
  'Dashboard',
  'Kalendarz',
  'Zawodnicy',
  'Statystyki sezonu',
  'Cele zawodników',
  'Forma zawodników',
  'Mecze',
  'Treningi',
  'Testy sportowe',
  'Analityka',
  'Wyzwania',
  'Ustawienia'
]

const menuIcons: Record<string, string> = {
  Dashboard: '◈',
  Kalendarz: '📅',
  Zawodnicy: '♙',
  'Statystyki sezonu': '📈',
  'Cele zawodników': '🎯',
  'Forma zawodników': '⭐',
  Mecze: '🏆',
  Treningi: '⚽',
  'Testy sportowe': '◉',
  Analityka: '▥',
  Wyzwania: '🔥',
  Ustawienia: '⚙'
}

const POLISH_MONTHS = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień'
]

const SEASON_GOAL_METRICS: Array<{
  key: SeasonGoalMetric
  label: string
  noun: string
  icon: string
}> = [
  { key: 'goals', label: 'Bramki', noun: 'bramek', icon: '⚽' },
  { key: 'assists', label: 'Asysty', noun: 'asyst', icon: '👟' },
  { key: 'matches', label: 'Występy', noun: 'występów', icon: '🏟️' },
  { key: 'minutes', label: 'Minuty', noun: 'minut', icon: '⏱️' },
  { key: 'wins', label: 'Wygrane mecze', noun: 'wygranych meczów', icon: '🏆' },
  { key: 'cleanSheets', label: 'Czyste konta', noun: 'czystych kont', icon: '🧤' }
]

function getMatchScore(result: string): { team: number; opponent: number } | null {
  const parsed = result.trim().match(/^(\d+)\s*[:\-–—]\s*(\d+)$/)
  if (!parsed) return null
  return { team: Number(parsed[1]), opponent: Number(parsed[2]) }
}

function getSeasonGoalProgress(
  goal: SeasonGoal,
  stats: Pick<MatchRankingRow, 'goals' | 'assists' | 'matches' | 'minutes' | 'wins' | 'cleanSheets'>
) {
  return SEASON_GOAL_METRICS.flatMap(metric => {
    const target = goal[metric.key]
    if (typeof target !== 'number' || target <= 0) return []

    const current = stats[metric.key]
    return [{
      ...metric,
      target,
      current,
      remaining: Math.max(0, target - current),
      percentage: Math.min(100, Math.round((current / target) * 100))
    }]
  })
}

// Odfiltrowuje # oraz numery koszulek z inicjałów (np. Mati#1 -> MA, Paweł T#15 -> PT)
function getPlayerInitials(fullName: string): string {
  const withoutTags = fullName.replace(/#\d*/g, ' ').trim()
  const parts = withoutTags
    .split(/\s+/)
    .map(p => p.replace(/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, ''))
    .filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getShortPlayerName(fullName: string): string {
  const cleaned = fullName.replace(/#\d*/g, '').trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return fullName.trim()
  if (parts.length === 1) return parts[0]
  return `${parts[0]} ${parts[parts.length - 1][0]}.`
}

function generateAthletePin(): string {
  const values = new Uint16Array(1)
  const limit = 65536 - (65536 % 9000)
  do {
    window.crypto.getRandomValues(values)
  } while (values[0] >= limit)
  return String(1000 + (values[0] % 9000))
}

function withoutAthletePin(athlete: Athlete): Athlete {
  const visibleAthlete = { ...athlete }
  delete visibleAthlete.pin
  return visibleAthlete
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) as T : fallback
  } catch {
    return fallback
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function requestApi(
  path: string,
  method: 'GET' | 'POST',
  body?: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
    body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined
  })

  let result: unknown
  try {
    result = await response.json()
  } catch {
    result = undefined
  }
  if (!response.ok) {
    const message = isRecord(result) && typeof result.error === 'string'
      ? result.error
      : `Żądanie nie powiodło się (${response.status}).`
    throw new Error(message)
  }
  if (!isRecord(result)) throw new Error('Nieprawidłowa odpowiedź serwera.')
  return result
}

function parseAttempts(value: string): number[] {
  return value
    .split(/[;,\s]+/)
    .map(item => Number(item.replace(',', '.')))
    .filter(value => Number.isFinite(value) && value > 0)
}

function bestAttempt(values: number[], direction: 'higher' | 'lower') {
  if (!values.length) return null
  return direction === 'higher'
    ? Math.max(...values)
    : Math.min(...values)
}

function formatNumber(value: number) {
  return Number(value.toFixed(2)).toString()
}

function getDifference(value: number, norm: number, direction: 'higher' | 'lower') {
  return direction === 'higher' ? norm - value : value - norm
}

function normalizeFormScore(rawVal: number): number {
  if (!Number.isFinite(rawVal)) return 50
  const scaled = rawVal <= 15 ? rawVal * 10 : rawVal
  return Math.round(Math.min(100, Math.max(0, scaled)))
}

function getFormStatusInfo(score: number) {
  const pts = normalizeFormScore(score)
  if (pts >= 80) {
    return {
      bg: '#431407',
      border: '#f97316',
      color: '#fed7aa',
      emoji: '🔥',
      label: 'Znakomita',
      upperLabel: '🔥 ZNAKOMITA'
    }
  }
  if (pts >= 65) {
    return {
      bg: '#13362b',
      border: '#21634b',
      color: '#86efac',
      emoji: '🟢',
      label: 'Dobra',
      upperLabel: '🟢 DOBRA'
    }
  }
  if (pts >= 48) {
    return {
      bg: '#3d2e14',
      border: '#75561e',
      color: '#fcd34d',
      emoji: '🟡',
      label: 'Neutralna',
      upperLabel: '🟡 NEUTRALNA'
    }
  }
  return {
    bg: '#48232c',
    border: '#783743',
    color: '#fecaca',
    emoji: '🔴',
    label: 'Słabsza',
    upperLabel: '🔴 SŁABSZA'
  }
}

function getTrainingRatingStyle(rating: number) {
  if (rating >= 8) {
    return {
      bg: '#13362b',
      border: '#21634b',
      color: '#86efac',
      label: 'Bardzo dobry'
    }
  }
  if (rating >= 5) {
    return {
      bg: '#3d2e14',
      border: '#75561e',
      color: '#fcd34d',
      label: 'Przeciętny / OK'
    }
  }
  return {
    bg: '#48232c',
    border: '#783743',
    color: '#fecaca',
    label: 'Do poprawy'
  }
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxWidth = 950
        const scale = img.width > maxWidth ? maxWidth / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(reader.result as string)
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      }
      img.onerror = () => reject(new Error('Nie udało się wczytać obrazu.'))
      img.src = reader.result as string
    }
    reader.onerror = () => reject(new Error('Błąd odczytu pliku.'))
    reader.readAsDataURL(file)
  })
}

function getCurrentMondayDate(): string {
  const now = new Date()
  const day = now.getDay()
  const diff = now.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(now.setDate(diff))
  return monday.toLocaleDateString('en-CA')
}

function getCurrentSundayDate(): string {
  const mondayStr = getCurrentMondayDate()
  const d = new Date(mondayStr)
  d.setDate(d.getDate() + 6)
  return d.toLocaleDateString('en-CA')
}

function getWeekRangeForDate(dateStr: string): { weekStart: string; weekEnd: string } {
  const parsed = new Date(`${dateStr}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) {
    return { weekStart: getCurrentMondayDate(), weekEnd: getCurrentSundayDate() }
  }
  const day = parsed.getDay()
  const diffToMonday = parsed.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(parsed)
  monday.setDate(diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return {
    weekStart: monday.toLocaleDateString('en-CA'),
    weekEnd: sunday.toLocaleDateString('en-CA')
  }
}

function MatchStatsLine({ athlete, stat }: { athlete: Athlete; stat: MatchPlayerStat }) {
  const rating = getMatchPerformanceRating(stat, athlete)
  const ratingStyle = getTrainingRatingStyle(rating)

  return (
    <div className="match-player-stats">
      <span>{stat.minutes ?? 0}&apos;</span>
      <span>⚽ {stat.goals}</span>
      <span>👟 {stat.assists}</span>
      <span
        className="match-player-rating"
        style={{
          color: ratingStyle.color,
          background: ratingStyle.bg,
          borderColor: ratingStyle.border
        }}
        title={`Ocena występu: ${rating.toFixed(1)}/10`}
      >
        {rating.toFixed(1)}
      </span>
    </div>
  )
}

function MatchMvpBadge({
  voteCount,
  isLeader,
  isSelected
}: {
  voteCount: number
  isLeader: boolean
  isSelected?: boolean
}) {
  return (
    <span
      className={`match-mvp-badge ${isLeader ? 'leader' : ''} ${isSelected ? 'selected' : ''}`}
      aria-label={`Głosy MVP: ${voteCount}`}
      title={`Głosy na MVP: ${voteCount}`}
    >
      👑 {voteCount}
    </span>
  )
}

function addDaysToDate(dateStr: string, daysToAdd: number): string {
  const parsed = new Date(`${dateStr}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  parsed.setDate(parsed.getDate() + daysToAdd)
  return parsed.toLocaleDateString('en-CA')
}

function buildMonthCells(year: number, monthIndex: number): Array<{ dateStr: string; dayNumber: number; inMonth: boolean }> {
  const firstDayOfMonth = new Date(year, monthIndex, 1)
  const jsWeekday = firstDayOfMonth.getDay()
  const offsetFromMonday = jsWeekday === 0 ? 6 : jsWeekday - 1
  const gridStart = new Date(year, monthIndex, 1 - offsetFromMonday)

  const cells: Array<{ dateStr: string; dayNumber: number; inMonth: boolean }> = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    cells.push({
      dateStr: `${y}-${m}-${day}`,
      dayNumber: d.getDate(),
      inMonth: d.getMonth() === monthIndex
    })
  }
  return cells
}

function App() {
  const [active, setActive] = useState('Dashboard')

  const [cloudStatus, setCloudStatus] = useState<'loading' | 'synced' | 'saving' | 'error'>('loading')
  const cloudStatusRef = useRef(cloudStatus)
  const cloudPushFailed = useRef(false)
  const [cloudRetry, setCloudRetry] = useState(0)
  const [cloudErrorMsg, setCloudErrorMsg] = useState<string>('')
  const isInitialCloudLoadDone = useRef(false)
  const skipNextCloudPush = useRef(false)
  const sessionStateReady = useRef(false)
  const logoutPending = useRef(false)
  const pullFromCloudRef = useRef<((silent?: boolean) => Promise<void>) | null>(null)
  const completePortalLoginRef = useRef<((athlete: Athlete) => void) | null>(null)
  const [serverSessionRole, setServerSessionRole] = useState<'coach' | 'player' | null>(null)
  const [cloudSessionReady, setCloudSessionReady] = useState(false)
  const [pendingPlayerLoginAthleteId, setPendingPlayerLoginAthleteId] = useState<number | null>(null)

  useEffect(() => {
    cloudStatusRef.current = cloudStatus
  }, [cloudStatus])

  const [coachPin, setCoachPin] = useState<string>('')
  const [coachAuthenticated, setCoachAuthenticated] = useState<boolean>(false)
  const [roleGateStep, setRoleGateStep] = useState<'select' | 'coach-pin'>('select')
  const [gateCoachPinInput, setGateCoachPinInput] = useState<string>('')
  const [gateCoachPinError, setGateCoachPinError] = useState<string>('')

  const [pinModalOpen, setPinModalOpen] = useState<boolean>(false)
  const [pinAttemptInput, setPinAttemptInput] = useState<string>('')
  const [pinError, setPinError] = useState<string>('')

  const [athletes, setAthletes] = useState<Athlete[]>(() =>
    readStorage<Athlete[]>('rudzik-football-athletes', []).map(withoutAthletePin)
  )
  const [arrivals, setArrivals] = useState<Arrival[]>(() => readStorage('rudzik-football-arrivals', []))
  const [departures, setDepartures] = useState<Departure[]>(() => readStorage('rudzik-football-departures', []))
  const [positionNeeds, setPositionNeeds] = useState<PositionNeed[]>(() => readStorage('rudzik-football-position-needs', []))
  const approvedTransferIds = useRef(new Set<string>())
  const protectedChangesVersion = useRef(0)
  const submittedArrivalNames = useRef(new Set<string>())
  const submittedDepartureIds = useRef(new Set<number>())
  const lastTransferAthleteId = useRef(0)
  const activeAthletes = athletes.filter(athlete => !athlete.inactive)
  const [athletePositionFilter, setAthletePositionFilter] =
    useState<PositionFilter>('Wszyscy')
  const displayAthletesByPosition =
    athletePositionFilter === 'Wszyscy'
      ? activeAthletes
      : activeAthletes.filter(athlete => athlete.position === athletePositionFilter)

  const [tests, setTests] = useState<SportTest[]>(() =>
    readStorage<SportTest[]>('rudzik-football-tests', []).map(test => ({
      ...test,
      category: test.category ?? 'physical'
    }))
  )

  const [measurements, setMeasurements] = useState<Measurement[]>(() =>
    readStorage('rudzik-football-measurements', [])
  )

  const [matches, setMatches] = useState<MatchRecord[]>(() =>
    readStorage<MatchRecord[]>('rudzik-football-matches', []).map(m => ({
      ...m,
      status: m.status ?? 'completed'
    }))
  )

  const [challenges, setChallenges] = useState<Challenge[]>(() =>
    readStorage('rudzik-football-challenges', [])
  )
  const [seasonGoals, setSeasonGoals] = useState<SeasonGoal[]>(() =>
    readStorage('rudzik-football-season-goals', [])
  )

  const [trainingNotes, setTrainingNotes] = useState<TrainingNote[]>(() =>
    readStorage<TrainingNote[]>('rudzik-football-trainings', []).map(item => ({
      ...item,
      status: item.status ?? 'completed'
    }))
  )

  const [calendarEvents, setCalendarEvents] = useState<CalendarCustomEvent[]>(() =>
    readStorage('rudzik-football-calendar-events', [])
  )

  const [playerTrainingSurveys, setPlayerTrainingSurveys] = useState<PlayerTrainingWeekSurvey[]>(() =>
    readStorage('rudzik-football-player-training-surveys', [])
  )

  const [weeklyRatings, setWeeklyRatings] = useState<WeeklyRatingRecord[]>(() =>
    readStorage('rudzik-football-weekly-ratings', [])
  )

  const [prevRoundMatchId, setPrevRoundMatchId] = useState<string>(() =>
    readStorage('rudzik-football-prev-round-match-id', '')
  )

  const [previewImage, setPreviewImage] = useState<string | null>(null)

  const [individualNorms, setIndividualNorms] = useState<IndividualNorms>(() =>
    readStorage('rudzik-football-individual-norms', {})
  )

  const [asymmetrySettings, setAsymmetrySettings] = useState<AsymmetrySettings>(() => {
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
  })

  const [latePenaltyPerSession, setLatePenaltyPerSession] = useState<number>(() => {
    const saved = readStorage<number>('rudzik-football-late-penalty', DEFAULT_LATE_PENALTY)
    if (!Number.isFinite(saved) || saved < 0) return DEFAULT_LATE_PENALTY
    return saved <= 2 ? Math.round(saved * 10) : Math.min(20, saved)
  })

  // Stan Kalendarza
  const todayIso = new Date().toLocaleDateString('en-CA')
  const [calMonthDate, setCalMonthDate] = useState<{ year: number; month: number }>(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [calSelectedDate, setCalSelectedDate] = useState<string>(todayIso)
  const [calNewType, setCalNewType] = useState<'match' | 'training' | 'briefing' | 'event'>('match')
  const [calNewTime, setCalNewTime] = useState<string>('18:00')
  const [calNewTitle, setCalNewTitle] = useState<string>('')
  const [calNewDesc, setCalNewDesc] = useState<string>('')
  const [calNewMatchType, setCalNewMatchType] = useState<'league' | 'friendly'>('league')
  const [calNewMeetingTime, setCalNewMeetingTime] = useState<string>('')
  const [calNewLocation, setCalNewLocation] = useState<string>('')

  const [seasonMatchFilter, setSeasonMatchFilter] = useState<'all' | 'league' | 'friendly'>('all')
  const [seasonShowPlayersWithoutAppearances, setSeasonShowPlayersWithoutAppearances] = useState(false)
  const [seasonStatsEditorAthleteId, setSeasonStatsEditorAthleteId] = useState<number | null>(null)
  const [seasonStatsDrafts, setSeasonStatsDrafts] = useState<Record<number, SeasonMatchStatDraft>>({})
  const [formSubTab, setFormSubTab] = useState<'week' | 'ranking' | 'history'>('week')
  const [ratingModalAthleteId, setRatingModalAthleteId] = useState<number | null>(null)

  const [surveyMode, setSurveyMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.has('ankieta') || params.has('wyzwanie') || params.has('zawodnik') || params.has('rating')
  })
  const [playerPortalTab, setPlayerPortalTab] = useState<'calendar' | 'match' | 'trainingWeek' | 'challenge' | 'goals' | 'rating' | 'tests'>(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('wyzwanie')) return 'challenge'
    if (params.has('rating')) return 'rating'
    return 'calendar'
  })

  const [portalLoginAthleteId, setPortalLoginAthleteId] = useState<string>('')
  const [portalLoginPinInput, setPortalLoginPinInput] = useState<string>('')
  const [loggedInAthleteId, setLoggedInAthleteId] = useState<number | null>(null)
  const returnToPlay = useReturnToPlay(serverSessionRole, loggedInAthleteId)
  const [showReturnToPlay, setShowReturnToPlay] = useState(false)
  const injuredAthletes = new Set(returnToPlay.records
    .filter(record => (record.data.status === 'Wyłączony całkowicie' || record.data.status === 'Trening indywidualny') &&
      activeAthletes.some(athlete => athlete.id === record.athlete_id))
    .map(record => record.athlete_id)).size
  const [portalLoginError, setPortalLoginError] = useState<string>('')
  const [statsConsentModalMode, setStatsConsentModalMode] = useState<'gate' | 'read' | null>(null)
  const [pendingStatsConsentAthleteId, setPendingStatsConsentAthleteId] = useState<number | null>(null)
  const [statsConsentChecked, setStatsConsentChecked] = useState(false)
  const [statsConsentModalError, setStatsConsentModalError] = useState('')
  const [playerDisplayNameDraft, setPlayerDisplayNameDraft] = useState('')
  const [playerShirtNumberDraft, setPlayerShirtNumberDraft] = useState('')
  const [selectedAvatarBodyPart, setSelectedAvatarBodyPart] = useState<AvatarBodyPart | null>(null)
  const [seasonGoalDraft, setSeasonGoalDraft] = useState<SeasonGoalDraft>({
    goals: '',
    assists: '',
    matches: '',
    minutes: '',
    wins: '',
    cleanSheets: ''
  })
  const [seasonGoalSearch, setSeasonGoalSearch] = useState('')
  const [seasonGoalStatusFilter, setSeasonGoalStatusFilter] =
    useState<'all' | 'in-progress' | 'completed'>('all')
  const [seasonGoalPositionFilter, setSeasonGoalPositionFilter] =
    useState<PositionFilter>('Wszyscy')
  const seasonGoalDraftLoadedFor = useRef<number | null>(null)

  const [surveyMatchId, setSurveyMatchId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('ankieta') ?? ''
  })
  const [surveyGameRating, setSurveyGameRating] = useState<number>(7)
  const [surveyEngagement, setSurveyEngagement] = useState<number>(8)
  const [surveyFatigue, setSurveyFatigue] = useState<number>(7)
  const [surveyPlayerNote, setSurveyPlayerNote] = useState<string>('')
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'warning' } | null>(null)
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

  const [playerTrainWeekStart, setPlayerTrainWeekStart] = useState<string>(getCurrentMondayDate)
  const [playerSessionDrafts, setPlayerSessionDrafts] = useState<
    Record<number, { engagement: number; note: string }>
  >({})

  const [playerOpenTestEntryId, setPlayerOpenTestEntryId] = useState<number | null>(null)
  const [playerTestDateInput, setPlayerTestDateInput] = useState<string>(new Date().toLocaleDateString('en-CA'))
  const [playerTestAttemptsInput, setPlayerTestAttemptsInput] = useState<string>('')
  const [playerTestLeftInput, setPlayerTestLeftInput] = useState<string>('')
  const [playerTestRightInput, setPlayerTestRightInput] = useState<string>('')

  const [playerChallengeId, setPlayerChallengeId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('wyzwanie') ?? ''
  })
  const [playerChallengeValue, setPlayerChallengeValue] = useState<string>('')
  const [playerChallengeCompleted, setPlayerChallengeCompleted] = useState<boolean>(true)
  const [playerChallengePhoto, setPlayerChallengePhoto] = useState<string | undefined>(undefined)
  const [playerChallengeNote, setPlayerChallengeNote] = useState<string>('')

  const [weekStartInput, setWeekStartInput] = useState<string>(getCurrentMondayDate)
  const [weekEndInput, setWeekEndInput] = useState<string>(getCurrentSundayDate)
  const [weekManualPlannedSessions, setWeekManualPlannedSessions] = useState<number | null>(null)
  const [weekForceWinterMode, setWeekForceWinterMode] = useState<boolean | null>(null)
  const [weekLabelInput, setWeekLabelInput] = useState<string>('')
  const [weekDraftAttended, setWeekDraftAttended] = useState<Record<number, number>>({})
  const [weekDraftLateCount, setWeekDraftLateCount] = useState<Record<number, number>>({})
  const [weekDraftWinsCount, setWeekDraftWinsCount] = useState<Record<number, number>>({})
  const [weekDraftGameScore, setWeekDraftGameScore] = useState<Record<number, number>>({})
  const [weekDraftEngagementScore, setWeekDraftEngagementScore] = useState<Record<number, number>>({})
  const [weekDraftBeyondBonus, setWeekDraftBeyondBonus] = useState<Record<number, number>>({})
  const [weekDraftCoachAdj, setWeekDraftCoachAdj] = useState<Record<number, number>>({})
  const [weekDraftFeedback, setWeekDraftFeedback] = useState<Record<number, string>>({})

  const [chTitle, setChTitle] = useState('')
  const [chDescription, setChDescription] = useState('')
  const [chStartDate, setChStartDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [chEndDate, setChEndDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 7)
    return d.toLocaleDateString('en-CA')
  })
  const [chMode, setChMode] = useState<'metric' | 'completion'>('metric')
  const [chUnit, setChUnit] = useState('min')
  const [chDirection, setChDirection] = useState<'higher' | 'lower'>('lower')
  const [chRequirePhoto, setChRequirePhoto] = useState<boolean>(true)

  const [coachChEntryAthleteId, setCoachChEntryAthleteId] = useState<Record<number, string>>({})
  const [coachChEntryValue, setCoachChEntryValue] = useState<Record<number, string>>({})

  const [name, setName] = useState('')
  const [position, setPosition] = useState('Napastnik')
  const [athletePinInput, setAthletePinInput] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null)

  const [testName, setTestName] = useState('')
  const [testUnit, setTestUnit] = useState('')
  const [testDirection, setTestDirection] = useState<'higher' | 'lower'>('higher')
  const [testType, setTestType] = useState<'single' | 'bilateral'>('single')
  const [testTeamNorm, setTestTeamNorm] = useState('')
  const [testAllowPlayerEntry, setTestAllowPlayerEntry] = useState<boolean>(false)
  const [testBodyPart, setTestBodyPart] = useState<TestBodyPart | ''>('')
  const [editingTestId, setEditingTestId] = useState<number | null>(null)
  const [rastOpen, setRastOpen] = useState(false)
  const rastSavePending = useRef(false)

  const [testCategoryView, setTestCategoryView] = useState<TestCategoryFilter>('all')
  const [testFormCategory, setTestFormCategory] = useState<SportTestCategory>('speed')
  const [measurementCategoryFilter, setMeasurementCategoryFilter] =
    useState<TestCategoryFilter>('all')
  const [athleteTestCategoryFilter, setAthleteTestCategoryFilter] =
    useState<TestCategoryFilter>('all')
  const [playerTestCategoryFilter, setPlayerTestCategoryFilter] =
    useState<TestCategoryFilter>('all')

  const [analyticsSection, setAnalyticsSection] =
    useState<AnalyticsSection>(null)

  const [measurementTestId, setMeasurementTestId] = useState('')
  const [measurementDate, setMeasurementDate] = useState(
    new Date().toLocaleDateString('en-CA')
  )
  const [attemptsInput, setAttemptsInput] = useState('')
  const [leftAttemptsInput, setLeftAttemptsInput] = useState('')
  const [rightAttemptsInput, setRightAttemptsInput] = useState('')

  // Zakładki w module Mecze + Okienko modalne po kliknięciu zawodnika
  const [matchesSubTab, setMatchesSubTab] = useState<'list' | 'builder' | 'summary'>('list')
  const [matchModalAthleteId, setMatchModalAthleteId] = useState<number | null>(null)

  const [summaryStartDate, setSummaryStartDate] = useState(() => {
    const today = new Date().toLocaleDateString('en-CA')
    return `${today.slice(0, 7)}-01`
  })
  const [summaryEndDate, setSummaryEndDate] = useState(() => new Date().toLocaleDateString('en-CA'))
  const [summaryFormation, setSummaryFormation] = useState('1-4-3-3')
  const [summaryResultInput, setSummaryResultInput] = useState('')
  const [summaryDraft, setSummaryDraft] = useState<MatchPeriodSummaryDraft | null>(null)
  const [summaryError, setSummaryError] = useState('')

  const [matchDate, setMatchDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [matchTime, setMatchTime] = useState('15:00')
  const [matchMeetingTime, setMatchMeetingTime] = useState('')
  const [matchLocation, setMatchLocation] = useState('')
  const [matchType, setMatchType] = useState<'league' | 'friendly'>('league')
  const [matchTypeFilter, setMatchTypeFilter] = useState<'all' | 'league' | 'friendly'>('all')
  const [matchOpponent, setMatchOpponent] = useState('')
  const [matchResult, setMatchResult] = useState('')
  const [matchFormation, setMatchFormation] = useState<string>('1-4-3-3')
  const [matchStatus, setMatchStatus] = useState<'planned' | 'completed'>('planned')
  const [matchCoachNote, setMatchCoachNote] = useState('')
  const [editingMatchId, setEditingMatchId] = useState<number | null>(null)
  const [activePitchSlotId, setActivePitchSlotId] = useState<string | null>('st')
  const [newTacticalInputByPlayer, setNewTacticalInputByPlayer] = useState<Record<number, string>>({})

  const [matchDraftStats, setMatchDraftStats] = useState<
    Record<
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
  >({})

  const [editingMatchNoteId, setEditingMatchNoteId] = useState<number | null>(null)
  const [editingMatchNoteText, setEditingMatchNoteText] = useState<string>('')
  const [postMatchCommentTarget, setPostMatchCommentTarget] = useState<{
    matchId: number
    athleteId: number
  } | null>(null)
  const [postMatchCommentDraft, setPostMatchCommentDraft] = useState('')

  const [batchWeekMonday, setBatchWeekMonday] = useState<string>(getCurrentMondayDate)
  const [batchTrainingsCount, setBatchTrainingsCount] = useState<number>(1)

  const [trainingDate, setTrainingDate] = useState(new Date().toLocaleDateString('en-CA'))
  const [trainingTime, setTrainingTime] = useState('18:30')
  const [trainingTitle, setTrainingTitle] = useState('')
  const [trainingStatus, setTrainingStatus] = useState<'planned' | 'completed'>('planned')
  const [trainingIntro, setTrainingIntro] = useState('')
  const [trainingMain, setTrainingMain] = useState('')
  const [trainingClosing, setTrainingClosing] = useState('')
  const [trainingDescriptive, setTrainingDescriptive] = useState('')
  const [trainingImages, setTrainingImages] = useState<string[]>([])
  const [trainingRating, setTrainingRating] = useState<number>(8)
  const [trainingComment, setTrainingComment] = useState('')
  const [trainingWinningEnabled, setTrainingWinningEnabled] = useState<boolean>(false)
  const [trainingWinningLabel, setTrainingWinningLabel] = useState<string>('')
  const [editingTrainingId, setEditingTrainingId] = useState<number | null>(null)
  const [trainingCoachTab, setTrainingCoachTab] = useState<'list' | 'manage'>('list')
  const [trainingDraftAttendance, setTrainingDraftAttendance] = useState<
    Record<number, { present: boolean; late: boolean; winner: boolean; coachEngagement: number }>
  >({})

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
      const result = await requestApi('/api/state', 'GET')
      if (requestVersion !== protectedChangesVersion.current) return
      if (result.authenticated === true && isRecord(result.payload)) {
        const role = result.role === 'coach' || result.role === 'player'
          ? result.role
          : null
        if (!role) throw new Error('Nieprawidłowa rola sesji.')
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
    localStorage.setItem('rudzik-football-measurements', JSON.stringify(measurements))
  }, [measurements])

  useEffect(() => {
    localStorage.setItem('rudzik-football-matches', JSON.stringify(matches))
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
        }

        await requestApi('/api/state', 'POST', { payload })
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

  type UnifiedCalendarItem = {
    uid: string
    sourceType: 'match' | 'training' | 'briefing' | 'event'
    sourceId: number
    date: string
    time: string
    shortLabel: string
    fullTitle: string
    subtitle?: string
    status?: 'planned' | 'completed'
    matchType?: 'league' | 'friendly'
    meetingTime?: string
    location?: string
  }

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
        coachPrivateNote: cleanDesc,
        playerStats: activeAthletes.map(a => ({
          athleteId: a.id,
          role: 'bench',
          minutes: 0,
          goals: 0,
          assists: 0
        }))
      }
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
      const result = await requestApi('/api/auth', 'POST', {
        action: 'login',
        role: 'player',
        athleteId: athlete.id,
        pin: portalLoginPinInput.trim()
      })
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
      const result = await requestApi('/api/consent', 'POST', { accepted: true })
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
      await requestApi('/api/auth', 'POST', { action: 'logout' })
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
      const result = await requestApi('/api/auth', 'POST', {
        action: 'login',
        role: 'coach',
        pin: gateCoachPinInput.trim()
      })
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
      const result = await requestApi('/api/auth', 'POST', {
        action: 'login',
        role: 'coach',
        pin: pinAttemptInput.trim()
      })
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
      matchType,
      opponent: matchOpponent.trim(),
      result: matchResult.trim() || '—',
      formation: matchFormation,
      status: finalMatchStatus,
      coachPrivateNote: matchCoachNote.trim() || undefined,
      playerStats
    }

    if (editingMatchId !== null) {
      setMatches(current =>
        current.map(m =>
          m.id === editingMatchId
            ? { id: m.id, ...matchPayload, mvpVotes: m.mvpVotes ?? [] }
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
                        ⚽ Otwórz boisko taktyczne i skład →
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
                  {calNewType === 'match' ? 'Dodatkowy opis (opcjonalnie)' : 'Miejsce / krótki opis (opcjonalnie)'}
                </span>
                <textarea
                  className="field"
                  rows={2}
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

  // =========================================================================
  // EKRAN POWITALNY (BRAMKA WYBORU ROLI: TRENER + PIN / ZAWODNIK)
  // =========================================================================
  if (!surveyMode && !coachAuthenticated) {
    return (
      <div className="app-shell" style={{ padding: '42px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <style>{`
          * { box-sizing: border-box; }
          body { margin: 0; background: #09090b; color: #ffffff; display: block !important; }
          #root { width: 100%; max-width: none; margin: 0; padding: 0; text-align: left; }
          h1, h2, h3 { color: #ffffff !important; }
          button, input, select { font: inherit; }
          button { cursor: pointer; }
          .app-shell {
            min-height: 100vh; background: #09090b; color: #ffffff;
            font-family: Arial, sans-serif;
          }
          .gate-wrap {
            width: 100%; max-width: 560px; margin: 0 auto;
          }
          .panel {
            background: #141211; border: 1px solid #2c2420;
            border-radius: 18px; padding: 28px;
          }
          .role-grid {
            display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-top: 20px;
          }
          .role-card {
            text-align: left; background: linear-gradient(135deg, #1f1714, #141110);
            border: 1px solid #3f2b22; border-radius: 15px; padding: 22px 18px;
            color: #ffffff; transition: .2s;
          }
          .role-card:hover {
            transform: translateY(-3px); border-color: #f97316;
            background: linear-gradient(135deg, #2b1d17, #1a1412);
          }
          .field {
            display: block; width: 100%; padding: 13px 14px;
            border-radius: 10px; background: #0c0a09;
            border: 1px solid #382c26; color: #ffffff; margin-top: 8px; outline: none;
          }
          .field:focus { border-color: #f97316; }
          .primary {
            width: 100%;
            background: linear-gradient(110deg, #c2410c, #ea580c);
            color: #ffffff; border: 0; border-radius: 10px;
            padding: 14px 18px; font-weight: bold; font-size: 15px;
          }
          .primary:hover { filter: brightness(1.1); }
          .secondary {
            background: #221d1b; color: #f4f4f5;
            border: 1px solid #3f3531; border-radius: 9px; padding: 10px 14px; font-size: 13px;
          }
          .muted { color: #a1a1aa; }
          @media(max-width: 500px) {
            .role-grid { grid-template-columns: 1fr; }
          }
        `}</style>

        <div className="gate-wrap">
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div style={{ fontSize: 25, fontWeight: 900, letterSpacing: 1.2, color: '#ffffff' }}>
              RUDZIK<span style={{ color: '#f97316' }}> FOOTBALL</span>
            </div>
            <div style={{ color: '#a1a1aa', fontSize: 10, letterSpacing: 2.2, marginTop: 6 }}>
              SENIOR TEAM PERFORMANCE SYSTEM
            </div>
            <div style={{ fontSize: 11, color: cloudStatus === 'synced' ? '#86efac' : '#fdba74', marginTop: 8 }}>
              {cloudStatus === 'synced' && '☁️ Połączono z chmurą na żywo'}
              {cloudStatus === 'loading' && '⏳ Łączenie z chmurą...'}
              {cloudStatus === 'error' && `⚠️ Błąd chmury: ${cloudErrorMsg}`}
            </div>
          </div>

          <div className="panel">
            {roleGateStep === 'select' ? (
              <>
                <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
                  WYBÓR DOSTĘPU
                </div>
                <h1 style={{ fontSize: 22, margin: '6px 0 8px' }}>Wybierz swój panel</h1>
                <p className="muted" style={{ fontSize: 13, margin: 0, lineHeight: 1.6 }}>
                  Dostęp do Dashboardu i zarządzania drużyną jest chroniony kodem PIN Trenera. Zawodnicy logują się swoim indywidualnym PIN-em.
                </p>

                <div className="role-grid">
                  <button
                    type="button"
                    className="role-card"
                    onClick={() => {
                      setRoleGateStep('coach-pin')
                      setGateCoachPinInput('')
                      setGateCoachPinError('')
                    }}
                  >
                    <div style={{ fontSize: 30, marginBottom: 12 }}>👔</div>
                    <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>Panel Trenera</div>
                    <div className="muted" style={{ fontSize: 12, lineHeight: 1.5 }}>
                      Dashboard, kalendarz, boisko taktyczne, forma (0–100), mecze i treningi (wymaga PIN-u trenera).
                    </div>
                  </button>

                  <button
                    type="button"
                    className="role-card"
                    onClick={() => openPlayerPortal('calendar')}
                  >
                    <div style={{ fontSize: 30, marginBottom: 12 }}>⚽</div>
                    <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>Strefa Zawodnika</div>
                    <div className="muted" style={{ fontSize: 12, lineHeight: 1.5 }}>
                      Kalendarz drużyny, Twoje statystyki sezonu, konspekty treningów i zadania na mecz.
                    </div>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
                    AUTORYZACJA TRENERA
                  </div>
                  <button
                    type="button"
                    className="secondary"
                    style={{ padding: '6px 11px', fontSize: 12 }}
                    onClick={() => {
                      setRoleGateStep('select')
                      setGateCoachPinError('')
                    }}
                  >
                    ← Wróć
                  </button>
                </div>

                <h2 style={{ fontSize: 20, margin: '4px 0 8px' }}>🔒 Wpisz PIN Trenera</h2>
                <p className="muted" style={{ fontSize: 13, margin: '0 0 14px', lineHeight: 1.5 }}>
                  Podaj kod PIN trenera, aby odblokować panel Rudzik Football.
                </p>

                <input
                  className="field"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  placeholder="Wpisz PIN Trenera..."
                  value={gateCoachPinInput}
                  onChange={e => {
                    setGateCoachPinInput(e.target.value)
                    setGateCoachPinError('')
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleCoachGateLogin()
                  }}
                />

                {gateCoachPinError && (
                  <div style={{ color: '#fca5a5', fontSize: 12, marginTop: 8, fontWeight: 700 }}>
                    {gateCoachPinError}
                  </div>
                )}

                <div style={{ marginTop: 18 }}>
                  <button type="button" className="primary" onClick={handleCoachGateLogin}>
                    🔓 Wejdź do Panelu Trenera
                  </button>
                </div>
              </>
            )}
          </div>
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <button
              type="button"
              onClick={openStatsConsentInfo}
              style={{
                padding: 4,
                border: 0,
                background: 'transparent',
                color: '#a1a1aa',
                fontSize: 12,
                textDecoration: 'underline'
              }}
            >
              Zasady i zgoda na statystyki
            </button>
          </div>
        </div>
        {renderStatsConsentModal()}
        {renderToast()}
      </div>
    )
  }

  // =========================================================================
  // IZOLOWANY WIDOK ZAWODNIKA (UPORZĄDKOWANE 4 KAFELKI NA GÓRZE + ZAKŁADKI)
  // =========================================================================
  if (surveyMode) {
    const activeAthleteObj =
      loggedInAthleteId !== null
        ? athletes.find(a => a.id === loggedInAthleteId) ?? null
        : null

    const loggedInOverallInfo = activeAthleteObj
      ? overallRatingRows.find(r => r.athleteId === activeAthleteObj.id) ?? null
      : null

    const loggedInAthleteHistory = activeAthleteObj
      ? weeklyRatings
          .map(w => {
            const entry = w.entries.find(e => e.athleteId === activeAthleteObj.id)
            return entry
              ? {
                  weekId: w.id,
                  label: w.label,
                  weekStart: w.weekStart,
                  weekEnd: w.weekEnd,
                  groupAverage: w.groupAverage,
                  entry
                }
              : null
          })
          .filter((item): item is NonNullable<typeof item> => item !== null)
      : []

    const lastWeekRatingItem = loggedInAthleteHistory[0] ?? null
    const lastWeekFormScore = lastWeekRatingItem
      ? normalizeFormScore(lastWeekRatingItem.entry.displayRating ?? lastWeekRatingItem.entry.finalRating)
      : null
    const lastWeekFormStatus = lastWeekFormScore !== null ? getFormStatusInfo(lastWeekFormScore) : null

    const overallFormScore = loggedInOverallInfo ? loggedInOverallInfo.overallRating : null
    const overallFormStatus = overallFormScore !== null ? getFormStatusInfo(overallFormScore) : null

    const prevRoundInfo = activeAthleteObj ? getPreviousRoundFormForAthlete(activeAthleteObj) : null
    const prevRoundStatus =
      prevRoundInfo && prevRoundInfo.score !== null ? getFormStatusInfo(prevRoundInfo.score) : null

    const playerCompletedMatches = activeAthleteObj
      ? completedMatchesOnly.filter(
          m =>
            m.playerStats.some(
              ps =>
                ps.athleteId === activeAthleteObj.id &&
                ((ps.minutes ?? 0) > 0 || ps.goals > 0 || ps.assists > 0 || ps.cleanSheet || ps.role === 'starter')
            )
        )
      : []

    const loggedInMatchesCount = playerCompletedMatches.length

    const loggedInMinutesCount = playerCompletedMatches.reduce((sum, m) => {
      const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
      return sum + (st?.minutes ?? 0)
    }, 0)

    const loggedInGoalsCount = playerCompletedMatches.reduce((sum, m) => {
      const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
      return sum + (st?.goals ?? 0)
    }, 0)

    const loggedInAssistsCount = playerCompletedMatches.reduce((sum, m) => {
      const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
      return sum + (st?.assists ?? 0)
    }, 0)

    const loggedInCleanSheetsCount = playerCompletedMatches.reduce((sum, m) => {
      const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
      return sum + (st?.cleanSheet ? 1 : 0)
    }, 0)
    const loggedInSeasonStats = activeAthleteObj
      ? seasonStatsByAthlete.get(activeAthleteObj.id)
      : undefined

    const avatarGoalTotals = activeAthleteObj
      ? getAvatarGoalTotals(activeAthleteObj.id)
      : { head: 0, leftLeg: 0, rightLeg: 0 }
    const avatarBodyPartTestResults =
      activeAthleteObj && selectedAvatarBodyPart
        ? getAvatarBodyPartTestResults(activeAthleteObj.id, selectedAvatarBodyPart)
        : []

    const isPlayerDefenderOrGk =
      activeAthleteObj?.position === 'Bramkarz' || activeAthleteObj?.position === 'Obrońca'

    const matchEngCoachList = activeAthleteObj
      ? playerCompletedMatches
          .map(m => m.playerStats.find(ps => ps.athleteId === activeAthleteObj.id)?.coachMatchEngagementRating)
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      : []
    const avgMatchEngCoach =
      matchEngCoachList.length > 0
        ? matchEngCoachList.reduce((a, b) => a + b, 0) / matchEngCoachList.length
        : null

    const matchEngSelfList = activeAthleteObj
      ? playerCompletedMatches
          .map(m => m.playerStats.find(ps => ps.athleteId === activeAthleteObj.id)?.engagement)
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      : []
    const avgMatchEngSelf =
      matchEngSelfList.length > 0
        ? matchEngSelfList.reduce((a, b) => a + b, 0) / matchEngSelfList.length
        : null

    const trainEngCoachList = activeAthleteObj
      ? trainingNotes
          .filter(t => (t.status ?? 'completed') === 'completed')
          .map(t => {
            const rec = t.attendance?.find(a => a.athleteId === activeAthleteObj.id)
            return rec?.present && typeof rec.coachEngagement === 'number' ? rec.coachEngagement : null
          })
          .filter((v): v is number => v !== null)
      : []
    const avgTrainEngCoach =
      trainEngCoachList.length > 0
        ? trainEngCoachList.reduce((a, b) => a + b, 0) / trainEngCoachList.length
        : null

    const perSessionSelfEngList = activeAthleteObj
      ? trainingNotes
          .filter(t => (t.status ?? 'completed') === 'completed')
          .map(t => t.attendance?.find(a => a.athleteId === activeAthleteObj.id)?.playerSelfEngagement)
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      : []

    const avgTrainEngSelf =
      perSessionSelfEngList.length > 0
        ? perSessionSelfEngList.reduce((a, b) => a + b, 0) / perSessionSelfEngList.length
        : null

    const completedTrainingSessions = activeAthleteObj
      ? trainingNotes.filter(
          t =>
            (t.status ?? 'completed') === 'completed' &&
            Array.isArray(t.attendance) &&
            t.attendance.some(a => a.athleteId === activeAthleteObj.id)
        )
      : []

    let totalAttendedTrainings = 0
    let totalPlannedTrainings = 0
    if (completedTrainingSessions.length > 0 && activeAthleteObj) {
      totalPlannedTrainings = completedTrainingSessions.length
      totalAttendedTrainings = completedTrainingSessions.filter(t =>
        t.attendance?.some(a => a.athleteId === activeAthleteObj.id && a.present)
      ).length
    } else {
      totalAttendedTrainings = loggedInAthleteHistory.reduce(
        (sum, item) => sum + (item.entry.attendedSessions ?? 0),
        0
      )
      totalPlannedTrainings = loggedInAthleteHistory.reduce(
        (sum, item) => sum + (item.entry.plannedSessions ?? 0),
        0
      )
    }
    const attendancePercentage =
      totalPlannedTrainings > 0
        ? Math.round((totalAttendedTrainings / totalPlannedTrainings) * 100)
        : null

    const playerTestSummaries: PlayerTestSummary[] = activeAthleteObj
      ? tests
          .map((test): PlayerTestSummary | null => {
            const myMeasurements = measurements
              .filter(m => m.athleteId === activeAthleteObj.id && m.testId === test.id)
              .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)

            if (myMeasurements.length === 0 && !test.allowPlayerEntry) return null

            const latest = myMeasurements[0] ?? null
            const latestAnalysis = latest ? getMeasurementAnalysis(latest, test) : null
            const normKey = `${activeAthleteObj.id}-${test.id}`
            const activeNorm = individualNorms[normKey] ?? test.teamNorm

            if (test.type === 'single') {
              const ranking = getRankingRows(test, 'single')
              const myRankRow = ranking.find(r => r.athleteId === activeAthleteObj.id)
              return {
                kind: 'single',
                test,
                latestDate: latest ? latest.date : null,
                bestValue: myRankRow ? myRankRow.value : (latestAnalysis?.best ?? null),
                norm: activeNorm,
                place: myRankRow?.place ?? null,
                totalParticipants: ranking.length,
                gapToAhead: myRankRow?.gap ?? null,
                lastEnteredByPlayer: latest?.enteredByPlayer
              }
            }

            const leftRank = getRankingRows(test, 'left')
            const rightRank = getRankingRows(test, 'right')
            const asymRank = getRankingRows(test, 'asymmetry')
            const myLeft = leftRank.find(r => r.athleteId === activeAthleteObj.id)
            const myRight = rightRank.find(r => r.athleteId === activeAthleteObj.id)
            const myAsym = asymRank.find(r => r.athleteId === activeAthleteObj.id)
            return {
              kind: 'bilateral',
              test,
              latestDate: latest ? latest.date : null,
              leftBest: myLeft ? myLeft.value : (latestAnalysis?.left ?? null),
              rightBest: myRight ? myRight.value : (latestAnalysis?.right ?? null),
              asymmetryBest: myAsym ? myAsym.value : (latestAnalysis?.asymmetry ?? null),
              norm: activeNorm,
              leftPlace: myLeft?.place ?? null,
              rightPlace: myRight?.place ?? null,
              asymPlace: myAsym?.place ?? null,
              totalParticipants: Math.max(leftRank.length, rightRank.length, asymRank.length),
              lastEnteredByPlayer: latest?.enteredByPlayer
            }
          })
          .filter((item): item is PlayerTestSummary => item !== null)
      : []
    const visiblePlayerTestSummaries = playerTestSummaries.filter(
      item => playerTestCategoryFilter === 'all' ||
        getSportTestCategory(item.test) === playerTestCategoryFilter
    )

    const playerEligibleMatches = activeAthleteObj
      ? matches.filter(
          m =>
            !isRoundSummaryMatch(m) &&
            m.playerStats.some(ps => ps.athleteId === activeAthleteObj.id)
        )
      : []

    const activeSurveyMatch =
      playerEligibleMatches.find(m => m.id === Number(surveyMatchId)) ??
      playerEligibleMatches[0] ??
      null

    const activeMatchPlayerStat =
      activeAthleteObj && activeSurveyMatch
        ? activeSurveyMatch.playerStats.find(ps => ps.athleteId === activeAthleteObj.id) ?? null
        : null

    const selectedPlayerChallenge = challenges.find(c => c.id === Number(playerChallengeId))

    const playerTrainWeekRange = getWeekRangeForDate(playerTrainWeekStart)
    const weekTrainingsForPlayer = trainingNotes
      .filter(
        t =>
          t.date >= playerTrainWeekRange.weekStart &&
          t.date <= playerTrainWeekRange.weekEnd
      )
      .sort((a, b) => a.date.localeCompare(b.date))
    const winningTeamsForPlayer = weekTrainingsForPlayer
      .filter(
        session =>
          (session.status ?? 'completed') === 'completed' &&
          session.winningTeamEnabled
      )
      .map(session => ({
      session,
      winners: (session.attendance ?? [])
        .filter(record => record.present && record.winner)
        .map(record => athletes.find(athlete => athlete.id === record.athleteId))
        .filter((athlete): athlete is Athlete => Boolean(athlete))
      }))

    const currentHeaderForm = lastWeekFormStatus ?? overallFormStatus ?? prevRoundStatus

    return (
      <div
        className="app-shell"
        style={{ padding: 'clamp(16px, 4vw, 28px) clamp(10px, 4vw, 16px)' }}
      >
        <style>{`
          * { box-sizing: border-box; }
          body { margin: 0; background: #09090b; color: #ffffff; display: block !important; }
          #root { width: 100%; max-width: none; margin: 0; padding: 0; text-align: left; }
          h1, h2, h3, h4 { color: #ffffff !important; }
          button, input, select, textarea { font: inherit; }
          button { cursor: pointer; }
          .app-shell {
            min-height: 100vh; background: #09090b; color: #ffffff;
            font-family: Arial, sans-serif;
          }
          .survey-container {
            max-width: 820px; margin: 0 auto;
          }
          .panel {
            background: #141211; border: 1px solid #2c2420;
            border-radius: 18px; padding: 22px; margin-bottom: 18px;
          }
          .field {
            display: block; width: 100%; padding: 13px 14px;
            border-radius: 10px; background: #0c0a09;
            border: 1px solid #382c26; color: #ffffff; margin-top: 8px; outline: none;
          }
          .field:focus { border-color: #f97316; }
          .primary {
            width: 100%;
            background: linear-gradient(110deg, #c2410c, #ea580c);
            color: #ffffff; border: 0; border-radius: 10px;
            padding: 14px 18px; font-weight: bold; font-size: 15px;
          }
          .primary:hover { filter: brightness(1.1); }
          .secondary {
            background: #221d1b; color: #f4f4f5;
            border: 1px solid #3f3531; border-radius: 9px; padding: 9px 14px; font-size: 12px;
          }
          .kpi-grid-4 {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px;
          }
          .eng-compare-grid {
            display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px;
          }
          .kpi-card {
            background: #0c0a09; border: 1px solid #2e2521;
            border-radius: 12px; padding: 13px;
          }
          .kpi-label {
            font-size: 11px; color: #a1a1aa; font-weight: 700;
          }
          .kpi-val {
            font-size: 19px; font-weight: 900; margin-top: 5px; color: #f97316;
          }
          .tiles-grid-menu {
            display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px;
          }
          .tile-btn {
            background: #0c0a09; border: 1px solid #2e2521; border-radius: 12px;
            padding: 12px 10px; text-align: center; color: #e4e4e7; transition: .18s;
          }
          .tile-btn:hover { border-color: #f97316; }
          .tile-btn.active {
            background: linear-gradient(135deg, #2b1810, #181210);
            border-color: #f97316; color: #ffffff;
          }
          .player-section-label {
            color: #8b8b94;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 1px;
            line-height: 1.3;
            margin-bottom: 7px;
          }
          .player-kpi-grid {
            gap: 1px;
            margin-bottom: 0;
            overflow: hidden;
            border-radius: 12px;
            background: #25262a;
          }
          .player-kpi-grid .kpi-card,
          .player-kpi-grid .kpi-card:hover {
            background: #111216;
            border: 0;
            border-radius: 0;
            box-shadow: none;
            cursor: default;
          }
          .player-nav-section {
            border-top: 1px solid #292a31;
            margin-top: 17px;
            padding-top: 14px;
          }
          .player-nav-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          .player-nav-grid .tile-btn:last-child {
            grid-column: 2;
          }
          .slider-box {
            background: #0c0a09; border: 1px solid #2e2521;
            border-radius: 12px; padding: 15px; margin-top: 14px;
          }
          .test-category-filters {
            display: flex; flex-wrap: wrap; gap: 9px; margin-top: 14px;
          }
          .test-category-filter {
            display: flex; flex: 1 1 145px; flex-direction: column; align-items: flex-start;
            gap: 3px; padding: 11px 14px; border: 1px solid #3f3531;
            border-radius: 10px; background: #141211; color: #e4e4e7;
            text-align: left; cursor: pointer;
          }
          .test-category-filter:hover, .test-category-filter.selected {
            border-color: #f97316; background: #2b1810; color: #ffffff;
          }
          .test-category-filter span { color: #a1a1aa; font-size: 11px; }
          .test-category-badge {
            display: inline-flex; align-items: center; padding: 3px 8px;
            border: 1px solid #9a3412; border-radius: 999px;
            background: #2b1810; color: #fdba74; font-size: 10px;
            font-weight: 800; line-height: 1.3; white-space: nowrap;
          }
          .test-result-details {
            margin-top: 12px; padding: 10px 12px; border-radius: 9px;
            border: 1px solid #2e2521; background: #100e0d;
          }
          .test-result-details .test-result-summary {
            display: flex; justify-content: space-between; align-items: center;
            gap: 16px; padding: 3px 2px; color: #e4e4e7;
            font-size: 12px; cursor: pointer;
          }
          .test-result-summary-content { display: grid; gap: 3px; }
          .test-result-summary-heading {
            color: #a1a1aa; font-size: 10px; font-weight: 700;
            letter-spacing: .06em; text-transform: uppercase;
          }
          .test-result-summary-content > strong { color: #e4e4e7; font-size: 13px; }
          .test-result-summary-value {
            display: inline-flex; align-items: center; justify-content: center;
            min-width: 72px; padding: 8px 12px; border: 1px solid #9a3412;
            border-radius: 9px; background: #2b1810; color: #fdba74;
            font-size: 15px; line-height: 1.2; text-align: center;
          }
          .test-result-details[open] summary { margin-bottom: 8px; }
          .coach-feedback-box {
            margin-top: 12px; padding: 13px 15px; border-radius: 10px;
            background: #241610; border: 1px solid #ea580c;
            color: #ffffff; font-size: 13px; line-height: 1.6;
          }
          .winning-team-box {
            margin-top: 12px; padding: 12px 14px; border-radius: 10px;
            background: linear-gradient(120deg, #2e1d0a, #1c150e);
            border: 1px solid #f59e0b;
            color: #fef3c7; font-size: 13px;
          }
          .crown-pill {
            display: inline-block; padding: 3px 9px; border-radius: 999px;
            background: #422006; border: 1px solid #f59e0b;
            color: #fde68a; font-size: 11px; font-weight: 800;
          }
          .tactical-box {
            margin-top: 12px; padding: 13px 15px; border-radius: 10px;
            background: #141211; border: 1px solid #3f2b22;
            font-size: 13px;
          }
          .tactical-item {
            display: flex; align-items: center; justify-content: space-between;
            gap: 10px; padding: 8px 0; border-top: 1px solid #26201d;
          }
          .tactical-item:first-of-type { border-top: 0; padding-top: 2px; }
          .training-images-grid {
            display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
            gap: 10px; margin-top: 10px;
          }
          .training-thumb-wrap {
            position: relative; border-radius: 10px; overflow: hidden;
            border: 1px solid #382c26; background: #141211; aspect-ratio: 4 / 3;
          }
          .training-thumb {
            width: 100%; height: 100%; object-fit: cover; display: block; cursor: zoom-in;
          }
          .lightbox-overlay {
            position: fixed; inset: 0; background: rgba(5, 5, 6, 0.94);
            display: flex; align-items: center; justify-content: center;
            padding: 20px; z-index: 9999; cursor: zoom-out;
          }
          .lightbox-img {
            max-width: 95vw; max-height: 90vh; border-radius: 12px;
            border: 1px solid #f97316; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
          }
          .place-pill {
            display: inline-block; padding: 4px 11px; border-radius: 8px;
            background: #2b1810; border: 1px solid #9a3412;
            color: #fdba74; font-size: 12px; font-weight: 800;
          }
          .late-pill {
            display: inline-block; padding: 3px 9px; border-radius: 6px;
            background: #3d2e14; border: 1px solid #75561e;
            color: #fcd34d; font-size: 11px; font-weight: 800;
          }
          .status-planned-pill {
            display: inline-block; padding: 3px 8px; border-radius: 6px;
            background: #1e293b; border: 1px solid #334155;
            color: #93c5fd; font-size: 11px; font-weight: 700;
          }
          .status-completed-pill {
            display: inline-block; padding: 3px 8px; border-radius: 6px;
            background: #13362b; border: 1px solid #21634b;
            color: #86efac; font-size: 11px; font-weight: 700;
          }
          .range-input {
            width: 100%; margin-top: 10px; accent-color: #f97316; cursor: pointer;
          }
          .muted { color: #a1a1aa; }
          .pin-overlay {
            position: fixed; inset: 0; background: rgba(5, 5, 6, 0.9);
            display: flex; align-items: center; justify-content: center;
            padding: 16px; z-index: 9999;
          }
          .pin-card {
            width: 100%; max-width: 380px; background: #141211;
            border: 1px solid #3f2b22; border-radius: 16px; padding: 24px;
          }

          /* Kalendarz w Strefie Zawodnika */
          .cal-layout {
            display: grid; grid-template-columns: 1fr; gap: 16px;
          }
          .cal-weekdays {
            display: grid; grid-template-columns: repeat(7, minmax(0, 1fr));
            gap: 4px; margin-bottom: 4px;
          }
          .cal-weekday-cell {
            text-align: center; font-size: 10px; font-weight: 800;
            color: #a1a1aa; padding: 6px 0; letter-spacing: 0.6px;
          }
          .cal-grid {
            display: grid; grid-template-columns: repeat(7, minmax(0, 1fr));
            gap: 4px;
          }
          .cal-day-cell {
            min-width: 0; overflow: hidden;
            min-height: 74px; background: #0c0a09;
            border: 1px solid #26201d; border-radius: 9px;
            padding: 5px; text-align: left; color: #ffffff;
            display: flex; flex-direction: column; justify-content: flex-start;
            transition: .15s;
          }
          .cal-day-cell:hover { border-color: #f97316; }
          .cal-day-cell.outside { opacity: 0.42; }
          .cal-day-cell.selected {
            border-color: #f97316;
            background: #1b130f;
            box-shadow: 0 0 0 1px #f97316;
          }
          .cal-day-cell.today .cal-day-num {
            background: #ea580c; color: #ffffff;
            padding: 1px 6px; border-radius: 999px;
          }
          .cal-day-top {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 4px; width: 100%;
          }
          .cal-day-num { font-size: 11px; font-weight: 800; }
          .cal-today-dot { font-size: 8px; font-weight: 900; color: #fdba74; }
          .cal-events-stack {
            display: flex; flex-direction: column; gap: 3px;
            width: 100%; min-width: 0;
          }
          .cal-pill {
            display: block; width: 100%; max-width: 100%;
            overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
            font-size: 9.5px; font-weight: 700;
            padding: 2px 5px; border-radius: 4px;
          }
          .cal-pill-match {
            background: #431407; border: 1px solid #ea580c; color: #fed7aa;
          }
          .cal-pill-training {
            background: #13362b; border: 1px solid #22c55e; color: #86efac;
          }
          .cal-pill-briefing, .cal-pill-event {
            background: #172554; border: 1px solid #3b82f6; color: #bfdbfe;
          }
          .cal-more-label {
            font-size: 9px; color: #a1a1aa; padding-left: 2px;
          }

          @media(max-width: 580px) {
            .panel { padding: 16px; }
            .kpi-grid-4 { grid-template-columns: repeat(2, 1fr); }
            .eng-compare-grid { grid-template-columns: 1fr; }
            .tiles-grid-menu { grid-template-columns: repeat(2, 1fr); }
            .player-nav-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .player-nav-grid .tile-btn:last-child {
              grid-column: 1 / -1;
              justify-self: center;
              width: 50%;
              box-sizing: border-box;
            }
            .cal-day-cell { min-height: 58px; padding: 3px; }
            .cal-pill { font-size: 8px; padding: 1px 3px; }
            .tactical-item { flex-wrap: wrap; align-items: flex-start; }
            .tactical-item > span:first-child { flex: 1 1 150px; min-width: 0; overflow-wrap: anywhere; }
          }
        `}</style>

        {previewImage && (
          <div className="lightbox-overlay" onClick={() => setPreviewImage(null)}>
            <img src={previewImage} alt="Podgląd konspektu" className="lightbox-img" />
          </div>
        )}

        {pinModalOpen && (
          <div className="pin-overlay" onClick={() => setPinModalOpen(false)}>
            <div className="pin-card" onClick={e => e.stopPropagation()}>
              <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
                STREFA CHRONIONA
              </div>
              <h3 style={{ margin: '6px 0 8px' }}>🔒 Wpisz PIN Trenera</h3>
              <p className="muted" style={{ fontSize: 13, margin: '0 0 12px', lineHeight: 1.5 }}>
                Dostęp do panelu zarządzania, notatek trenera i punktacji kadry wymaga podania kodu PIN.
              </p>
              <input
                className="field"
                type="password"
                inputMode="numeric"
                autoFocus
                placeholder="Wpisz PIN..."
                value={pinAttemptInput}
                onChange={e => setPinAttemptInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') verifyCoachPinAndExitSurvey()
                }}
              />
              {pinError && (
                <div style={{ color: '#fca5a5', fontSize: 12, marginTop: 8, fontWeight: 700 }}>
                  {pinError}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  className="primary"
                  style={{ padding: '11px 14px', fontSize: 13 }}
                  onClick={verifyCoachPinAndExitSurvey}
                >
                  Odblokuj panel
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setPinModalOpen(false)}
                >
                  Anuluj
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="survey-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 2 }}>
                RUDZIK FOOTBALL • WIDOK ZAWODNIKA
              </div>
              <h1 style={{ fontSize: 22, margin: '6px 0 0' }}>Strefa Zawodnika</h1>
              <div style={{ fontSize: 11, color: cloudStatus === 'synced' ? '#86efac' : '#fdba74', marginTop: 4 }}>
                {cloudStatus === 'synced' && '☁️ Połączono z chmurą na żywo'}
                {cloudStatus === 'saving' && '⏳ Zapisywanie do chmury...'}
                {cloudStatus === 'loading' && '⏳ Wczytywanie danych...'}
                {cloudStatus === 'error' && `⚠️ Błąd chmury: ${cloudErrorMsg}`}
              </div>
            </div>
            <button className="secondary" onClick={requestCoachPanelAccess}>
              🔒 Panel Trenera
            </button>
          </div>

          {!activeAthleteObj ? (
            <div className="panel">
              <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1.2 }}>
                LOGOWANIE DO STREFY ZAWODNIKA
              </div>
              <h2 style={{ margin: '6px 0 8px', fontSize: 20 }}>Wybierz swój pseudonim i wpisz PIN</h2>
              <p className="muted" style={{ fontSize: 13, lineHeight: 1.6, marginTop: 0 }}>
                Po wpisaniu swojego indywidualnego PIN-u od razu zobaczysz <strong>kalendarz drużyny</strong>, swoje <strong>statystyki sezonu</strong>, aktualną <strong>formę</strong>, konspekty treningów oraz rolę i zadania na mecz.
              </p>

              <label style={{ display: 'block', marginTop: 14 }}>
                <span className="muted" style={{ fontSize: 13 }}>1. Wybierz zawodnika z listy</span>
                <select
                  className="field"
                  value={portalLoginAthleteId}
                  onChange={e => {
                    setPortalLoginAthleteId(e.target.value)
                    setPortalLoginError('')
                  }}
                >
                  <option value="">Wybierz z listy...</option>
                  {positions.map(positionOption => {
                    const athletesAtPosition = activeAthletes.filter(
                      athlete => athlete.position === positionOption
                    )

                    return athletesAtPosition.length > 0 ? (
                      <optgroup key={positionOption} label={positionOption}>
                        {athletesAtPosition.map(athlete => (
                          <option key={athlete.id} value={athlete.id}>
                            {athlete.name}
                          </option>
                        ))}
                      </optgroup>
                    ) : null
                  })}
                </select>
              </label>

              <label style={{ display: 'block', marginTop: 16 }}>
                <span className="muted" style={{ fontSize: 13 }}>2. Wpisz swój PIN</span>
                <input
                  className="field"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={portalLoginPinInput}
                  onChange={e => setPortalLoginPinInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handlePortalLogin()
                  }}
                  placeholder="Wpisz swój kod PIN..."
                />
              </label>

              {portalLoginError && (
                <div style={{ color: '#fca5a5', fontSize: 12, marginTop: 10, fontWeight: 700 }}>
                  {portalLoginError}
                </div>
              )}

              <div style={{ marginTop: 20 }}>
                <button className="primary" onClick={handlePortalLogin}>
                  🔓 Wejdź do swojego panelu
                </button>
              </div>
            </div>
          ) : (
            <>
              <PlayerReturnToPlay store={returnToPlay} athleteId={activeAthleteObj.id} />
              <div className="panel" style={{ padding: '18px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div>
                      <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                        TWOJA SYLWETKA • RUDZIK FOOTBALL
                      </div>
                      <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginTop: 3 }}>
                        <strong style={{ color: '#ffffff', fontSize: 20 }}>{activeAthleteObj.name}</strong>
                        <span className="muted" style={{ fontSize: 13 }}>{activeAthleteObj.position}</span>
                      </div>
                    </div>
                    <span style={{ padding: '5px 10px', borderRadius: 999, background: '#27211d', border: '1px solid #473125', color: '#fdba74', fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap' }}>
                      #{getAthleteShirtNumber(activeAthleteObj)}
                    </span>
                  </div>
                  <button className="secondary" onClick={logoutFromPlayerPortal}>
                    Wyloguj / Zmień gracza
                  </button>
                </div>

                <div
                  aria-label="Edycja nazwy i numeru zawodnika"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))',
                    gap: 10,
                    alignItems: 'end',
                    padding: 12,
                    marginTop: 14,
                    borderRadius: 10,
                    border: '1px solid #292a31',
                    background: '#111216'
                  }}
                >
                  <label>
                    <span className="small-label">Nazwa wyświetlana</span>
                    <input
                      className="field"
                      value={playerDisplayNameDraft}
                      maxLength={60}
                      onChange={event => setPlayerDisplayNameDraft(event.target.value)}
                      placeholder="Np. ksywka lub imię"
                    />
                  </label>
                  <label>
                    <span className="small-label">Numer na koszulce (0–99)</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      max="99"
                      step="1"
                      value={playerShirtNumberDraft}
                      onChange={event => setPlayerShirtNumberDraft(event.target.value)}
                      placeholder="Np. 10"
                    />
                  </label>
                  <button type="button" className="primary" onClick={savePlayerAvatarProfile}>
                    Zapisz profil
                  </button>
                </div>

                <section
                  aria-label={`Sylwetka zawodnika ${activeAthleteObj.name}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                    gap: 16,
                    alignItems: 'center',
                    padding: 14,
                    marginTop: 14,
                    borderRadius: 12,
                    border: '1px solid #2e2521',
                    background: 'linear-gradient(135deg, #17120f, #0c0a09)'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <PlayerSilhouette
                      name={activeAthleteObj.name}
                      shirtNumber={getAthleteShirtNumber(activeAthleteObj)}
                      headGoals={avatarGoalTotals.head}
                      leftLegGoals={avatarGoalTotals.leftLeg}
                      rightLegGoals={avatarGoalTotals.rightLeg}
                      selectedBodyPart={selectedAvatarBodyPart}
                      onSelectBodyPart={bodyPart => setSelectedAvatarBodyPart(bodyPart)}
                    />
                    <div className="muted" style={{ textAlign: 'center', fontSize: 11, lineHeight: 1.5, marginTop: 6 }}>
                      Wybierz strefę sylwetki, aby otworzyć przypisane testy.
                    </div>
                  </div>

                  <div
                    className={selectedAvatarBodyPart ? 'slider-box' : ''}
                    style={{
                      minHeight: 120,
                      padding: selectedAvatarBodyPart ? 14 : 18,
                      borderRadius: 10,
                      border: '1px solid #292a31',
                      background: selectedAvatarBodyPart ? '#111216' : 'rgba(24, 24, 27, .55)'
                    }}
                  >
                    {selectedAvatarBodyPart ? (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                          <strong style={{ color: '#fdba74', fontSize: 12 }}>
                            TESTY: {BODY_PART_LABELS[selectedAvatarBodyPart].toUpperCase()}
                          </strong>
                          <button
                            type="button"
                            className="secondary"
                            aria-label="Zamknij wyniki testów partii ciała"
                            onClick={() => setSelectedAvatarBodyPart(null)}
                            style={{ padding: '3px 8px' }}
                          >
                            ✕
                          </button>
                        </div>
                        {avatarBodyPartTestResults.length === 0 ? (
                          <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                            Brak zapisanych wyników testów przypisanych do tej partii.
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                            {avatarBodyPartTestResults.map(result => (
                              <div key={result.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12 }}>
                                <span>
                                  <strong>{result.test.name}</strong>
                                  <span className="muted"> · {result.category} · {result.date}</span>
                                </span>
                                <strong style={{ whiteSpace: 'nowrap', color: '#86efac' }}>
                                  {result.value} {result.test.unit}
                                </strong>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div style={{ textAlign: 'center', paddingTop: 23 }}>
                        <div style={{ color: '#d4d4d8', fontWeight: 700, fontSize: 13 }}>Wyniki testów</div>
                        <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                          Kliknij partię ciała, aby zobaczyć wyniki testów przypisane do tej strefy.
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                <section className="player-stats-section" aria-label="Twoje statystyki">
                  <div className="player-section-label">TWOJE STATYSTYKI</div>
                  <div className="kpi-grid-4 player-kpi-grid">
                  <div className="kpi-card">
                    <div className="kpi-label">⏱️ Minuty w sezonie</div>
                    <div className="kpi-val" style={{ color: '#ffffff' }}>{loggedInMinutesCount}&apos;</div>
                    <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                      {loggedInMatchesCount} {loggedInMatchesCount === 1 ? 'mecz' : 'meczów'}
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">⚽ Bramki / Asysty</div>
                    <div className="kpi-val">
                      {loggedInGoalsCount} / {loggedInAssistsCount}
                    </div>
                    {(isPlayerDefenderOrGk || loggedInCleanSheetsCount > 0) && (
                      <div style={{ fontSize: 11, color: '#fdba74', marginTop: 2, fontWeight: 700 }}>
                        🧤 Czyste konta: {loggedInCleanSheetsCount}
                      </div>
                    )}
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">📊 Frekwencja</div>
                    <div className="kpi-val" style={{ color: '#86efac' }}>
                      {attendancePercentage !== null ? `${attendancePercentage}%` : '—'}
                    </div>
                    {totalPlannedTrainings > 0 && (
                      <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                        {totalAttendedTrainings}/{totalPlannedTrainings} treningów
                      </div>
                    )}
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">⭐ Aktualna Forma</div>
                    <div
                      className="kpi-val"
                      style={{
                        fontSize: 16,
                        color: currentHeaderForm ? currentHeaderForm.color : '#a1a1aa'
                      }}
                    >
                      {currentHeaderForm
                        ? `${currentHeaderForm.emoji} ${currentHeaderForm.label}`
                        : '—'}
                    </div>
                  </div>
                  </div>
                </section>

                <section className="player-nav-section" aria-label="Wybierz sekcję">
                  <div className="player-section-label">WYBIERZ SEKCJĘ</div>
                  <div className="tiles-grid-menu player-nav-grid">
                  <button
                    type="button"
                    className={`tile-btn ${playerPortalTab === 'calendar' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerPortalTab('calendar')
                    }}
                  >
                    <div style={{ fontSize: 19 }}>📅</div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Kalendarz drużyny</div>
                  </button>

                  <button
                    type="button"
                    className={`tile-btn ${playerPortalTab === 'match' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerPortalTab('match')
                      const mId = surveyMatchId || (playerEligibleMatches[0] ? String(playerEligibleMatches[0].id) : '')
                      setSurveyMatchId(mId)
                      syncPlayerDraftForMatch(activeAthleteObj.id, mId)
                    }}
                  >
                    <div style={{ fontSize: 19 }}>⚽</div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Mecze i założenia</div>
                  </button>

                  <button
                    type="button"
                    className={`tile-btn ${playerPortalTab === 'goals' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerPortalTab('goals')
                    }}
                  >
                    <div style={{ fontSize: 19 }}>🎯</div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Moje cele sezonowe</div>
                  </button>

                  <button
                    type="button"
                    className={`tile-btn ${playerPortalTab === 'trainingWeek' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerPortalTab('trainingWeek')
                    }}
                  >
                    <div style={{ fontSize: 19 }}>🏃</div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Treningi</div>
                  </button>

                  <button
                    type="button"
                    className={`tile-btn ${playerPortalTab === 'tests' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerPortalTab('tests')
                    }}
                  >
                    <div style={{ fontSize: 19 }}>📋</div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Testy i normy</div>
                  </button>

                  <button
                    type="button"
                    className={`tile-btn ${playerPortalTab === 'challenge' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerPortalTab('challenge')
                    }}
                  >
                    <div style={{ fontSize: 19 }}>🔥</div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Wyzwania ({activeChallenges.length})</div>
                  </button>

                  <button
                    type="button"
                    className={`tile-btn ${playerPortalTab === 'rating' ? 'active' : ''}`}
                    onClick={() => {
                      setPlayerPortalTab('rating')
                    }}
                  >
                    <div style={{ fontSize: 19 }}>⭐</div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Forma i uwagi</div>
                  </button>
                  </div>
                </section>
              </div>

              {playerPortalTab === 'calendar' && renderSharedMonthCalendar(false)}

              {playerPortalTab === 'trainingWeek' && (
                <div className="panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                        OBECNOŚĆ • WYNIKI GIER • KONSPEKT
                      </div>
                      <h2 style={{ margin: '4px 0', fontSize: 19 }}>
                        🏃 Treningi ({playerTrainWeekRange.weekStart} – {playerTrainWeekRange.weekEnd})
                      </h2>
                      <div className="muted" style={{ fontSize: 12 }}>
                        Potwierdź obecność. Konspekt i podsumowanie rozwiniesz w wybranym treningu.
                      </div>
                    </div>
                    <label style={{ display: 'block', minWidth: 190, maxWidth: 240 }}>
                      <span className="muted" style={{ fontSize: 12 }}>Wybierz dzień tygodnia</span>
                      <input
                        className="field"
                        type="date"
                        value={playerTrainWeekStart}
                        onChange={e => {
                          setPlayerTrainWeekStart(e.target.value)
                        }}
                      />
                    </label>
                  </div>

                  <section
                    style={{
                      marginTop: 16,
                      padding: 16,
                      borderRadius: 14,
                      background: 'linear-gradient(135deg, #21180c, #17120d 58%, #141211)',
                      border: '1px solid #73521c',
                      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap'
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 10,
                            color: '#fbbf24',
                            fontWeight: 900,
                            letterSpacing: 1.4
                          }}
                        >
                          ZWYCIĘSKI TEAM
                        </div>
                        <div style={{ marginTop: 3, fontSize: 17, fontWeight: 900, color: '#fff7ed' }}>
                          🏆 Zwycięskie składy
                        </div>
                        <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                          Drużyny wyróżnione w wybranym tygodniu
                        </div>
                      </div>
                      <div
                        style={{
                          padding: '6px 9px',
                          borderRadius: 999,
                          background: 'rgba(251, 191, 36, 0.1)',
                          border: '1px solid rgba(251, 191, 36, 0.25)',
                          color: '#fde68a',
                          fontSize: 10,
                          fontWeight: 800
                        }}
                      >
                        {playerTrainWeekRange.weekStart} – {playerTrainWeekRange.weekEnd}
                      </div>
                    </div>

                    {winningTeamsForPlayer.length === 0 ? (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '12px 14px',
                          borderRadius: 10,
                          background: 'rgba(12, 10, 9, 0.55)',
                          color: '#a1a1aa',
                          fontSize: 12
                        }}
                      >
                        W tym tygodniu nie zapisano jeszcze zwycięskiej drużyny.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
                          gap: 10,
                          marginTop: 12
                        }}
                      >
                        {winningTeamsForPlayer.map(({ session, winners }) => {
                          const loggedInPlayerWon = winners.some(
                            winner => winner.id === activeAthleteObj.id
                          )

                          return (
                            <div
                              key={session.id}
                              style={{
                                padding: 12,
                                borderRadius: 12,
                                background: 'rgba(12, 10, 9, 0.72)',
                                border: '1px solid rgba(251, 191, 36, 0.22)'
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-start',
                                  gap: 8
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: 13, fontWeight: 900, color: '#fff7ed' }}>
                                    {session.winningTeamLabel || 'Zwycięska drużyna'}
                                  </div>
                                  <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>
                                    {session.title} · {session.date}
                                    {session.time ? `, ${session.time}` : ''}
                                  </div>
                                </div>
                                {loggedInPlayerWon && (
                                  <span
                                    style={{
                                      padding: '3px 7px',
                                      borderRadius: 999,
                                      background: 'rgba(251, 191, 36, 0.14)',
                                      color: '#fde68a',
                                      fontSize: 10,
                                      fontWeight: 800,
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    ⭐ Twój skład
                                  </span>
                                )}
                              </div>

                              {winners.length > 0 ? (
                                <div
                                  style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: 6,
                                    marginTop: 10
                                  }}
                                >
                                  {winners.map(winner => (
                                    <span
                                      key={winner.id}
                                      style={{
                                        padding: '5px 8px',
                                        borderRadius: 8,
                                        background:
                                          winner.id === activeAthleteObj.id
                                            ? 'rgba(251, 191, 36, 0.16)'
                                            : 'rgba(255, 255, 255, 0.05)',
                                        border: `1px solid ${
                                          winner.id === activeAthleteObj.id
                                            ? 'rgba(251, 191, 36, 0.4)'
                                            : 'rgba(255, 255, 255, 0.07)'
                                        }`,
                                        color:
                                          winner.id === activeAthleteObj.id
                                            ? '#fde68a'
                                            : '#e4e4e7',
                                        fontSize: 11,
                                        fontWeight: winner.id === activeAthleteObj.id ? 800 : 600
                                      }}
                                    >
                                      {winner.id === activeAthleteObj.id && '⭐ '}
                                      {winner.name}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <div className="muted" style={{ fontSize: 11, marginTop: 9 }}>
                                  Trener nie wskazał jeszcze zawodników zwycięskiej drużyny.
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </section>

                  <div className="slider-box" style={{ marginTop: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#ffffff', marginBottom: 8 }}>
                      📅 Jednostki treningowe w tym tygodniu ({weekTrainingsForPlayer.length}):
                    </div>

                    {weekTrainingsForPlayer.length === 0 ? (
                      <div className="muted" style={{ fontSize: 12 }}>
                        Trener nie zaplanował jeszcze żadnego treningu w tym zakresie dat.
                      </div>
                    ) : (
                      weekTrainingsForPlayer.map(session => {
                        const isCompleted = (session.status ?? 'completed') === 'completed'
                        const myRec = session.attendance?.find(a => a.athleteId === activeAthleteObj.id)
                        const isPresent = Boolean(myRec?.present)
                        const isLate = Boolean(myRec?.late)
                        const isWinner = Boolean(session.winningTeamEnabled && myRec?.winner)
                        const declaredNo = myRec?.playerDeclared === 'no' && !isPresent

                        const hasPlanContent = Boolean(
                          session.descriptivePlan ||
                            session.introPart ||
                            session.mainPart ||
                            session.closingPart ||
                            (session.images && session.images.length > 0)
                        )

                        const sessionDraft = playerSessionDrafts[session.id] ?? {
                          engagement: myRec?.playerSelfEngagement ?? 8,
                          note: myRec?.playerSelfNote ?? ''
                        }

                        return (
                          <div
                            key={session.id}
                            style={{
                              padding: '10px 0',
                              borderTop: '1px solid #26201d'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: 11, color: '#a1a1aa' }}>
                                    {session.date}{session.time ? ` • ${session.time}` : ''}
                                  </span>
                                  {isCompleted ? (
                                    <span className="status-completed-pill">✓ Zakończony</span>
                                  ) : (
                                    <span className="status-planned-pill">⏳ Zaplanowany</span>
                                  )}
                                  {isWinner && (
                                    <span className="crown-pill">👑 Wygrana drużyna!</span>
                                  )}
                                </div>
                                <div style={{ fontWeight: 700, fontSize: 16, color: '#ffffff', marginTop: 5 }}>
                                  {session.title}
                                </div>
                                <div style={{ marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                                  {isPresent ? (
                                    <span style={{ fontSize: 11, color: '#86efac', fontWeight: 700 }}>
                                      ✓ Zadeklarowany / Obecny
                                    </span>
                                  ) : declaredNo ? (
                                    <span style={{ fontSize: 11, color: '#fca5a5', fontWeight: 700 }}>
                                      ✕ Zgłoszona nieobecność
                                    </span>
                                  ) : (
                                    <span style={{ fontSize: 11, color: '#a1a1aa' }}>
                                      ⏳ Oczekuje na Twoje potwierdzenie obecności
                                    </span>
                                  )}
                                  {isLate && (
                                    <span className="late-pill">⏰ Odnotowano spóźnienie</span>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: 8 }}>
                                <button
                                  type="button"
                                  className={isPresent ? 'primary' : 'secondary'}
                                  style={{ padding: '7px 12px', fontSize: 12, width: 'auto' }}
                                  onClick={() => setPlayerTrainingSessionPresence(session.id, 'yes')}
                                >
                                  ✓ Będę / Byłem
                                </button>
                                <button
                                  type="button"
                                  className="secondary"
                                  style={{
                                    padding: '7px 12px',
                                    fontSize: 12,
                                    borderColor: declaredNo ? '#ef4444' : undefined,
                                    color: declaredNo ? '#fca5a5' : undefined
                                  }}
                                  onClick={() => setPlayerTrainingSessionPresence(session.id, 'no')}
                                >
                                  ✕ Nieobecny
                                </button>
                              </div>
                            </div>

                            {hasPlanContent && (
                              <details
                                style={{
                                  marginTop: 8,
                                  padding: '8px 10px',
                                  borderRadius: 10,
                                  background: '#141211',
                                  border: '1px solid #2e2521'
                                }}
                              >
                                <summary style={{ cursor: 'pointer', color: '#fdba74', fontSize: 12, fontWeight: 800 }}>
                                  📋 Pokaż plan i konspekt treningu
                                </summary>
                              <div style={{ marginTop: 8, padding: '2px 0' }}>
                                <div style={{ fontSize: 11, fontWeight: 800, color: '#fdba74', letterSpacing: 0.6, marginBottom: 6 }}>
                                  📋 PLAN I KONSPEKT TRENINGU OD TRENERA:
                                </div>

                                {session.descriptivePlan && (
                                  <div style={{ fontSize: 13, color: '#f4f4f5', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                                    {session.descriptivePlan}
                                  </div>
                                )}

                                {(session.introPart || session.mainPart || session.closingPart) && (
                                  <div style={{ marginTop: session.descriptivePlan ? 10 : 0, display: 'grid', gap: 8 }}>
                                    {session.introPart && (
                                      <div style={{ fontSize: 12, color: '#e4e4e7', whiteSpace: 'pre-wrap' }}>
                                        <strong style={{ color: '#f97316' }}>1. Część wstępna:</strong> {session.introPart}
                                      </div>
                                    )}
                                    {session.mainPart && (
                                      <div style={{ fontSize: 12, color: '#e4e4e7', whiteSpace: 'pre-wrap' }}>
                                        <strong style={{ color: '#f97316' }}>2. Część główna:</strong> {session.mainPart}
                                      </div>
                                    )}
                                    {session.closingPart && (
                                      <div style={{ fontSize: 12, color: '#e4e4e7', whiteSpace: 'pre-wrap' }}>
                                        <strong style={{ color: '#f97316' }}>3. Część końcowa:</strong> {session.closingPart}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {session.images && session.images.length > 0 && (
                                  <div style={{ marginTop: 10 }}>
                                    <div style={{ fontSize: 11, color: '#a1a1aa' }}>
                                      📷 Zdjęcie konspektu / tablicy (kliknij, aby powiększyć):
                                    </div>
                                    <div className="training-images-grid">
                                      {session.images.map((src, idx) => (
                                        <div className="training-thumb-wrap" key={idx}>
                                          <img
                                            src={src}
                                            alt={`Konspekt ${idx + 1}`}
                                            className="training-thumb"
                                            onClick={() => setPreviewImage(src)}
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                              </details>
                            )}

                            {isCompleted ? (
                              <details style={{ marginTop: 8, borderTop: '1px solid #26201d' }}>
                                <summary style={{ cursor: 'pointer', color: '#fdba74', fontSize: 12, fontWeight: 800 }}>
                                  📝 Twoje podsumowanie treningu • {sessionDraft.engagement}/10
                                </summary>
                              <div style={{
                                marginTop: 8,
                                padding: 14,
                                borderRadius: 10,
                                background: '#141211',
                                border: '1px solid #9a3412'
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                  <span style={{ fontSize: 12, fontWeight: 800, color: '#f97316' }}>
                                    📝 PODSUMOWANIE TRENINGU (Twoje zaangażowanie i odczucia):
                                  </span>
                                  <strong style={{ color: '#ffffff', fontSize: 16 }}>
                                    {sessionDraft.engagement} / 10
                                  </strong>
                                </div>

                                <input
                                  className="range-input"
                                  type="range"
                                  min="1"
                                  max="10"
                                  step="1"
                                  value={sessionDraft.engagement}
                                  onChange={e =>
                                    setPlayerSessionDrafts(prev => ({
                                      ...prev,
                                      [session.id]: {
                                        engagement: Number(e.target.value),
                                        note: sessionDraft.note
                                      }
                                    }))
                                  }
                                />

                                <input
                                  className="field"
                                  style={{ marginTop: 8, padding: '9px 11px', fontSize: 12 }}
                                  value={sessionDraft.note}
                                  onChange={e =>
                                    setPlayerSessionDrafts(prev => ({
                                      ...prev,
                                      [session.id]: {
                                        engagement: sessionDraft.engagement,
                                        note: e.target.value
                                      }
                                    }))
                                  }
                                  placeholder="Twój komentarz po treningu..."
                                />

                                <div style={{ marginTop: 10 }}>
                                  <button
                                    type="button"
                                    className="primary"
                                    style={{ padding: '8px 13px', fontSize: 12, width: 'auto' }}
                                    onClick={() => submitPlayerSessionFeedback(session.id)}
                                  >
                                    ✓ Zapisz podsumowanie treningu
                                  </button>
                                </div>
                              </div>
                              </details>
                            ) : (
                              <div style={{ marginTop: 8, fontSize: 11, color: '#71717a', fontStyle: 'italic' }}>
                                Podsumowanie treningu odblokuje się po zakończeniu zajęć przez trenera.
                              </div>
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              )}

              {playerPortalTab === 'tests' && (
                <div className="panel">
                  <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                    TWOJE WYNIKI TESTÓW SPORTOWYCH I NORMY
                  </div>
                  <h2 style={{ margin: '6px 0 8px', fontSize: 19 }}>📋 Twoje wyniki, normy i miejsce w drużynie</h2>
                  <div className="test-category-filters" role="group" aria-label="Filtr kategorii testów">
                    {(['all', 'speed', 'strength', 'asymmetry'] as TestCategoryFilter[]).map(category => {
                      const label = category === 'all' ? 'Wszystkie' : TEST_CATEGORY_LABELS[category]
                      const selected = playerTestCategoryFilter === category
                      return (
                        <button
                          key={category}
                          type="button"
                          className={selected ? 'primary' : 'secondary'}
                          aria-pressed={selected}
                          onClick={() => setPlayerTestCategoryFilter(category)}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>

                  {visiblePlayerTestSummaries.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                      {playerTestSummaries.length === 0
                        ? 'Trener nie zapisał jeszcze żadnych Twoich wyników ani testów do samodzielnego wpisania.'
                        : 'Brak testów w wybranej kategorii.'}
                    </div>
                  ) : (
                    visiblePlayerTestSummaries.map(item => {
                      const isEntryOpen = playerOpenTestEntryId === item.test.id

                      return (
                        <div className="slider-box" key={item.test.id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                            <div>
                              <div style={{ fontSize: 11, color: '#a1a1aa' }}>
                                <span className="test-category-badge">{TEST_CATEGORY_LABELS[getSportTestCategory(item.test)]}</span>
                                {item.latestDate ? ` • Ostatni pomiar: ${item.latestDate}` : ' • Brak jeszcze Twojego pomiaru'}
                              </div>
                              <strong style={{ fontSize: 16, display: 'block', marginTop: 4 }}>{item.test.name}</strong>
                              {item.norm !== undefined && (
                                <div style={{ fontSize: 12, color: '#fdba74', marginTop: 4, fontWeight: 700 }}>
                                  🎯 Wymagana norma: {formatNumber(item.norm)} {item.test.unit}
                                </div>
                              )}
                            </div>

                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                              {item.kind === 'single' && item.place !== null && (
                                <span className="place-pill">
                                  🏆 {item.place}. miejsce na {item.totalParticipants}
                                </span>
                              )}

                              {item.test.allowPlayerEntry && (
                                <button
                                  type="button"
                                  className="secondary"
                                  style={{ padding: '6px 11px', fontSize: 12, borderColor: '#f97316', color: '#fdba74' }}
                                  onClick={() => {
                                    if (isEntryOpen) {
                                      setPlayerOpenTestEntryId(null)
                                    } else {
                                      setPlayerOpenTestEntryId(item.test.id)
                                      setPlayerTestDateInput(new Date().toLocaleDateString('en-CA'))
                                      setPlayerTestAttemptsInput('')
                                      setPlayerTestLeftInput('')
                                      setPlayerTestRightInput('')
                                    }
                                  }}
                                >
                                  {isEntryOpen ? 'Anuluj' : '+ Wpisz swój wynik'}
                                </button>
                              )}
                            </div>
                          </div>

                          {isEntryOpen && (
                            <div style={{
                              marginTop: 14,
                              padding: 14,
                              borderRadius: 10,
                              background: '#141211',
                              border: '1px solid #9a3412'
                            }}>
                              <label style={{ display: 'block' }}>
                                <span className="muted" style={{ fontSize: 12 }}>Data wykonania testu</span>
                                <input
                                  className="field"
                                  type="date"
                                  value={playerTestDateInput}
                                  onChange={e => setPlayerTestDateInput(e.target.value)}
                                />
                              </label>

                              {item.test.type === 'single' ? (
                                <label style={{ display: 'block', marginTop: 10 }}>
                                  <span className="muted" style={{ fontSize: 12 }}>
                                    Twoje próby w ({item.test.unit})
                                  </span>
                                  <input
                                    className="field"
                                    value={playerTestAttemptsInput}
                                    onChange={e => setPlayerTestAttemptsInput(e.target.value)}
                                    placeholder="Np. 4.35, 4.28"
                                  />
                                </label>
                              ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))', gap: 10, marginTop: 10 }}>
                                  <label style={{ display: 'block' }}>
                                    <span className="muted" style={{ fontSize: 12 }}>Lewa noga ({item.test.unit})</span>
                                    <input
                                      className="field"
                                      value={playerTestLeftInput}
                                      onChange={e => setPlayerTestLeftInput(e.target.value)}
                                      placeholder="Np. 45, 47"
                                    />
                                  </label>
                                  <label style={{ display: 'block' }}>
                                    <span className="muted" style={{ fontSize: 12 }}>Prawa noga ({item.test.unit})</span>
                                    <input
                                      className="field"
                                      value={playerTestRightInput}
                                      onChange={e => setPlayerTestRightInput(e.target.value)}
                                      placeholder="Np. 48, 50"
                                    />
                                  </label>
                                </div>
                              )}

                              <div style={{ marginTop: 12 }}>
                                <button
                                  type="button"
                                  className="primary"
                                  style={{ padding: '10px 14px', fontSize: 13 }}
                                  onClick={() => submitPlayerSelfTestMeasurement(item.test)}
                                >
                                  ✓ Zapisz mój wynik testu
                                </button>
                              </div>
                            </div>
                          )}

                          <details className="test-result-details">
                            <summary className="test-result-summary">
                              <span className="test-result-summary-content">
                                <span className="test-result-summary-heading">Szczegóły wyniku</span>
                                <strong>{item.kind === 'single' ? 'Najlepszy wynik' : 'Asymetria'}</strong>
                              </span>
                              <strong className="test-result-summary-value">
                                {item.kind === 'single'
                                  ? item.bestValue !== null
                                    ? `${formatNumber(item.bestValue)} ${item.test.unit}`
                                    : 'Brak wpisu'
                                  : item.asymmetryBest !== null
                                    ? `${formatNumber(item.asymmetryBest)}%`
                                    : 'Brak wpisu'}
                              </strong>
                            </summary>
                            {item.kind === 'single' ? (
                              <div style={{ marginTop: 12 }}>
                                <div style={{ fontSize: 13, color: '#e4e4e7' }}>
                                  Twój najlepszy wynik:{' '}
                                  <strong style={{ fontSize: 18, color: '#f97316' }}>
                                    {item.bestValue !== null ? `${formatNumber(item.bestValue)} ${item.test.unit}` : '— (brak wpisu)'}
                                  </strong>
                                </div>
                                {item.norm !== undefined && item.bestValue !== null &&
                                  renderNormStatus(item.bestValue, item.norm, item.test)}
                              </div>
                            ) : (
                              <>
                                <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: 10 }}>
                                  <div style={{ background: '#141211', padding: 10, borderRadius: 8, border: '1px solid #2e2521' }}>
                                    <div style={{ fontSize: 11, color: '#a1a1aa' }}>Lewa strona</div>
                                    <div style={{ fontSize: 16, fontWeight: 800, color: '#f97316', marginTop: 2 }}>
                                      {item.leftBest !== null ? `${formatNumber(item.leftBest)} ${item.test.unit}` : '—'}
                                    </div>
                                  </div>
                                  <div style={{ background: '#141211', padding: 10, borderRadius: 8, border: '1px solid #2e2521' }}>
                                    <div style={{ fontSize: 11, color: '#a1a1aa' }}>Prawa strona</div>
                                    <div style={{ fontSize: 16, fontWeight: 800, color: '#f97316', marginTop: 2 }}>
                                      {item.rightBest !== null ? `${formatNumber(item.rightBest)} ${item.test.unit}` : '—'}
                                    </div>
                                  </div>
                                  <div style={{ background: '#141211', padding: 10, borderRadius: 8, border: '1px solid #2e2521' }}>
                                    <div style={{ fontSize: 11, color: '#a1a1aa' }}>Asymetria</div>
                                    <div style={{ fontSize: 16, fontWeight: 800, color: item.asymmetryBest !== null ? getAsymmetryColor(item.asymmetryBest) : '#a1a1aa', marginTop: 2 }}>
                                      {item.asymmetryBest !== null ? `${formatNumber(item.asymmetryBest)}%` : '—'}
                                    </div>
                                  </div>
                                </div>
                                {item.norm !== undefined && item.leftBest !== null && item.rightBest !== null && (() => {
                                  const weakestSide =
                                    item.test.direction === 'higher'
                                      ? Math.min(item.leftBest, item.rightBest)
                                      : Math.max(item.leftBest, item.rightBest)
                                  return renderNormStatus(weakestSide, item.norm, item.test)
                                })()}
                              </>
                            )}
                          </details>
                        </div>
                      )
                    })
                  )}
                </div>
              )}

              {playerPortalTab === 'match' && (
                <div className="panel">
                  {playerEligibleMatches.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                      Nie masz jeszcze przypisanego żadnego meczu.
                    </div>
                  ) : (
                    <>
                      <label style={{ display: 'block' }}>
                        <span className="muted" style={{ fontSize: 13 }}>Wybierz mecz (tylko Twoje powołania / występy)</span>
                        <select
                          className="field"
                          value={activeSurveyMatch?.id ?? ''}
                          onChange={e => {
                            const nextId = e.target.value
                            setSurveyMatchId(nextId)
                            syncPlayerDraftForMatch(activeAthleteObj.id, nextId)
                          }}
                        >
                          {playerEligibleMatches.map(m => {
                            const isPlanned = (m.status ?? 'completed') === 'planned'
                            return (
                              <option key={m.id} value={m.id}>
                                {m.date} {m.time ? `(${m.time})` : ''} — {m.matchType === 'friendly' ? 'Sparing' : m.matchType === 'league' ? 'Liga' : 'Mecz'} vs {m.opponent}
                                {m.meetingTime ? ` • zbiórka ${m.meetingTime}` : ''}
                                {m.location ? ` • ${m.location}` : ''}
                                {isPlanned ? ' (⏳ Zaplanowany)' : ` (${m.result})`}
                              </option>
                            )
                          })}
                        </select>
                      </label>

                      {activeSurveyMatch && activeMatchPlayerStat && (() => {
                        const isPlannedMatch = (activeSurveyMatch.status ?? 'completed') === 'planned'
                        const matchPlayers = getSortedMatchPlayers(activeSurveyMatch, athletes)
                        const { slots: matchSlots, startersBySlot, bench } = getMatchLineup(activeSurveyMatch, athletes)
                        const activePlayerSlot = matchSlots.find(
                          slot => startersBySlot[slot.id]?.athlete.id === activeAthleteObj?.id
                        )
                        const mvpVoteCounts = getMatchMvpVoteCounts(activeSurveyMatch)
                        const mvpLeaders = getMatchMvpLeaders(matchPlayers, mvpVoteCounts)
                        const myMvpVoteRecord = activeSurveyMatch.mvpVotes?.find(
                          vote => vote.voterAthleteId === loggedInAthleteId
                        )
                        const myMvpVote = myMvpVoteRecord?.candidateAthleteId
                        const myMvpCanChange = !myMvpVoteRecord || (myMvpVoteRecord.changeCount ?? 0) < 1
                        const myMvpCandidate = matchPlayers.find(
                          player => player.athlete.id === myMvpVote
                        )?.athlete.name
                        const visibleTactical =
                          activeMatchPlayerStat.showTacticalToPlayer &&
                          Array.isArray(activeMatchPlayerStat.tacticalInstructions) &&
                          activeMatchPlayerStat.tacticalInstructions.length > 0
                            ? activeMatchPlayerStat.tacticalInstructions
                            : []

                        return (
                          <>
                              <div className="player-match-overview">
                              <div className="slider-box player-match-personal" style={{ marginTop: 14 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                                {isPlannedMatch ? (
                                  <span className="status-planned-pill">⏳ MECZ ZAPLANOWANY (PRZED ROZEGRANIEM)</span>
                                ) : (
                                  <span className="status-completed-pill">✓ MECZ ROZEGRANY ({activeSurveyMatch.result})</span>
                                )}
                                {activePlayerSlot ? (
                                  <span className="place-pill">
                                    ⚽ Wyjściowa 11{activeMatchPlayerStat.pitchRoleLabel || activePlayerSlot.label ? ` • Pozycja: ${activeMatchPlayerStat.pitchRoleLabel ?? activePlayerSlot.label}` : ''}
                                  </span>
                                ) : (
                                  <span className="status-planned-pill">
                                    🪑 Ławka rezerwowych
                                  </span>
                                )}
                              </div>

                              {!isPlannedMatch && (
                                <div style={{ fontSize: 12, color: '#fdba74', fontWeight: 700 }}>
                                  Twoje statystyki w tym meczu:{' '}
                                  {typeof activeMatchPlayerStat.minutes === 'number' && (
                                    <>
                                      ⏱️ Minuty: <strong style={{ color: '#ffffff' }}>{activeMatchPlayerStat.minutes}&apos;</strong> •{' '}
                                    </>
                                  )}
                                  ⚽ Bramki: <strong style={{ color: '#ffffff' }}>{activeMatchPlayerStat.goals}</strong> • 👟 Asysty: <strong style={{ color: '#ffffff' }}>{activeMatchPlayerStat.assists}</strong>
                                  {activeMatchPlayerStat.cleanSheet && (
                                    <span style={{ color: '#fdba74', marginLeft: 8 }}>
                                      • 🧤 <strong>Czyste konto!</strong>
                                    </span>
                                  )}
                                </div>
                              )}

                              {visibleTactical.length > 0 && (
                                <div className="tactical-box">
                                  <div style={{ fontSize: 11, fontWeight: 800, color: '#f97316', letterSpacing: 0.6, marginBottom: 6 }}>
                                    🎯 TWOJE POLECENIA TAKTYCZNE OD TRENERA:
                                  </div>
                                  {visibleTactical.map(ins => (
                                    <div className="tactical-item" key={ins.id}>
                                      <span style={{ color: '#f4f4f5', lineHeight: 1.5 }}>{ins.text}</span>
                                      <span style={{ whiteSpace: 'nowrap', fontWeight: 800, fontSize: 12 }}>
                                        {ins.status === 'done' && (
                                          <span style={{ color: '#86efac' }}>➕ Zrealizowane</span>
                                        )}
                                        {ins.status === 'failed' && (
                                          <span style={{ color: '#fca5a5' }}>➖ Do poprawy</span>
                                        )}
                                        {ins.status === 'pending' && (
                                          <span style={{ color: '#a1a1aa' }}>⏳ Zadanie na mecz</span>
                                        )}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {activeMatchPlayerStat.coachMatchPlayerNote && (
                                <div className="coach-feedback-box" style={{ marginTop: 10 }}>
                                  <div style={{ fontSize: 11, fontWeight: 800, color: '#f97316', marginBottom: 4 }}>
                                    💬 KOMENTARZ TRENERA DO TEGO MECZU:
                                  </div>
                                  <div style={{ whiteSpace: 'pre-wrap' }}>{activeMatchPlayerStat.coachMatchPlayerNote}</div>
                                </div>
                              )}
                            </div>

                            <div className="player-match-lineup">
                              <strong style={{ fontSize: 14 }}>🟢 Skład meczowy{activeSurveyMatch.formation ? ` · ${activeSurveyMatch.formation}` : ''}</strong>
                              {!isPlannedMatch && (
                                <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                                  👑 Oddaj głos na MVP; po pierwszym głosie możesz zmienić wybór maksymalnie raz.
                                </div>
                              )}
                              <div className="pitch-board" style={{ marginTop: 10 }}>
                                <div className="pitch-box-top" />
                                <div className="pitch-half-line" />
                                <div className="pitch-center-circle" />
                                <div className="pitch-box-bottom" />
                                {matchSlots.map(slot => {
                                  const player = startersBySlot[slot.id]
                                  if (!player) {
                                    return (
                                      <div
                                        key={slot.id}
                                        className="pitch-node"
                                        style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                      >
                                        <div className="pitch-player-card empty">
                                          <span className="pitch-player-name">+ {slot.label}</span>
                                        </div>
                                      </div>
                                    )
                                  }
                                  const voteCount = mvpVoteCounts[player.athlete.id] ?? 0
                                  const isMyVote = myMvpVote === player.athlete.id

                                  return (
                                    <button
                                      type="button"
                                      key={slot.id}
                                      className="pitch-node player-mvp-vote"
                                      disabled={isPlannedMatch || !myMvpCanChange}
                                      aria-pressed={isMyVote}
                                      aria-label={myMvpCanChange
                                        ? `Zagłosuj na MVP: ${player.athlete.name}, ${voteCount} głosów`
                                        : `Głos oddany, limit zmiany wykorzystany. ${player.athlete.name}, ${voteCount} głosów`}
                                      title={!myMvpCanChange ? 'Wykorzystano limit jednej zmiany głosu.' : undefined}
                                      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                      onClick={() => castMatchMvpVote(activeSurveyMatch.id, player.athlete.id)}
                                    >
                                      <div className={`pitch-player-card ${isMyVote ? 'selected-mvp' : ''}`}>
                                        <span className="pitch-player-number">#{getAthleteShirtNumber(player.athlete)}</span>
                                        <span className="pitch-player-name">{getShortPlayerName(player.athlete.name)}</span>
                                        <span className="pitch-player-role">{slot.label} · {player.athlete.position}</span>
                                        {!isPlannedMatch && <MatchStatsLine athlete={player.athlete} stat={player.stat} />}
                                        {!isPlannedMatch && (
                                          <MatchMvpBadge
                                            voteCount={voteCount}
                                            isLeader={voteCount > 0 && voteCount === mvpLeaders.maxVotes}
                                            isSelected={isMyVote}
                                          />
                                        )}
                                      </div>
                                    </button>
                                  )
                                })}
                              </div>

                              <div className="player-match-bench">
                                <strong style={{ fontSize: 13 }}>🪑 Ławka rezerwowych ({bench.length})</strong>
                                {bench.length === 0 ? (
                                  <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                                    Brak rezerwowych przypisanych do tego meczu.
                                  </div>
                                ) : (
                                  <div className="player-match-bench-grid">
                                    {bench.map(({ athlete, stat }) => {
                                      const voteCount = mvpVoteCounts[athlete.id] ?? 0
                                      const isMyVote = myMvpVote === athlete.id
                                      return (
                                        <button
                                          type="button"
                                          className={`player-match-bench-card ${isMyVote ? 'selected-mvp' : ''}`}
                                          key={athlete.id}
                                          disabled={isPlannedMatch || !myMvpCanChange}
                                          aria-pressed={isMyVote}
                                          aria-label={myMvpCanChange
                                            ? `Zagłosuj na MVP: ${athlete.name}, ${voteCount} głosów`
                                            : `Głos oddany, limit zmiany wykorzystany. ${athlete.name}, ${voteCount} głosów`}
                                          title={!myMvpCanChange ? 'Wykorzystano limit jednej zmiany głosu.' : undefined}
                                          onClick={() => castMatchMvpVote(activeSurveyMatch.id, athlete.id)}
                                        >
                                          <div style={{ fontSize: 12, fontWeight: 800, color: '#ffffff' }}>
                                            #{getAthleteShirtNumber(athlete)} · {getShortPlayerName(athlete.name)}
                                          </div>
                                          <div style={{ fontSize: 10, color: '#a1a1aa', marginTop: 2 }}>{athlete.position}</div>
                                          {!isPlannedMatch && <MatchStatsLine athlete={athlete} stat={stat} />}
                                          {!isPlannedMatch && (
                                            <MatchMvpBadge
                                              voteCount={voteCount}
                                              isLeader={voteCount > 0 && voteCount === mvpLeaders.maxVotes}
                                              isSelected={isMyVote}
                                            />
                                          )}
                                        </button>
                                      )
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>

                            {!isPlannedMatch && (
                              <div className="coach-feedback-box player-match-mvp" style={{ marginTop: 14 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                                  <div>
                                    <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 0.8 }}>
                                      🏆 GŁOSOWANIE NA MVP MECZU
                                    </div>
                                    <strong style={{ display: 'block', marginTop: 4 }}>Wybierz najlepszego zawodnika</strong>
                                    <div className="muted" style={{ fontSize: 12, marginTop: 3 }}>
                                      {myMvpCandidate
                                        ? myMvpCanChange
                                          ? `Twój głos: ${myMvpCandidate}. Możesz zmienić wybór jeszcze raz.`
                                          : `Twój głos: ${myMvpCandidate}. Wykorzystałeś jedyną zmianę.`
                                        : 'Oddaj jeden głos; po głosowaniu możesz zmienić wybór maksymalnie raz.'}
                                    </div>
                                  </div>
                                  {mvpLeaders.leaders.length > 0 && (
                                    <div style={{ color: '#86efac', fontSize: 12, fontWeight: 800 }}>
                                      {mvpLeaders.leaders.length > 1 ? 'REMIS LIDERÓW' : 'LIDER MVP'} · {mvpLeaders.maxVotes}{' '}
                                      {mvpLeaders.maxVotes === 1 ? 'głos' : 'głosy'}
                                      <div style={{ color: '#d4d4d8', fontWeight: 600, marginTop: 3 }}>
                                        {mvpLeaders.leaders.map(player => player.athlete.name).join(' • ')}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="muted" style={{ fontSize: 11, marginTop: 12 }}>
                                  👑 Liczba przy koronie to głosy na zawodnika; zielone oznaczenie pokazuje Twój wybór.
                                </div>
                              </div>
                            )}
                            </div>

                            {isPlannedMatch ? (
                              <div className="slider-box" style={{ marginTop: 14, borderStyle: 'dashed' }}>
                                <div style={{ fontSize: 12, color: '#a1a1aa', lineHeight: 1.6 }}>
                                  ⏳ Ankieta samooceny pomeczowej odblokuje się automatycznie po rozegraniu meczu i wpisaniu wyniku przez trenera.
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="slider-box">
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ fontSize: 14 }}>⚽ Twoja ocena GRY w meczu (1–10)</strong>
                                    <span style={{ fontSize: 20, fontWeight: 800, color: '#f97316' }}>
                                      {surveyGameRating} / 10
                                    </span>
                                  </div>
                                  <input
                                    className="range-input"
                                    type="range"
                                    min="1"
                                    max="10"
                                    step="1"
                                    value={surveyGameRating}
                                    onChange={e => setSurveyGameRating(Number(e.target.value))}
                                  />
                                </div>

                                <div className="slider-box">
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ fontSize: 14 }}>🔥 Twoje ZAANGAŻOWANIE w meczu (1–10)</strong>
                                    <span style={{ fontSize: 20, fontWeight: 800, color: '#ffffff' }}>
                                      {surveyEngagement} / 10
                                    </span>
                                  </div>
                                  <input
                                    className="range-input"
                                    type="range"
                                    min="1"
                                    max="10"
                                    step="1"
                                    value={surveyEngagement}
                                    onChange={e => setSurveyEngagement(Number(e.target.value))}
                                  />
                                </div>

                                <div className="slider-box">
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ fontSize: 14 }}>🔋 Odczuwane zmęczenie po meczu</strong>
                                    <span style={{ fontSize: 20, fontWeight: 800, color: '#fcd34d' }}>
                                      {surveyFatigue} / 10
                                    </span>
                                  </div>
                                  <input
                                    className="range-input"
                                    type="range"
                                    min="1"
                                    max="10"
                                    step="1"
                                    value={surveyFatigue}
                                    onChange={e => setSurveyFatigue(Number(e.target.value))}
                                  />
                                </div>

                                <label style={{ display: 'block', marginTop: 16 }}>
                                  <span className="muted" style={{ fontSize: 13 }}>
                                    Twoja krótka notatka po meczu (opcjonalnie)
                                  </span>
                                  <textarea
                                    className="field"
                                    rows={3}
                                    value={surveyPlayerNote}
                                    onChange={e => setSurveyPlayerNote(e.target.value)}
                                    placeholder="Np. Słabszy mecz piłkarsko, ale zostawiłem 100% w pressingu..."
                                  />
                                </label>

                                <div style={{ marginTop: 20 }}>
                                  <button className="primary" onClick={submitPlayerSurvey}>
                                    ✓ Wyślij moją samoocenę pomeczową
                                  </button>
                                </div>
                              </>
                            )}
                          </>
                        )
                      })()}
                    </>
                  )}
                </div>
              )}

              {playerPortalTab === 'goals' && (
                <section className="panel">
                  <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1 }}>
                    TWOJE CELE • TEN SEZON
                  </div>
                  <h2 style={{ margin: '6px 0 8px', fontSize: 19 }}>🎯 Ustal cele sezonowe</h2>
                  <p className="muted" style={{ fontSize: 13, lineHeight: 1.6, marginTop: 0 }}>
                    Wpisz, co chcesz osiągnąć. Postęp będzie aktualizował się na podstawie statystyk z rozegranych meczów i będzie widoczny dla trenera.
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 12 }}>
                    {SEASON_GOAL_METRICS.map(metric => {
                      const current = loggedInSeasonStats?.[metric.key] ?? 0
                      const rawTarget = seasonGoalDraft[metric.key].trim()
                      const numericTarget = Number(rawTarget)
                      const hasValidTarget =
                        rawTarget !== '' &&
                        Number.isSafeInteger(numericTarget) &&
                        numericTarget > 0
                      const remaining = hasValidTarget
                        ? Math.max(0, numericTarget - current)
                        : null
                      const percentage = hasValidTarget
                        ? Math.min(100, Math.round((current / numericTarget) * 100))
                        : 0

                      return (
                        <div key={metric.key} className="slider-box">
                          <label style={{ display: 'block' }}>
                            <span style={{ fontSize: 13, fontWeight: 800 }}>
                              {metric.icon} Cel: {metric.label.toLowerCase()}
                            </span>
                            <input
                              className="field"
                              type="number"
                              min="1"
                              step="1"
                              value={seasonGoalDraft[metric.key]}
                              onChange={event =>
                                setSeasonGoalDraft(currentDraft => ({
                                  ...currentDraft,
                                  [metric.key]: event.target.value
                                }))
                              }
                              placeholder="Np. 10"
                            />
                          </label>
                          <div className="small-label">Aktualnie: {current} {metric.noun}</div>
                          {remaining !== null && (
                            <>
                              <div
                                role="progressbar"
                                aria-label={`Postęp celu: ${metric.label}`}
                                aria-valuemin={0}
                                aria-valuemax={numericTarget}
                                aria-valuenow={Math.min(current, numericTarget)}
                                style={{ height: 7, background: '#2c2420', borderRadius: 999, marginTop: 9, overflow: 'hidden' }}
                              >
                                <div style={{
                                  width: `${percentage}%`,
                                  height: '100%',
                                  background: remaining === 0 ? '#22c55e' : '#f97316',
                                  borderRadius: 999
                                }} />
                              </div>
                              <div className="small-label" style={{ marginTop: 6, color: remaining === 0 ? '#86efac' : '#fdba74' }}>
                                {remaining === 0
                                  ? 'Cel osiągnięty!'
                                  : `Brakuje Ci ${remaining} ${metric.noun} do celu.`}
                              </div>
                            </>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <div className="muted" style={{ fontSize: 11, marginTop: 12 }}>
                    Możesz ustawić jeden lub kilka celów. Pozostaw wszystkie pola puste, aby usunąć swoje cele.
                  </div>
                  <button
                    type="button"
                    className="primary"
                    style={{ marginTop: 14 }}
                    onClick={savePlayerSeasonGoals}
                  >
                    ✓ Zapisz cele sezonowe
                  </button>
                </section>
              )}

              {playerPortalTab === 'challenge' && (
                <div className="panel">
                  {challenges.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                      Trener nie opublikował jeszcze żadnego wyzwania.
                    </div>
                  ) : (
                    <>
                      <label style={{ display: 'block' }}>
                        <span className="muted" style={{ fontSize: 13 }}>Wybierz wyzwanie</span>
                        <select
                          className="field"
                          value={playerChallengeId}
                          onChange={e => {
                            const val = e.target.value
                            setPlayerChallengeId(val)
                            setPlayerChallengePhoto(undefined)
                            const ch = challenges.find(item => item.id === Number(val))
                            const prev = ch?.entries.find(en => en.athleteId === activeAthleteObj.id)
                            setPlayerChallengeValue(prev?.value !== undefined ? String(prev.value) : '')
                            setPlayerChallengePhoto(prev?.proofImage)
                            setPlayerChallengeNote(prev?.note ?? '')
                          }}
                        >
                          <option value="">Wybierz wyzwanie...</option>
                          {challenges.map(ch => (
                            <option key={ch.id} value={ch.id}>
                              {ch.title} ({ch.startDate} – {ch.endDate})
                            </option>
                          ))}
                        </select>
                      </label>

                      {selectedPlayerChallenge && (
                        <>
                          <div className="slider-box" style={{ marginTop: 16 }}>
                            <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                              ZADANIE OD TRENERA • {selectedPlayerChallenge.startDate} – {selectedPlayerChallenge.endDate}
                            </div>
                            <h3 style={{ margin: '6px 0' }}>{selectedPlayerChallenge.title}</h3>
                            {selectedPlayerChallenge.description && (
                              <div className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
                                {selectedPlayerChallenge.description}
                              </div>
                            )}
                          </div>

                          {selectedPlayerChallenge.mode === 'metric' ? (
                            <label style={{ display: 'block', marginTop: 16 }}>
                              <span className="muted" style={{ fontSize: 13 }}>
                                Twój wynik ({selectedPlayerChallenge.unit})
                              </span>
                              <input
                                className="field"
                                type="number"
                                step="any"
                                min="0"
                                value={playerChallengeValue}
                                onChange={e => setPlayerChallengeValue(e.target.value)}
                                placeholder={`Wpisz wynik w: ${selectedPlayerChallenge.unit}`}
                              />
                            </label>
                          ) : (
                            <div className="slider-box" style={{ marginTop: 16 }}>
                              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={playerChallengeCompleted}
                                  onChange={e => setPlayerChallengeCompleted(e.target.checked)}
                                  style={{ width: 20, height: 20, accentColor: '#ea580c' }}
                                />
                                <strong style={{ fontSize: 14 }}>Potwierdzam wykonanie całego wyzwania!</strong>
                              </label>
                            </div>
                          )}

                          <div className="slider-box" style={{ marginTop: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                              <div>
                                <strong style={{ fontSize: 13 }}>
                                  📷 Zdjęcie potwierdzające {selectedPlayerChallenge.requirePhoto ? '(wymagane)' : '(opcjonalne)'}
                                </strong>
                              </div>
                              <label className="secondary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                {playerChallengePhoto ? 'Zmień zdjęcie' : '+ Dodaj zdjęcie'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handlePlayerChallengePhotoUpload}
                                  style={{ display: 'none' }}
                                />
                              </label>
                            </div>

                            {playerChallengePhoto && (
                              <div style={{ marginTop: 12 }}>
                                <img
                                  src={playerChallengePhoto}
                                  alt="Potwierdzenie"
                                  style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 10, border: '1px solid #3f3531' }}
                                />
                              </div>
                            )}
                          </div>

                          <label style={{ display: 'block', marginTop: 16 }}>
                            <span className="muted" style={{ fontSize: 13 }}>Krótki komentarz (opcjonalnie)</span>
                            <input
                              className="field"
                              value={playerChallengeNote}
                              onChange={e => setPlayerChallengeNote(e.target.value)}
                              placeholder="Np. Zrobione rano przed pracą!"
                            />
                          </label>

                          <div style={{ marginTop: 20 }}>
                            <button className="primary" onClick={submitPlayerChallenge}>
                              🔥 Wyślij potwierdzenie wyzwania
                            </button>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}

              {playerPortalTab === 'rating' && (
                <div className="panel">
                  <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                    TWOJA FORMA, ZAANGAŻOWANIE I UWAGI OD TRENERA
                  </div>
                  <h2 style={{ margin: '6px 0 12px', fontSize: 19 }}>⭐ Twoja Forma i Komentarze Tygodniowe</h2>

                  {/* Przeniesione z góry dla pełnego porządku */}
                  <div className="kpi-grid-4" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 12 }}>
                    <div className="kpi-card">
                      <div className="kpi-label">📅 Ubiegły tydzień</div>
                      <div className="kpi-val" style={{ fontSize: 15, color: lastWeekFormStatus ? lastWeekFormStatus.color : '#a1a1aa' }}>
                        {lastWeekFormStatus ? `${lastWeekFormStatus.emoji} ${lastWeekFormStatus.label}` : '—'}
                      </div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">⭐ Forma ogólna</div>
                      <div className="kpi-val" style={{ fontSize: 15, color: overallFormStatus ? overallFormStatus.color : '#a1a1aa' }}>
                        {overallFormStatus ? `${overallFormStatus.emoji} ${overallFormStatus.label}` : '—'}
                      </div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">📜 Poprzednia runda</div>
                      <div className="kpi-val" style={{ fontSize: 15, color: prevRoundStatus ? prevRoundStatus.color : '#a1a1aa' }}>
                        {prevRoundStatus ? `${prevRoundStatus.emoji} ${prevRoundStatus.label}` : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="eng-compare-grid">
                    <div className="kpi-card">
                      <div className="kpi-label">🏆 Śr. zaangażowanie — MECZE</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8, gap: 8 }}>
                        <div>
                          <span className="muted" style={{ fontSize: 11 }}>Trener: </span>
                          <strong style={{ fontSize: 17, color: '#f97316' }}>
                            {avgMatchEngCoach !== null ? `${avgMatchEngCoach.toFixed(1)}` : '—'}
                          </strong>
                        </div>
                        <div>
                          <span className="muted" style={{ fontSize: 11 }}>Ja: </span>
                          <strong style={{ fontSize: 17, color: '#ffffff' }}>
                            {avgMatchEngSelf !== null ? `${avgMatchEngSelf.toFixed(1)}` : '—'}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="kpi-card">
                      <div className="kpi-label">🏃 Śr. zaangażowanie — TRENINGI</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8, gap: 8 }}>
                        <div>
                          <span className="muted" style={{ fontSize: 11 }}>Trener: </span>
                          <strong style={{ fontSize: 17, color: '#f97316' }}>
                            {avgTrainEngCoach !== null ? `${avgTrainEngCoach.toFixed(1)}` : '—'}
                          </strong>
                        </div>
                        <div>
                          <span className="muted" style={{ fontSize: 11 }}>Ja: </span>
                          <strong style={{ fontSize: 17, color: '#ffffff' }}>
                            {avgTrainEngSelf !== null ? `${avgTrainEngSelf.toFixed(1)}` : '—'}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {loggedInAthleteHistory.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                      Trener nie zapisał jeszcze żadnego podsumowania tygodnia z Twoją formą.
                    </div>
                  ) : (
                    loggedInAthleteHistory.map((item, idx) => {
                      const normScore = normalizeFormScore(item.entry.displayRating ?? item.entry.finalRating)
                      const statusInfo = getFormStatusInfo(normScore)
                      const winsCount = item.entry.trainingWinsCount ?? 0

                      return (
                        <div className="slider-box" key={item.weekId}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <div>
                              <div style={{ fontSize: 11, color: '#a1a1aa' }}>
                                {item.weekStart} – {item.weekEnd} {idx === 0 && '• OSTATNI TYDZIEŃ'}
                              </div>
                              <strong style={{ fontSize: 15 }}>{item.label}</strong>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {winsCount > 0 && (
                                <span className="crown-pill">
                                  👑 Wygrana treningu ({winsCount}×)
                                </span>
                              )}
                              <span
                                style={{
                                  padding: '6px 14px',
                                  borderRadius: 10,
                                  background: statusInfo.bg,
                                  border: `1px solid ${statusInfo.border}`,
                                  color: statusInfo.color,
                                  fontWeight: 800,
                                  fontSize: 15
                                }}
                              >
                                {statusInfo.emoji} {statusInfo.label}
                              </span>
                            </div>
                          </div>

                          <div style={{ fontSize: 12, color: '#e4e4e7', marginTop: 10 }}>
                            Treningi: <strong>{item.entry.attendedSessions}/{item.entry.plannedSessions}</strong>
                            {(item.entry.lateCount ?? 0) > 0 && (
                              <span className="late-pill" style={{ marginLeft: 8 }}>
                                ⏰ Spóźnienia: {item.entry.lateCount}
                              </span>
                            )}
                          </div>

                          {item.entry.privateFeedback ? (
                            <div className="coach-feedback-box">
                              <div style={{ fontSize: 11, fontWeight: 800, color: '#f97316', marginBottom: 4 }}>
                                💬 KOMENTARZ TRENERA ZA TYDZIEŃ:
                              </div>
                              <div style={{ whiteSpace: 'pre-wrap' }}>{item.entry.privateFeedback}</div>
                            </div>
                          ) : (
                            <div style={{ fontSize: 12, color: '#71717a', marginTop: 10 }}>
                              Brak komentarza tekstowego od trenera za ten tydzień.
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </>
          )}
          <div style={{ textAlign: 'center', padding: '18px 0 4px' }}>
            <button
              type="button"
              onClick={openStatsConsentInfo}
              style={{
                padding: 4,
                border: 0,
                background: 'transparent',
                color: '#a1a1aa',
                fontSize: 12,
                textDecoration: 'underline'
              }}
            >
              Zasady i zgoda na statystyki
            </button>
          </div>
        </div>
        {renderStatsConsentModal()}
        {renderToast()}
      </div>
    )
  }

  return (
    <div className="app-shell">
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #09090b; color: #ffffff; display: block !important; }
        #root { width: 100%; max-width: none; margin: 0; padding: 0; text-align: left; }
        h1, h2, h3, h4 { color: #ffffff !important; }
        button, input, select, textarea { font: inherit; }
        button { cursor: pointer; }
        .app-shell {
          min-height: 100vh; background: #09090b; color: #ffffff;
          font-family: Arial, sans-serif;
        }
        .layout { display: flex; min-height: 100vh; }
        .sidebar {
          width: 255px; min-height: 100vh; padding: 28px 20px;
          background: #0e0c0b; border-right: 1px solid #26201d; flex-shrink: 0;
        }
        .brand { font-size: 21px; font-weight: 900; letter-spacing: 1px; padding: 0 10px; color: #ffffff; }
        .brand-accent { color: #f97316; }
        .brand-subtitle {
          color: #a1a1aa; font-size: 10px; letter-spacing: 2px;
          margin: 8px 10px 42px;
        }
        .menu-label { color: #71717a; font-size: 10px; letter-spacing: 1.5px; margin: 0 10px 13px; }
        .nav-item {
          display: flex; align-items: center; gap: 13px; width: 100%;
          text-align: left; padding: 13px 15px; margin: 4px 0;
          border: 1px solid transparent; border-radius: 10px;
          background: transparent; color: #a1a1aa; font-size: 13px; transition: .2s;
        }
        .nav-item:hover { background: #1c1715; color: #ffffff; }
        .nav-item.active {
          background: linear-gradient(100deg, #2d1810, #1c1310);
          border-color: #9a3412; color: #ffffff; font-weight: 700;
        }
        .nav-item.active .nav-icon { color: #f97316; }
        .nav-icon { width: 20px; text-align: center; font-size: 18px; }
        .sidebar-footer {
          margin: 45px 10px 0; padding-top: 20px;
          border-top: 1px solid #26201d; color: #71717a;
          font-size: 11px; line-height: 1.7;
        }
        .content { flex: 1; width: 0; max-width: 1500px; padding: 38px 42px; }
        .topbar {
          display: flex; justify-content: space-between; align-items: center;
          gap: 15px; margin-bottom: 26px; flex-wrap: wrap;
        }
        .eyebrow { color: #f97316; font-size: 10px; font-weight: bold; letter-spacing: 2px; }
        .page-title { font-size: 27px; margin: 9px 0 7px; font-weight: 800; color: #ffffff !important; }
        .muted { color: #a1a1aa; }
        .cloud-pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
          margin-left: 10px; vertical-align: middle;
        }
        .cloud-synced { background: #13362b; border: 1px solid #21634b; color: #86efac; }
        .cloud-saving { background: #2c1810; border: 1px solid #9a3412; color: #fdba74; }
        .cloud-loading { background: #3d2e14; border: 1px solid #75561e; color: #fcd34d; }
        .cloud-error { background: #48232c; border: 1px solid #783743; color: #fecaca; }
        .panel {
          background: #141211; border: 1px solid #2c2420;
          border-radius: 16px; padding: 25px; margin-bottom: 20px;
        }
        .panel h2 { margin-top: 0; font-size: 19px; color: #ffffff !important; }
        .field {
          display: block; width: 100%; padding: 13px 14px;
          border-radius: 9px; background: #0c0a09;
          border: 1px solid #382c26; color: #ffffff; margin-top: 9px; outline: none;
        }
        .field:focus { border-color: #f97316; box-shadow: 0 0 0 2px #f9731622; }
        .range-input {
          width: 100%; margin-top: 10px; accent-color: #f97316; cursor: pointer;
        }
        .primary {
          background: linear-gradient(110deg, #c2410c, #ea580c);
          color: #ffffff; border: 0; border-radius: 9px;
          padding: 12px 18px; font-weight: bold; transition: .2s;
        }
        .primary:hover { filter: brightness(1.12); transform: translateY(-1px); }
        .secondary {
          background: #221d1b; color: #ffffff;
          border: 1px solid #3f3531; border-radius: 9px; padding: 11px 15px;
        }
        .secondary:hover { background: #2f2825; border-color: #f97316; }
        .danger {
          background: #54232d; color: #fecaca;
          border: 1px solid #783743; border-radius: 9px; padding: 11px 15px;
        }
        .danger:hover { background: #71303d; }
        .test-grid {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 16px;
        }
        .test-category-filters {
          display: flex; flex-wrap: wrap; gap: 9px; margin-top: 14px;
        }
        .test-category-filter {
          display: flex; flex: 1 1 145px; flex-direction: column; align-items: flex-start;
          gap: 3px; padding: 11px 14px; border: 1px solid #3f3531;
          border-radius: 10px; background: #141211; color: #e4e4e7;
          text-align: left; cursor: pointer;
        }
        .test-category-filter:hover, .test-category-filter.selected {
          border-color: #f97316; background: #2b1810; color: #ffffff;
        }
        .test-category-filter span { color: #a1a1aa; font-size: 11px; }
        .test-category-badge {
          display: inline-flex; align-items: center; padding: 3px 8px;
          border: 1px solid #9a3412; border-radius: 999px;
          background: #2b1810; color: #fdba74; font-size: 10px;
          font-weight: 800; line-height: 1.3; white-space: nowrap;
        }
        .test-result-details {
          margin-top: 12px; padding: 10px 12px; border-radius: 9px;
          border: 1px solid #2e2521; background: #100e0d;
        }
        .test-result-details .test-result-summary {
          display: flex; justify-content: space-between; align-items: center;
          gap: 16px; padding: 3px 2px; color: #e4e4e7;
          font-size: 12px; cursor: pointer;
        }
        .test-result-summary-content { display: grid; gap: 3px; }
        .test-result-summary-heading {
          color: #a1a1aa; font-size: 10px; font-weight: 700;
          letter-spacing: .06em; text-transform: uppercase;
        }
        .test-result-summary-content > strong { color: #e4e4e7; font-size: 13px; }
        .test-result-summary-value {
          display: inline-flex; align-items: center; justify-content: center;
          min-width: 72px; padding: 8px 12px; border: 1px solid #9a3412;
          border-radius: 9px; background: #2b1810; color: #fdba74;
          font-size: 15px; line-height: 1.2; text-align: center;
        }
        .test-result-details[open] summary { margin-bottom: 8px; }
        .test-panel-details > .test-panel-summary {
          display: flex; justify-content: space-between; align-items: center;
          gap: 12px; cursor: pointer; list-style: none;
        }
        .test-panel-summary::-webkit-details-marker { display: none; }
        .test-panel-summary h2 { margin: 0; }
        .test-panel-summary span { color: #a1a1aa; font-size: 12px; }
        .test-panel-summary::after { content: '+'; color: #fdba74; font-size: 20px; font-weight: 700; }
        .test-panel-details[open] > .test-panel-summary::after { content: '−'; }
        .test-panel-details[open] > .test-panel-summary { margin-bottom: 14px; }
        .test-history-row {
          margin-top: 9px; border: 1px solid #2e2521; border-radius: 10px;
          background: #0c0a09; overflow: hidden;
        }
        .test-history-row > summary {
          display: flex; justify-content: space-between; align-items: center;
          gap: 12px; padding: 11px 13px; cursor: pointer; list-style: none;
        }
        .test-history-row > summary::-webkit-details-marker { display: none; }
        .test-history-row > summary:hover { background: #17120f; }
        .test-history-heading {
          display: flex; align-items: center; flex-wrap: wrap; gap: 7px;
          min-width: 0; color: #e4e4e7; font-size: 12px;
        }
        .test-history-heading > strong { color: #ffffff; font-size: 13px; }
        .test-history-heading > span:not(.test-category-badge) { color: #a1a1aa; }
        .test-history-player-entry {
          padding: 2px 6px; border-radius: 999px;
          background: #1c1917; color: #fdba74 !important;
        }
        .test-history-preview {
          flex: 0 0 auto; color: #fdba74; font-size: 13px; text-align: right;
        }
        .test-history-details { padding: 0 13px 12px; }
        .test-history-row[open] > summary { border-bottom: 1px solid #2e2521; }
        .season-goal-overview {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 9px; margin: 14px 0;
        }
        .season-goal-overview > div {
          display: flex; align-items: baseline; justify-content: space-between;
          gap: 8px; padding: 10px 12px; border: 1px solid #2e2521;
          border-radius: 9px; background: #100e0d;
        }
        .season-goal-overview strong { color: #fdba74; font-size: 18px; }
        .season-goal-overview span { color: #a1a1aa; font-size: 11px; text-align: right; }
        .season-goal-controls {
          display: grid; grid-template-columns: minmax(0, 1fr) minmax(170px, 230px);
          gap: 12px; align-items: end; margin-top: 15px;
        }
        .season-goal-filters { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
        .season-goal-filter {
          display: inline-flex; align-items: center; gap: 7px; padding: 8px 11px;
          border: 1px solid #3f3531; border-radius: 9px; background: #141211;
          color: #d4d4d8; cursor: pointer; font-size: 12px; font-weight: 700;
        }
        .season-goal-filter:hover, .season-goal-filter.selected {
          border-color: #f97316; background: #2b1810; color: #ffffff;
        }
        .season-goal-filter span { color: #fdba74; }
        .season-goal-list { display: grid; gap: 7px; margin-top: 10px; }
        .season-goal-row {
          border: 1px solid #2e2521; border-radius: 10px;
          background: #0c0a09; overflow: hidden;
        }
        .season-goal-row > summary {
          display: flex; justify-content: space-between; align-items: center;
          gap: 15px; padding: 12px 14px; cursor: pointer; list-style: none;
        }
        .season-goal-row > summary::-webkit-details-marker { display: none; }
        .season-goal-row > summary:hover { background: #17120f; }
        .season-goal-row > summary::after { content: '⌄'; color: #fdba74; font-size: 17px; }
        .season-goal-row[open] > summary::after { content: '⌃'; }
        .season-goal-row-identity { display: grid; gap: 3px; min-width: 0; }
        .season-goal-row-identity strong { color: #ffffff; font-size: 14px; }
        .season-goal-row-identity span { color: #a1a1aa; font-size: 11px; }
        .season-goal-row-status {
          display: flex; align-items: center; justify-content: flex-end;
          gap: 12px; min-width: min(230px, 50%);
        }
        .season-goal-status {
          color: #fdba74; font-size: 11px; font-weight: 700; white-space: nowrap;
        }
        .season-goal-status.completed { color: #86efac; }
        .season-goal-overall-progress {
          display: flex; align-items: center; gap: 7px; width: 105px;
        }
        .season-goal-overall-progress > div,
        .season-goal-progress {
          height: 6px; border-radius: 999px; background: #2c2420; overflow: hidden;
        }
        .season-goal-overall-progress > div { flex: 1; }
        .season-goal-overall-progress > div > span,
        .season-goal-progress > div {
          display: block; height: 100%; border-radius: inherit;
          background: #f97316; transition: width .2s ease;
        }
        .season-goal-overall-progress strong { min-width: 30px; color: #d4d4d8; font-size: 10px; text-align: right; }
        .season-goal-metrics {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
          gap: 12px; padding: 12px 14px 14px; border-top: 1px solid #2e2521;
        }
        .season-goal-metric { min-width: 0; }
        .season-goal-metric-heading {
          display: flex; justify-content: space-between; gap: 8px;
          color: #e4e4e7; font-size: 11px;
        }
        .season-goal-metric-heading span { color: #fdba74; white-space: nowrap; }
        .season-goal-progress { margin-top: 6px; }
        .season-goal-progress > div.completed { background: #22c55e; }
        .season-goal-remaining { margin-top: 5px; color: #fdba74; font-size: 10px; }
        .season-goal-remaining.completed { color: #86efac; }

        /* Sub-tabs w module Mecze */
        .subtabs-bar {
          display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px;
        }
        .subtab-btn {
          background: #141211; color: #a1a1aa;
          border: 1px solid #2c2420; border-radius: 11px;
          padding: 11px 18px; font-size: 13px; font-weight: 700; transition: .15s;
        }
        .subtab-btn:hover { border-color: #f97316; color: #ffffff; }
        .subtab-btn.active {
          background: linear-gradient(110deg, #2d1810, #1b130f);
          border-color: #f97316; color: #ffffff;
        }

        /* Modal zadania taktyczne zawodnika (środek ekranu, zero zjeżdżania w dół) */
        .player-modal-overlay {
          position: fixed; inset: 0; background: rgba(5, 5, 6, 0.86);
          display: flex; align-items: center; justify-content: center;
          padding: 16px; z-index: 9998;
        }
        .player-modal-card {
          width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto;
          background: #141211; border: 1px solid #f97316;
          border-radius: 18px; padding: 24px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85);
        }

        /* Style Kalendarza */
        .cal-layout {
          display: grid; grid-template-columns: minmax(0, 2.2fr) minmax(290px, 1fr);
          gap: 20px; align-items: start;
        }
        .cal-weekdays {
          display: grid; grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 6px; margin-bottom: 6px;
        }
        .cal-weekday-cell {
          text-align: center; font-size: 11px; font-weight: 800;
          color: #a1a1aa; padding: 7px 0; letter-spacing: 0.8px;
        }
        .cal-grid {
          display: grid; grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 6px;
        }
        .cal-day-cell {
          min-width: 0; overflow: hidden;
          min-height: 94px; background: #0c0a09;
          border: 1px solid #26201d; border-radius: 10px;
          padding: 7px; text-align: left; color: #ffffff;
          display: flex; flex-direction: column; justify-content: flex-start;
          transition: .15s;
        }
        .cal-day-cell:hover { border-color: #f97316; background: #141110; }
        .cal-day-cell.outside { opacity: 0.4; }
        .cal-day-cell.selected {
          border-color: #f97316;
          background: #1b130f;
          box-shadow: 0 0 0 1px #f97316;
        }
        .cal-day-cell.today .cal-day-num {
          background: #ea580c; color: #ffffff;
          padding: 1px 7px; border-radius: 999px;
        }
        .cal-day-top {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 5px; width: 100%;
        }
        .cal-day-num { font-size: 12px; font-weight: 800; }
        .cal-today-dot { font-size: 9px; font-weight: 900; color: #fdba74; }
        .cal-events-stack {
          display: flex; flex-direction: column; gap: 4px;
          width: 100%; min-width: 0;
        }
        .cal-pill {
          display: block; width: 100%; max-width: 100%;
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          font-size: 10.5px; font-weight: 700;
          padding: 3px 6px; border-radius: 5px;
        }
        .cal-pill-match {
          background: #431407; border: 1px solid #ea580c; color: #fed7aa;
        }
        .cal-pill-training {
          background: #13362b; border: 1px solid #22c55e; color: #86efac;
        }
        .cal-pill-briefing, .cal-pill-event {
          background: #172554; border: 1px solid #3b82f6; color: #bfdbfe;
        }
        .cal-more-label {
          font-size: 10px; color: #a1a1aa; padding-left: 2px;
        }

        /* Style Kreatora Składu (Wysoka murawa 580px + smukłe etykiety w 1 linii = zero nachodzenia) */
        .lineup-builder-grid {
          display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(300px, 1fr);
          gap: 18px; align-items: stretch; margin-top: 18px;
        }
        .pitch-circle {
          position: relative;
          width: 40px; height: 40px; border-radius: 50%;
          background: #141211;
          border: 2px solid #f97316;
          box-shadow: 0 0 12px rgba(249, 115, 22, 0.35);
          display: flex; align-items: center; justify-content: center;
          font-size: 12.5px; font-weight: 900; color: #ffffff;
        }
        .pitch-circle.empty {
          border-style: dashed; border-color: #52525b;
          box-shadow: none; color: #a1a1aa;
        }
        .pitch-circle.selected-slot {
          border-color: #ffffff;
          box-shadow: 0 0 0 3px #f97316;
        }
        .pitch-task-badge {
          position: absolute; top: -5px; right: -8px;
          background: #ea580c; color: #ffffff;
          font-size: 9px; font-weight: 900;
          padding: 1px 5px; border-radius: 999px;
          border: 1px solid #09090b;
        }
        /* Jednoliniowa kompaktowa etykieta pod krążkiem: "N • Paweł T." */
        .pitch-pill-line {
          margin-top: 3px;
          background: rgba(12, 10, 9, 0.92);
          border: 1px solid #382c26;
          border-radius: 999px;
          padding: 2px 7px;
          font-size: 10px;
          font-weight: 700;
          color: #ffffff;
          white-space: nowrap;
          max-width: 112px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .pitch-pill-pos {
          color: #f97316;
          font-weight: 900;
          margin-right: 3px;
        }

        /* Równa wysokość ławki rezerwowych dopasowana do boiska */
        .bench-scroll-grid {
          display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px; margin-top: 10px;
          max-height: 290px; overflow-y: auto; padding-right: 4px;
        }
        .bench-card {
          background: #0c0a09; border: 1px solid #2e2521;
          border-radius: 10px; padding: 8px;
          display: flex; align-items: center; justify-content: space-between;
          gap: 8px; transition: .15s;
        }
        .bench-card:hover { border-color: #f97316; }
        .bench-card.focused {
          border-color: #f97316;
          background: #1b130f;
        }

        .training-parts-grid {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 14px;
          margin-top: 16px;
        }
        .training-part-box {
          background: #0c0a09; border: 1px solid #2e2521;
          border-radius: 12px; padding: 14px 16px;
        }
        .training-part-label {
          font-size: 11px; font-weight: 800; letter-spacing: .8px;
          color: #f97316; margin-bottom: 6px; text-transform: uppercase;
        }
        .training-images-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          gap: 12px; margin-top: 12px;
        }
        .training-thumb-wrap {
          position: relative; border-radius: 10px; overflow: hidden;
          border: 1px solid #382c26; background: #0c0a09; aspect-ratio: 4 / 3;
        }
        .training-thumb {
          width: 100%; height: 100%; object-fit: cover; display: block; cursor: zoom-in;
        }
        .training-thumb-remove {
          position: absolute; top: 6px; right: 6px;
          background: rgba(12, 10, 9, 0.88); color: #fecaca;
          border: 1px solid #783743; border-radius: 6px;
          padding: 3px 7px; font-size: 11px; font-weight: 700;
        }
        .lightbox-overlay {
          position: fixed; inset: 0; background: rgba(5, 5, 6, 0.94);
          display: flex; align-items: center; justify-content: center;
          padding: 20px; z-index: 9999; cursor: zoom-out;
        }
        .lightbox-img {
          max-width: 95vw; max-height: 90vh; border-radius: 12px;
          border: 1px solid #f97316; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
        }
        .athlete-row {
          display: flex; justify-content: space-between; align-items: center;
          gap: 12px; flex-wrap: wrap; padding: 18px 0; border-bottom: 1px solid #2c2420;
        }
        .athlete-row:last-child { border-bottom: 0; }
        .test-card {
          background: #0c0a09; border: 1px solid #2e2521;
          border-radius: 12px; padding: 19px; margin-top: 13px;
        }
        .coach-private-box {
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: 10px;
          background: #1f1612;
          border: 1px solid #9a3412;
          color: #fed7aa;
          font-size: 13px;
          line-height: 1.6;
        }
        .winning-team-banner {
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: 10px;
          background: linear-gradient(120deg, #2e1d0a, #19130d);
          border: 1px solid #f59e0b;
          color: #fef3c7;
          font-size: 13px;
        }
        .crown-pill {
          display: inline-block; padding: 3px 9px; border-radius: 999px;
          background: #422006; border: 1px solid #f59e0b;
          color: #fde68a; font-size: 11px; font-weight: 800;
        }
        .winter-pill {
          display: inline-block; padding: 3px 9px; border-radius: 999px;
          background: #0c2d48; border: 1px solid #38bdf8;
          color: #bae6fd; font-size: 11px; font-weight: 800;
        }
        .tactical-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 8px 0;
          border-top: 1px solid #221d1b;
          font-size: 12.5px;
        }
        .tactical-row > :first-child { min-width: 0; overflow-wrap: anywhere; }
        .tactical-row:first-of-type { border-top: 0; }
        .tac-btn {
          padding: 5px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 800;
          border: 1px solid #3f3531;
          background: #1c1715;
          color: #a1a1aa;
          white-space: nowrap;
        }
        .tac-btn.done-active {
          background: #13362b;
          border-color: #22c55e;
          color: #86efac;
        }
        .tac-btn.failed-active {
          background: #48232c;
          border-color: #ef4444;
          color: #fecaca;
        }
        .att-stepper-bar {
          display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 8px;
        }
        .stepper-btn {
          width: 32px; height: 32px; border-radius: 8px;
          background: #221d1b; border: 1px solid #3f3531;
          color: #ffffff; font-weight: 800; font-size: 16px;
          display: inline-flex; align-items: center; justify-content: center;
        }
        .stepper-btn:hover { background: #302825; border-color: #f97316; }
        .att-pill-chip {
          padding: 5px 10px; border-radius: 7px; font-size: 12px; font-weight: 700;
          background: #181413; color: #a1a1aa; border: 1px solid #2e2521;
        }
        .att-pill-chip.selected-full {
          background: #13362b; color: #86efac; border-color: #21634b;
        }
        .att-pill-chip.selected-partial {
          background: #3d2e14; color: #fcd34d; border-color: #75561e;
        }
        .att-pill-chip.selected-zero {
          background: #48232c; color: #fecaca; border-color: #783743;
        }
        .auto-pill {
          display: inline-block; padding: 3px 8px; border-radius: 6px;
          background: #13362b; border: 1px solid #21634b;
          color: #86efac; font-size: 11px; font-weight: 700;
        }
        .late-pill {
          display: inline-block; padding: 3px 8px; border-radius: 6px;
          background: #3d2e14; border: 1px solid #75561e;
          color: #fcd34d; font-size: 11px; font-weight: 700;
        }
        .status-planned-pill {
          display: inline-block; padding: 3px 8px; border-radius: 6px;
          background: #1e293b; border: 1px solid #334155;
          color: #93c5fd; font-size: 11px; font-weight: 700;
        }
        .challenge-banner {
          background: linear-gradient(120deg, #261610, #161312);
          border: 1px solid #f9731666;
          border-radius: 16px;
          padding: 22px 26px;
          margin-bottom: 23px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
        }
        .dashboard-welcome {
          position: relative; overflow: hidden;
          background: linear-gradient(115deg, #29160e, #161211 65%, #1f1410);
          border: 1px solid #9a3412; border-radius: 19px;
          padding: 35px; margin-bottom: 23px;
        }
        .dashboard-welcome:after {
          content: ''; position: absolute; width: 220px; height: 220px;
          border-radius: 50%; right: -65px; top: -95px;
          background: #f97316; opacity: .12;
        }
        .dashboard-welcome h2 { font-size: 28px; line-height: 1.3; margin: 13px 0 10px; max-width: 600px; color: #ffffff !important; }
        .dashboard-welcome p { font-size: 14px; line-height: 1.7; max-width: 600px; color: #e4e4e7; }
        .dashboard-grid {
          display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px; margin-bottom: 31px;
        }
        .stat-card {
          background: #141211; border: 1px solid #2c2420;
          border-radius: 15px; padding: 22px; min-width: 0; transition: .2s;
        }
        .stat-card:hover { transform: translateY(-3px); border-color: #f97316; }
        .stat-icon { font-size: 24px; margin-bottom: 19px; }
        .stat-label { color: #a1a1aa; font-size: 12px; }
        .stat-number { font-size: 30px; font-weight: 800; margin-top: 9px; color: #f97316; }
        .section-title { font-size: 17px; letter-spacing: .5px; margin: 30px 0 16px; color: #ffffff !important; }
        .quick-grid {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 15px;
        }
        .quick-card {
          text-align: left; min-height: 155px; background: #141211;
          border: 1px solid #2c2420; border-radius: 15px;
          padding: 21px; color: #ffffff; transition: .2s;
        }
        .quick-card:hover { transform: translateY(-3px); border-color: #ffffff; background: #1f1815; }
        .quick-icon { font-size: 25px; margin-bottom: 14px; }
        .quick-title { font-size: 15px; font-weight: bold; margin-bottom: 8px; color: #ffffff; }
        .quick-description { color: #a1a1aa; font-size: 12px; line-height: 1.6; }
        .empty-state { color: #a1a1aa; text-align: center; padding: 30px 10px; line-height: 1.7; }
        .profile-heading { display: flex; align-items: center; gap: 17px; margin-bottom: 20px; }
        .profile-avatar {
          width: 58px; height: 58px; border-radius: 16px;
          display: flex; align-items: center; justify-content: center;
          background: #2c1810; border: 1px solid #f97316; color: #ffffff; font-size: 25px; font-weight: bold;
        }
        .result-value { font-size: 23px; font-weight: 800; color: #f97316; margin-top: 5px; }
        .result-box {
          background: #141211; border: 1px solid #2e2521;
          border-radius: 10px; padding: 13px; margin-top: 10px;
        }
        .small-label { color: #a1a1aa; font-size: 12px; }
        .help-text { color: #a1a1aa; font-size: 12px; line-height: 1.6; margin-top: 7px; }
        .category-card {
          text-align: left; min-height: 215px; padding: 28px;
          border-radius: 16px; color: #ffffff; cursor: pointer;
          background: linear-gradient(135deg, #241610, #141211);
          border: 1px solid #3f2b22; transition: .2s;
          display: flex; flex-direction: column; justify-content: space-between;
        }
        .category-card:hover {
          transform: translateY(-4px); border-color: #ffffff;
          background: linear-gradient(135deg, #321d14, #1c1614);
        }
        .category-icon { font-size: 35px; margin-bottom: 18px; }
        .category-title { font-size: 20px; font-weight: 800; margin-bottom: 10px; color: #ffffff; }
        .category-description { color: #d4d4d8; font-size: 13px; line-height: 1.7; }
        .category-count { color: #f97316; font-size: 13px; font-weight: bold; margin-top: 17px; }

        .table-scroll {
          width: 100%;
          overflow-x: auto;
          padding-bottom: 4px;
        }
        .ranking-table-inner { min-width: 340px; }
        .overall-table-inner { min-width: 760px; }
        .match-table-inner { min-width: 760px; }
        .num-col { text-align: center; white-space: nowrap; }
        .points-pill {
          display: inline-block;
          min-width: 34px;
          padding: 4px 10px;
          border-radius: 8px;
          background: #2c1810;
          border: 1px solid #ea580c;
          color: #ffffff;
          font-weight: 800;
          font-size: 14px;
        }
        .metric-pill-green {
          display: inline-block;
          padding: 4px 9px;
          border-radius: 6px;
          background: #13362b;
          border: 1px solid #21634b;
          color: #86efac;
          font-weight: 700;
          font-size: 12px;
          margin-right: 6px;
          margin-top: 6px;
        }
        .metric-pill-amber {
          display: inline-block;
          padding: 4px 9px;
          border-radius: 6px;
          background: #3d2e14;
          border: 1px solid #75561e;
          color: #fcd34d;
          font-weight: 700;
          font-size: 12px;
          margin-right: 6px;
          margin-top: 6px;
        }
        .progress-track {
          width: 100%;
          height: 9px;
          background: #221d1b;
          border-radius: 999px;
          overflow: hidden;
          margin-top: 10px;
        }
        .progress-fill {
          height: 100%;
          border-radius: 999px;
          transition: width .3s ease;
        }

        .ranking-header, .ranking-row {
          display: grid;
          grid-template-columns: 70px minmax(110px, 1.5fr) minmax(85px, 1fr) minmax(85px, 1fr);
          gap: 12px;
          align-items: center;
        }
        .ranking-header {
          padding: 12px 8px;
          color: #a1a1aa;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .6px;
          white-space: nowrap;
        }
        .ranking-row {
          padding: 14px 8px;
          border-top: 1px solid #2c2420;
          font-size: 13px;
          transition: background .15s;
        }
        .ranking-row:hover { background: #1a1513; }
        .ranking-place { color: #e4e4e7; font-weight: 800; }
        .ranking-row:first-of-type .ranking-place { color: #f97316; }
        .ranking-athlete { font-weight: 700; word-break: break-word; }
        .ranking-value { color: #f97316; font-weight: 800; }
        .ranking-gap { color: #a1a1aa; font-size: 12px; }

        .overall-rank-header, .overall-rank-row {
          display: grid;
          grid-template-columns: 60px minmax(140px, 1.6fr) 105px 100px 115px 90px 115px 85px;
          gap: 8px;
          align-items: center;
        }
        .overall-rank-header {
          padding: 12px 8px;
          color: #a1a1aa;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .5px;
          white-space: nowrap;
        }
        .overall-rank-row {
          padding: 14px 8px;
          border-top: 1px solid #2c2420;
          font-size: 13px;
          border-radius: 6px;
          transition: background .15s;
        }
        .overall-rank-row:hover { background: #1a1513; }
        .overall-rank-row:first-of-type .ranking-place { color: #f97316; }

        .match-rank-header, .match-rank-row {
          display: grid;
          grid-template-columns: 60px minmax(145px, 1.7fr) repeat(6, minmax(72px, 1fr));
          gap: 8px;
          align-items: center;
        }
        .match-rank-header {
          padding: 12px 8px;
          color: #a1a1aa;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .5px;
          white-space: nowrap;
        }
        .match-rank-row {
          padding: 14px 8px;
          border-top: 1px solid #2c2420;
          font-size: 13px;
          border-radius: 6px;
          transition: background .15s;
        }
        .match-rank-row:hover { background: #1a1513; }
        .match-rank-row:first-of-type .ranking-place { color: #f97316; }
        .badge {
          display: inline-block;
          padding: 4px 9px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          background: #2c1810;
          border: 1px solid #9a3412;
          color: #fdba74;
          margin-right: 6px;
          margin-top: 6px;
        }
        .train-att-row {
          display: grid;
          grid-template-columns: 42px minmax(130px, 1.2fr) 85px 85px minmax(150px, 1.4fr);
          gap: 8px;
          align-items: center;
          padding: 10px 4px;
          border-bottom: 1px solid #26201d;
        }
        .train-att-row:last-child { border-bottom: 0; }

        @media(max-width: 1150px) {
          .content { padding: 30px 25px; }
          .dashboard-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .cal-layout { grid-template-columns: 1fr; }
          .lineup-builder-grid { grid-template-columns: 1fr; }
        }
        @media(max-width: 640px) {
          .pitch-circle {
            width: min(40px, 17cqw);
            height: min(40px, 17cqw);
            font-size: 10px;
          }
          .pitch-pill-line {
            max-width: 17cqw;
            padding: 2px 3px;
            font-size: 8px;
          }
          .pitch-task-badge {
            right: -3px;
            padding: 1px 3px;
            font-size: 7px;
          }
          .tactical-row { flex-wrap: wrap; align-items: flex-start; }
        }
        @media(max-width: 600px) {
          .train-att-row {
            grid-template-columns: 32px minmax(0, 1fr) 40px 40px;
            gap: 6px;
          }
          .train-att-row > div:nth-child(2) {
            min-width: 0;
            overflow-wrap: anywhere;
          }
          .train-att-row > div:nth-child(5) { grid-column: 2 / -1; min-width: 0; }
          .train-att-row > div:nth-child(5) > div { width: 100%; min-width: 0; }
          .train-att-row .range-input { min-width: 0; }
        }
        @media(max-width: 700px) {
          .layout { flex-direction: column; }
          .sidebar {
            width: 100%; min-height: auto; padding: 20px 16px;
            border-right: 0; border-bottom: 1px solid #26201d;
          }
          .brand-subtitle { margin-bottom: 20px; }
          .menu-label { margin-bottom: 8px; }
          .menu { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
          .nav-item { min-width: 0; margin: 0; padding: 11px 9px; font-size: 12px; }
          .sidebar-footer { display: none; }
          .content { width: 100%; padding: 23px 16px; }
          .topbar { margin-bottom: 20px; }
          .page-title { font-size: 23px; }
          .dashboard-welcome { padding: 25px 21px; }
          .dashboard-welcome h2 { font-size: 23px; }
          .panel { padding: 19px; }
          .cal-day-cell { min-height: 64px; padding: 4px; }
          .cal-pill { font-size: 9px; padding: 2px 4px; }
          .bench-scroll-grid { grid-template-columns: 1fr; }
        }
        @media(max-width: 450px) {
          .content { padding: 18px 12px; }
          .panel { padding: 15px; }
          .dashboard-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .stat-card { padding: 16px; }
          .stat-number { font-size: 25px; }
          .quick-grid, .test-grid { grid-template-columns: 1fr; }
          .season-goal-controls { grid-template-columns: 1fr; }
          .season-goal-row > summary { gap: 8px; padding: 11px 9px; }
          .season-goal-row-status { min-width: 0; flex-direction: column; align-items: flex-end; gap: 5px; }
          .season-goal-overall-progress { width: 82px; }
        }
      `}</style>

      {previewImage && (
        <div className="lightbox-overlay" onClick={() => setPreviewImage(null)}>
          <img src={previewImage} alt="Podgląd zdjęcia" className="lightbox-img" />
        </div>
      )}

      <div className="layout">
        <aside className="sidebar">
          <div className="brand">
            RUDZIK<span className="brand-accent"> FOOTBALL</span>
          </div>
          <div className="brand-subtitle">SENIOR PERFORMANCE SYSTEM</div>
          <div className="menu-label">MENU GŁÓWNE</div>

          <nav className="menu">
            {menu.map(item => (
              <button
                key={item}
                className={`nav-item ${active === item ? 'active' : ''}`}
                onClick={() => {
                  setActive(item)
                  setSelectedAthlete(null)
                  if (item !== 'Testy sportowe') setTestCategoryView('all')
                  if (item !== 'Analityka') setAnalyticsSection(null)
                }}
              >
                <span className="nav-icon">{menuIcons[item]}</span>
                {item}
                {item === 'Zawodnicy' && returnToPlay.loaded && !returnToPlay.error && <span className="rtp-badge" style={{ marginLeft: 8 }}>{injuredAthletes}</span>}
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            RUDZIK FOOTBALL<br />
            <span style={{ color: '#f97316' }}>Cloud Sync • Supabase</span><br />
            Kadra Seniorów
          </div>
        </aside>

        <main className="content">
          <header className="topbar">
            <div>
              <div className="eyebrow">
                PANEL TRENERA • RUDZIK FOOTBALL
                {cloudStatus === 'synced' && (
                  <span className="cloud-pill cloud-synced">☁️ Chmura połączona</span>
                )}
                {cloudStatus === 'saving' && (
                  <span className="cloud-pill cloud-saving">⏳ Zapisywanie...</span>
                )}
                {cloudStatus === 'loading' && (
                  <span className="cloud-pill cloud-loading">⏳ Łączenie z chmurą...</span>
                )}
                {cloudStatus === 'error' && (
                  <span className="cloud-pill cloud-error" title={cloudErrorMsg}>
                    ⚠️ Błąd chmury
                  </span>
                )}
              </div>
              <h1 className="page-title">{getPageTitle()}</h1>
              <div className="muted" style={{ fontSize: 13 }}>
                Zarządzaj kadrą seniorów, planuj kalendarz i ustawiaj skład taktyczny na mecze.
              </div>
              {!selectedAthlete &&
                (
                  ['Statystyki sezonu', 'Forma zawodników', 'Wyzwania', 'Zawodnicy', 'Testy sportowe', 'Analityka'].includes(active) ||
                  (active === 'Mecze' && matchesSubTab === 'builder') ||
                  (active === 'Treningi' && trainingCoachTab === 'manage')
                ) && (
                  <div style={{ marginTop: 12 }}>
                    <div className="small-label" style={{ marginBottom: 6 }}>
                      Filtr pozycji · dotyczy widoku list
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(['Wszyscy', ...positions] as PositionFilter[]).map(positionOption => {
                        const count =
                          positionOption === 'Wszyscy'
                            ? activeAthletes.length
                            : activeAthletes.filter(athlete => athlete.position === positionOption).length

                        return (
                          <button
                            key={positionOption}
                            type="button"
                            className={`subtab-btn ${athletePositionFilter === positionOption ? 'active' : ''}`}
                            style={{ padding: '6px 9px', fontSize: 11 }}
                            aria-pressed={athletePositionFilter === positionOption}
                            onClick={() => setAthletePositionFilter(positionOption)}
                          >
                            {positionOption} <span style={{ opacity: 0.7 }}>({count})</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="muted" style={{ fontSize: 10, marginTop: 4 }}>
                      Filtrowanie nie zmienia zapisanych danych ani obliczeń.
                    </div>
                  </div>
                )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                className="secondary"
                onClick={() => openPlayerPortal('calendar')}
              >
                📱 Widok zawodnika
              </button>
              <button
                className="secondary"
                onClick={lockCoachPanel}
              >
                🔒 Zablokuj panel
              </button>
            </div>
          </header>

          {cloudStatus === 'error' && (
            <div style={{
              background: '#48232c',
              border: '1px solid #783743',
              color: '#fecaca',
              padding: 14,
              borderRadius: 12,
              marginBottom: 20,
              fontSize: 13
            }}>
              <strong>⚠️ Błąd synchronizacji z Supabase:</strong> {cloudErrorMsg || 'Sprawdź połączenie z bazą.'}
              <button
                type="button"
                className="secondary"
                style={{ marginLeft: 12, padding: '5px 10px', fontSize: 12 }}
                onClick={() => {
                  if (cloudPushFailed.current) {
                    skipNextCloudPush.current = false
                    setCloudRetry(current => current + 1)
                  }
                  else void pullFromCloud()
                }}
              >
                Spróbuj ponownie
              </button>
            </div>
          )}

          {active === 'Dashboard' && (
            <>
              <section className="dashboard-welcome">
                <div className="eyebrow">WITAJ W RUDZIK FOOTBALL</div>
                <h2>Kontroluj formę i statystyki kadry seniorów.</h2>
                <p style={{ margin: 0 }}>
                  Planuj terminy w kalendarzu drużyny, ustawiaj pierwszą 11 i ławkę rezerwowych na boisku taktycznym oraz monitoruj formę w skali 0–100 pkt.
                </p>
              </section>

              {featuredChallenge && (
                <div className="challenge-banner">
                  <div>
                    <div className="eyebrow" style={{ color: '#fdba74' }}>
                      🔥 AKTUALNE WYZWANIE ({featuredChallenge.startDate} – {featuredChallenge.endDate})
                    </div>
                    <h3 style={{ margin: '6px 0 4px', fontSize: 19 }}>{featuredChallenge.title}</h3>
                    <div className="muted" style={{ fontSize: 13 }}>
                      Ukończyło / zgłosiło: <strong style={{ color: '#ffffff' }}>{featuredChallenge.entries.length} / {athletes.length}</strong> zawodników
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      className="primary"
                      onClick={() => openPlayerPortal('challenge', featuredChallenge.id)}
                    >
                      📱 Otwórz dla zawodnika
                    </button>
                    <button
                      className="secondary"
                      onClick={() => setActive('Wyzwania')}
                    >
                      Zobacz ranking →
                    </button>
                  </div>
                </div>
              )}

              <div className="dashboard-grid">
                <div className="stat-card">
                  <div className="stat-icon">👥</div>
                  <div className="stat-label">Kadra zawodników</div>
                  <div className="stat-number" style={{ color: '#ffffff' }}>{activeAthletes.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">🩹</div>
                  <div className="stat-label">Kontuzjowani zawodnicy</div>
                  <div className="stat-number">{returnToPlay.loaded && !returnToPlay.error ? injuredAthletes : '—'}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">⭐</div>
                  <div className="stat-label">Średnia Forma Ogólna Grupy</div>
                  <div className="stat-number">
                    {overallGroupAverage !== null ? `${overallGroupAverage} pkt` : '—'}
                  </div>
                  <ReturnToPlayNotice store={returnToPlay} />
                </div>
                <div className="stat-card">
                  <div className="stat-icon">🏆</div>
                  <div className="stat-label">Rozegrane mecze</div>
                  <div className="stat-number" style={{ color: '#ffffff' }}>{completedMatchesOnly.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">🧤</div>
                  <div className="stat-label">Czyste konta drużyny</div>
                  <div className="stat-number">{totalTeamCleanSheets}</div>
                </div>
              </div>

              <h2 className="section-title">SZYBKI DOSTĘP</h2>
              <div className="quick-grid">
                <button className="quick-card" onClick={() => setActive('Kalendarz')}>
                  <div className="quick-icon">📅</div>
                  <div className="quick-title">Kalendarz drużyny</div>
                  <div className="quick-description">Wpisuj mecze, treningi i odprawy widoczne dla Ciebie i zawodników.</div>
                </button>
                <button className="quick-card" onClick={() => {
                  setActive('Mecze')
                  setMatchesSubTab('list')
                }}>
                  <div className="quick-icon">🏆</div>
                  <div className="quick-title">Mecze i Boisko taktyczne</div>
                  <div className="quick-description">Ustaw pierwszą 11, ławkę rezerwowych i przypisz zadania meczowe.</div>
                </button>
                <button className="quick-card" onClick={() => setActive('Forma zawodników')}>
                  <div className="quick-icon">⭐</div>
                  <div className="quick-title">Forma zawodników</div>
                  <div className="quick-description">Skala 0–100 pkt (baza 50), tryb zimowy, wygrane treningi 👑 i poprz. runda.</div>
                </button>
                <button className="quick-card" onClick={() => setActive('Treningi')}>
                  <div className="quick-icon">⚽</div>
                  <div className="quick-title">Treningi</div>
                  <div className="quick-description">Konspekty ze zdjęciami dla graczy, wygrana drużyna 👑 i oceny.</div>
                </button>
                <button className="quick-card" onClick={() => setActive('Statystyki sezonu')}>
                  <div className="quick-icon">📈</div>
                  <div className="quick-title">Statystyki sezonu</div>
                  <div className="quick-description">Minuty na boisku, bramki, asysty oraz czyste konta bramkarzy i obrońców.</div>
                </button>
                <button className="quick-card" onClick={() => setActive('Zawodnicy')}>
                  <div className="quick-icon">👥</div>
                  <div className="quick-title">Zawodnicy {returnToPlay.loaded && !returnToPlay.error && <span className="rtp-badge">🩹 {injuredAthletes}</span>}</div>
                  <div className="quick-description">Zarządzaj kadrą seniorów, ich PIN-ami oraz profilami.</div>
                </button>
                <button className="quick-card" onClick={() => { setSelectedAthlete(null); setActive('Zawodnicy'); setShowReturnToPlay(true) }}>
                  <div className="quick-icon">🩹</div>
                  <div className="quick-title">Kontuzje i powrót do gry</div>
                  <div className="quick-description">Historia urazów i indywidualne plany powrotu.</div>
                </button>
                <button className="quick-card" onClick={() => {
                  setActive('Testy sportowe')
                  setTestCategoryView('all')
                }}>
                  <div className="quick-icon">📋</div>
                  <div className="quick-title">Testy sportowe</div>
                  <div className="quick-description">Twórz testy (również do samodzielnego wpisu przez graczy) i normy.</div>
                </button>
                <button className="quick-card" onClick={() => setActive('Wyzwania')}>
                  <div className="quick-icon">🔥</div>
                  <div className="quick-title">Wyzwania</div>
                  <div className="quick-description">Wyzwania drużynowe i okresowe dla zawodników.</div>
                </button>
                {seasonGoalsWithProgress.length > 0 && (
                  <button className="quick-card" onClick={() => setActive('Cele zawodników')}>
                    <div className="quick-icon">🎯</div>
                    <div className="quick-title">Cele zawodników</div>
                    <div className="quick-description">
                      Cele sezonowe ustawiło {seasonGoalsWithProgress.length} zawodników. Zobacz ich postępy.
                    </div>
                  </button>
                )}
                <button className="quick-card" onClick={() => setActive('Transfery')}>
                  <div className="quick-icon">🔄</div>
                  <div className="quick-title">Transfery</div>
                  <div className="quick-description">Zarządzaj przyjściami i odejściami.<br />Planuj potrzeby kadrowe.</div>
                </button>
              </div>
            </>
          )}

          {active === 'Kalendarz' && renderSharedMonthCalendar(true)}

          {active === 'Transfery' && (
            <Transfers
              athletes={athletes}
              positions={positions}
              arrivals={arrivals}
              departures={departures}
              needs={positionNeeds}
              cleanupDepartureIds={departures.filter(departure =>
                departure.status === 'approved' &&
                athletes.some(athlete => athlete.id === departure.athleteId && athlete.inactive) &&
                hasDepartureData(departure.athleteId)
              ).map(departure => departure.id)}
              onArrival={addArrival}
              onApproveArrival={id => {
                const arrival = arrivals.find(item => item.id === id)
                if (arrival) approveArrival(arrival, false)
              }}
              onDeparture={addDeparture}
              onApproveDeparture={id => {
                const departure = departures.find(item => item.id === id)
                if (departure) approveDeparture(departure, false)
              }}
              onCleanupDeparture={id => {
                const departure = departures.find(item => item.id === id)
                if (departure) cleanupApprovedDeparture(departure)
              }}
              onNeedsChange={needs => {
                protectedChangesVersion.current += 1
                skipNextCloudPush.current = false
                setPositionNeeds(needs)
              }}
              onBack={() => setActive('Dashboard')}
            />
          )}

          {active === 'Statystyki sezonu' && (
            <section className="panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                <div>
                  <h2>📈 Statystyki sezonu</h2>
                  <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
                    Mecze, minuty, bramki, asysty, czyste konta i punkty (bramki + asysty).
                  </p>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={seasonShowPlayersWithoutAppearances}
                    onChange={e => setSeasonShowPlayersWithoutAppearances(e.target.checked)}
                  />
                  Pokaż zawodników bez występów
                </label>
              </div>

              <div className="subtabs-bar" style={{ marginBottom: 14 }}>
                {([
                  { key: 'all', label: 'Wszystkie' },
                  { key: 'league', label: 'Liga' },
                  { key: 'friendly', label: 'Sparingi' }
                ] as const).map(filter => (
                  <button
                    key={filter.key}
                    type="button"
                    className={`subtab-btn ${seasonMatchFilter === filter.key ? 'active' : ''}`}
                    onClick={() => setSeasonMatchFilter(filter.key)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              {renderSeasonStatsTable(
                'points',
                seasonShowPlayersWithoutAppearances,
                seasonMatchFilter,
                true
              )}
            </section>
          )}

          {active === 'Cele zawodników' && (
            <section className="panel">
              <div style={{ marginBottom: 14 }}>
                <h2>🎯 Cele zawodników na sezon</h2>
                <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
                  Postępy liczone automatycznie na podstawie rozegranych meczów.
                </p>
              </div>
              <div className="season-goal-overview">
                <div><strong>{seasonGoalsWithProgress.length}</strong><span>Zawodnicy z celami</span></div>
                <div><strong>{seasonGoalsWithProgress.length - seasonGoalsCompletedCount}</strong><span>W trakcie</span></div>
                <div><strong>{seasonGoalsCompletedCount}</strong><span>Wszystkie cele osiągnięte</span></div>
              </div>
              {seasonGoalsWithProgress.length === 0 ? (
                <div className="empty-state">Zawodnicy nie zapisali jeszcze celów sezonowych.</div>
              ) : (
                <>
                  <div className="season-goal-controls">
                    <label className="season-goal-search">
                      <span className="muted">Szukaj zawodnika</span>
                      <input
                        className="field"
                        type="search"
                        value={seasonGoalSearch}
                        onChange={e => setSeasonGoalSearch(e.target.value)}
                        placeholder="Wpisz imię lub nazwisko"
                      />
                    </label>
                    <label className="season-goal-position">
                      <span className="muted">Pozycja</span>
                      <select
                        className="field"
                        value={seasonGoalPositionFilter}
                        onChange={e => setSeasonGoalPositionFilter(e.target.value as PositionFilter)}
                      >
                        {(['Wszyscy', ...positions] as PositionFilter[]).map(position => (
                          <option key={position} value={position}>{position}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="season-goal-filters" role="group" aria-label="Filtr realizacji celów">
                    {([
                      { key: 'all', label: 'Wszyscy', count: seasonGoalsWithProgress.length },
                      {
                        key: 'in-progress',
                        label: 'W trakcie',
                        count: seasonGoalsWithProgress.length - seasonGoalsCompletedCount
                      },
                      { key: 'completed', label: 'Zrealizowane', count: seasonGoalsCompletedCount }
                    ] as const).map(filter => (
                      <button
                        key={filter.key}
                        type="button"
                        className={`season-goal-filter ${seasonGoalStatusFilter === filter.key ? 'selected' : ''}`}
                        aria-pressed={seasonGoalStatusFilter === filter.key}
                        onClick={() => setSeasonGoalStatusFilter(filter.key)}
                      >
                        {filter.label} <span>{filter.count}</span>
                      </button>
                    ))}
                  </div>
                  {visibleSeasonGoalsWithProgress.length === 0 ? (
                    <div className="empty-state">Nie znaleziono zawodników dla wybranych filtrów.</div>
                  ) : (
                    <div className="season-goal-list">
                      {visibleSeasonGoalsWithProgress.map(({ athlete, progress }) => {
                        const completed = progress.filter(item => item.remaining === 0).length
                        const overallProgress = Math.round(
                          progress.reduce((sum, item) => sum + item.percentage, 0) / progress.length
                        )
                        const allCompleted = completed === progress.length

                        return (
                          <details key={athlete.id} className="season-goal-row">
                            <summary>
                              <div className="season-goal-row-identity">
                                <strong>{athlete.name}</strong>
                                <span>{athlete.position}</span>
                              </div>
                              <div className="season-goal-row-status">
                                <span className={`season-goal-status ${allCompleted ? 'completed' : ''}`}>
                                  {allCompleted ? 'Zrealizowane' : `${completed}/${progress.length} celów`}
                                </span>
                                <div className="season-goal-overall-progress">
                                  <div><span style={{ width: `${overallProgress}%` }} /></div>
                                  <strong>{overallProgress}%</strong>
                                </div>
                              </div>
                            </summary>
                            <div className="season-goal-metrics">
                              {progress.map(item => (
                                <div key={item.key} className="season-goal-metric">
                                  <div className="season-goal-metric-heading">
                                    <strong>{item.icon} {item.label}</strong>
                                    <span>{item.current} / {item.target}</span>
                                  </div>
                                  <div
                                    role="progressbar"
                                    aria-label={`${item.label}: ${athlete.name}`}
                                    aria-valuemin={0}
                                    aria-valuemax={item.target}
                                    aria-valuenow={Math.min(item.current, item.target)}
                                    className="season-goal-progress"
                                  >
                                    <div
                                      className={item.remaining === 0 ? 'completed' : ''}
                                      style={{ width: `${item.percentage}%` }}
                                    />
                                  </div>
                                  <div className={`season-goal-remaining ${item.remaining === 0 ? 'completed' : ''}`}>
                                    {item.remaining === 0
                                      ? 'Cel osiągnięty!'
                                      : `Brakuje ${item.remaining} ${item.noun} do celu`}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </details>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {active === 'Forma zawodników' && (
            <>
              <div className="subtabs-bar">
                {([
                  { key: 'week', label: 'Ocena tygodnia' },
                  { key: 'ranking', label: 'Ranking' },
                  { key: 'history', label: 'Historia' }
                ] as const).map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`subtab-btn ${formSubTab === tab.key ? 'active' : ''}`}
                    onClick={() => {
                      setFormSubTab(tab.key)
                      setRatingModalAthleteId(null)
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {formSubTab === 'ranking' && (
                <>
              <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h2>📜 Mecz źródłowy dla „Formy z poprzedniej rundy”</h2>
                    <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
                      System wylicza osobny wskaźnik <strong>Formy z poprzedniej rundy</strong> (skala 0–100 pkt, baza 50 pkt) bezpośrednio z zapisanego w bazie meczu zbiorczego.
                    </p>
                  </div>
                  {matches.length > 0 && (
                    <div style={{ minWidth: 280 }}>
                      <select
                        className="field"
                        style={{ marginTop: 0 }}
                        value={resolvedPrevRoundMatch ? String(resolvedPrevRoundMatch.id) : ''}
                        onChange={e => {
                          setPrevRoundMatchId(e.target.value)
                          showToast('Ustawienie poprzedniej rundy zostało zapisane.')
                        }}
                      >
                        {matches.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.date} — vs {m.opponent} ({m.result})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </section>

              <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h2>🏆 Forma Ogólna, Ostatni Tydzień i Poprzednia Runda</h2>
                    <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
                      Ty widzisz dokładne punkty (<strong>0–100 pkt</strong>), a zawodnik w swoim panelu widzi wyłącznie opisową etykietę (<strong>🔥 Znakomita</strong>, <strong>🟢 Dobra</strong>, <strong>🟡 Neutralna</strong>, <strong>🔴 Słabsza</strong>).
                    </p>
                  </div>
                  {overallGroupAverage !== null && (
                    <span className="metric-pill-green">
                      Średnia ogólna grupy: {overallGroupAverage} pkt
                    </span>
                  )}
                </div>

                {positionFilteredOverallRatingRows.length === 0 ? (
                  <div className="empty-state">
                    Brak zapisanych ocen tygodniowych ani meczu z poprzedniej rundy.<br />
                    Zapisz pierwszy tydzień poniżej, aby wygenerować Formę zawodników.
                  </div>
                ) : (
                  <div className="test-card" style={{ padding: '14px 18px', marginTop: 16 }}>
                    <div className="table-scroll">
                      <div className="overall-table-inner">
                        <div className="overall-rank-header">
                          <div>MIEJSCE</div>
                          <div>ZAWODNIK</div>
                          <div className="num-col">FORMA OGÓLNA</div>
                          <div className="num-col">OSTATNI TYG.</div>
                          <div className="num-col">📜 POPRZ. RUNDA</div>
                          <div className="num-col">DO ŚR. GRUPY</div>
                          <div className="num-col">FREKWENCJA</div>
                          <div className="num-col">REKORD</div>
                        </div>

                        {positionFilteredOverallRatingRows.map(row => {
                          const statusInfo = getFormStatusInfo(row.overallRating)
                          const prevStatusInfo =
                            row.prevRoundScore !== null ? getFormStatusInfo(row.prevRoundScore) : null
                          const diffToGroup =
                            overallGroupAverage !== null
                              ? Math.round(row.overallRating - overallGroupAverage)
                              : 0

                          return (
                            <div className="overall-rank-row" key={row.athleteId}>
                              <div className="ranking-place">{row.place}.</div>
                              <div className="ranking-athlete">
                                <div style={{ color: '#ffffff' }}>{row.athleteName}</div>
                                <div className="small-label" style={{ fontSize: 11, marginTop: 2 }}>{row.position}</div>
                              </div>
                              <div className="num-col">
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '4px 10px',
                                    borderRadius: 8,
                                    background: statusInfo.bg,
                                    border: `1px solid ${statusInfo.border}`,
                                    color: statusInfo.color,
                                    fontWeight: 900,
                                    fontSize: 14
                                  }}
                                >
                                  {row.overallRating} pkt
                                </span>
                                <div style={{ fontSize: 10, color: statusInfo.color, marginTop: 2 }}>
                                  {statusInfo.emoji} {statusInfo.label}
                                </div>
                              </div>
                              <div className="num-col" style={{ fontWeight: 800, color: '#fcd34d' }}>
                                {row.lastWeekRating !== null ? `${row.lastWeekRating} pkt` : '—'}
                              </div>
                              <div className="num-col">
                                {row.prevRoundScore !== null && prevStatusInfo ? (
                                  <div>
                                    <strong style={{ color: prevStatusInfo.color }}>
                                      {row.prevRoundScore} pkt
                                    </strong>
                                    <div style={{ fontSize: 10, color: prevStatusInfo.color }}>
                                      {prevStatusInfo.emoji} {prevStatusInfo.label}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="muted">—</span>
                                )}
                              </div>
                              <div
                                className="num-col"
                                style={{
                                  fontWeight: 700,
                                  fontSize: 12,
                                  color: diffToGroup >= 0 ? '#86efac' : '#fcd34d'
                                }}
                              >
                                {diffToGroup >= 0 ? `+${diffToGroup} pkt` : `${diffToGroup} pkt`}
                              </div>
                              <div className="num-col" style={{ fontSize: 12 }}>
                                <strong>{row.totalAttended}/{row.totalPlanned}</strong>{' '}
                                <span className="muted">({row.attendancePct}%)</span>
                              </div>
                              <div className="num-col ranking-value">{row.bestRating} pkt</div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>
                </>
              )}

              {formSubTab === 'week' && (
              <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0 }}>⭐ Podsumowanie Tygodnia Treningowego (0–100 pkt)</h2>
                    {effectiveWinterMode && (
                      <span className="winter-pill">❄️ Tryb okresu bez meczów (wagi treningowe +)</span>
                    )}
                  </div>
                  {weekTrainingSessionsCount > 0 && (
                    <span className="auto-pill">
                      ⚡ Wykryto automatycznie {weekTrainingSessionsCount} trening(i) w tym tygodniu
                    </span>
                  )}
                </div>

                <div className="test-grid">
                  <label>
                    <span className="muted">Początek tygodnia (Poniedziałek)</span>
                    <input
                      className="field"
                      type="date"
                      value={weekStartInput}
                      onChange={e => {
                        setWeekStartInput(e.target.value)
                        setWeekManualPlannedSessions(null)
                        setWeekForceWinterMode(null)
                        setWeekDraftAttended({})
                        setWeekDraftLateCount({})
                        setWeekDraftWinsCount({})
                        setWeekDraftEngagementScore({})
                      }}
                    />
                  </label>
                  <label>
                    <span className="muted">Koniec tygodnia (Niedziela)</span>
                    <input
                      className="field"
                      type="date"
                      value={weekEndInput}
                      onChange={e => {
                        setWeekEndInput(e.target.value)
                        setWeekManualPlannedSessions(null)
                        setWeekForceWinterMode(null)
                        setWeekDraftAttended({})
                        setWeekDraftLateCount({})
                        setWeekDraftWinsCount({})
                        setWeekDraftEngagementScore({})
                      }}
                    />
                  </label>
                  <label>
                    <span className="muted">
                      Planowane treningi {weekTrainingSessionsCount > 0 && weekManualPlannedSessions === null ? '(auto z Treningów)' : '(domyślnie 1)'}
                    </span>
                    <input
                      className="field"
                      type="number"
                      min="1"
                      max="14"
                      value={effectiveWeekPlannedSessions}
                      onChange={e => {
                        const val = Math.max(1, Math.min(14, Math.floor(Number(e.target.value) || 1)))
                        setWeekManualPlannedSessions(val)
                      }}
                    />
                  </label>
                  <label>
                    <span className="muted">Tryb punktacji tygodnia</span>
                    <select
                      className="field"
                      value={
                        weekForceWinterMode === null
                          ? 'auto'
                          : weekForceWinterMode
                            ? 'winter'
                            : 'season'
                      }
                      onChange={e => {
                        if (e.target.value === 'auto') setWeekForceWinterMode(null)
                        else if (e.target.value === 'winter') setWeekForceWinterMode(true)
                        else setWeekForceWinterMode(false)
                      }}
                    >
                      <option value="auto">
                        Automatyczny ({weekCompletedMatchesCount === 0 ? '❄️ Bez meczu' : '⚽ Meczowy'})
                      </option>
                      <option value="winter">❄️ Okres zimowy / bez meczów (wyższa waga treningu)</option>
                      <option value="season">⚽ Sezon meczowy (standardowe wagi)</option>
                    </select>
                  </label>
                </div>

                <label style={{ display: 'block', marginTop: 14 }}>
                  <span className="muted">Nazwa mikrocyklu (opcjonalnie)</span>
                  <input
                    className="field"
                    value={weekLabelInput}
                    onChange={e => setWeekLabelInput(e.target.value)}
                    placeholder="Np. Tydzień 12 – Okres przygotowawczy"
                  />
                </label>

                {athletes.length > 0 && (
                  <div style={{
                    marginTop: 16,
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: '#0c0a09',
                    border: '1px solid #2e2521',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10
                  }}>
                    <span className="small-label" style={{ fontWeight: 700 }}>
                      Szybka korekta obecności dla całej grupy:
                    </span>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="secondary"
                        style={{ padding: '7px 12px', fontSize: 12 }}
                        onClick={() => incrementAllAthletesAttendance(1)}
                      >
                        +1 trening dla wszystkich
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        style={{ padding: '7px 12px', fontSize: 12 }}
                        onClick={() => incrementAllAthletesAttendance(-1)}
                      >
                        -1 trening dla wszystkich
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        style={{ padding: '7px 12px', fontSize: 12, color: '#86efac' }}
                        onClick={setAllAthletesFullAttendance}
                      >
                        ✓ Wszyscy {effectiveWeekPlannedSessions}/{effectiveWeekPlannedSessions}
                      </button>
                    </div>
                  </div>
                )}

                {athletes.length === 0 ? (
                  <div className="empty-state">
                    Dodaj najpierw zawodników w zakładce <strong>Zawodnicy</strong>.
                  </div>
                ) : (
                  <div style={{ marginTop: 20 }}>
                    {displayAthletesByPosition.map(athlete => {
                      const autoInfo = getAutoTrainingWeekStats(athlete.id, weekStartInput, weekEndInput)
                      const calc = calculateLiveWeeklyRating(
                        athlete,
                        weekStartInput,
                        weekEndInput
                      )
                      const shownScore = calc.displayRating ?? calc.finalRating
                      const statusInfo = getFormStatusInfo(shownScore)
                      const aboveAvg =
                        liveGroupAverage !== null && shownScore >= liveGroupAverage
                      const attRatioPct = Math.round(
                        (calc.attendedSessions / Math.max(1, calc.plannedSessions)) * 100
                      )

                      return (
                        <div key={athlete.id}>
                          <div className="test-card" style={{ padding: '8px 12px', marginBottom: 6 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 180 }}>
                                <strong style={{ color: '#ffffff' }}>{athlete.name}</strong>
                                <span className="small-label">{athlete.position}</span>
                                <span
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: 7,
                                    background: statusInfo.bg,
                                    border: `1px solid ${statusInfo.border}`,
                                    color: statusInfo.color,
                                    fontWeight: 800,
                                    fontSize: 12
                                  }}
                                >
                                  {shownScore} pkt
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                <span className="small-label">
                                  Treningi {calc.attendedSessions}/{calc.plannedSessions}
                                </span>
                                <button
                                  type="button"
                                  className="stepper-btn"
                                  aria-label={`Odejmij trening obecności: ${athlete.name}`}
                                  onClick={() => setAthleteAttendedSessions(athlete.id, calc.attendedSessions - 1)}
                                >
                                  −
                                </button>
                                <button
                                  type="button"
                                  className="stepper-btn"
                                  aria-label={`Dodaj trening obecności: ${athlete.name}`}
                                  onClick={() => setAthleteAttendedSessions(athlete.id, calc.attendedSessions + 1)}
                                >
                                  +
                                </button>
                                <button
                                  type="button"
                                  className="secondary"
                                  style={{ padding: '6px 10px', fontSize: 12 }}
                                  onClick={() => setRatingModalAthleteId(athlete.id)}
                                >
                                  Ocena
                                </button>
                              </div>
                            </div>
                          </div>
                          {ratingModalAthleteId === athlete.id && (
                            <div
                              className="player-modal-overlay"
                              onClick={() => setRatingModalAthleteId(null)}
                            >
                              <div
                                className="player-modal-card"
                                style={{ maxWidth: 1100 }}
                                onClick={e => e.stopPropagation()}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                                  <h2 style={{ margin: 0 }}>Ocena tygodnia — {athlete.name}</h2>
                                  <button
                                    type="button"
                                    className="secondary"
                                    style={{ padding: '6px 10px', fontSize: 12 }}
                                    onClick={() => setRatingModalAthleteId(null)}
                                  >
                                    Zamknij
                                  </button>
                                </div>
                          <div className="test-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                            <div style={{ flex: 1, minWidth: 260 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: 16, color: '#ffffff' }}>{athlete.name}</strong>
                                <span className="small-label">({athlete.position} • PIN: <strong style={{ color: '#f97316' }}>{athlete.pin}</strong>)</span>
                                {autoInfo.hasAutoData && (
                                  <span className="auto-pill">
                                    ⚡ Auto z treningów: {autoInfo.autoAttended}/{autoInfo.autoPlanned}
                                    {autoInfo.autoAvgCoachEngagement !== null ? ` • Zaang. ${autoInfo.autoAvgCoachEngagement}/10` : ''}
                                  </span>
                                )}
                                {(calc.trainingWinsCount ?? 0) > 0 && (
                                  <span className="crown-pill">
                                    👑 Wygrana treningu: {calc.trainingWinsCount}× (+{calc.trainingWinsPts} pkt)
                                  </span>
                                )}
                                {(calc.lateCount ?? 0) > 0 && (
                                  <span className="late-pill">
                                    ⏰ Spóźnienia: {calc.lateCount} ({calc.latePenaltyPts} pkt)
                                  </span>
                                )}
                              </div>

                              <div style={{ marginTop: 8, fontSize: 11, color: '#a1a1aa', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                <span>Baza: <strong style={{ color: '#ffffff' }}>50</strong></span>
                                <span>Trening: <strong style={{ color: calc.breakdown.attendancePts >= 0 ? '#86efac' : '#fca5a5' }}>{calc.breakdown.attendancePts >= 0 ? `+${calc.breakdown.attendancePts}` : calc.breakdown.attendancePts}</strong></span>
                                {(calc.breakdown.winPts ?? 0) > 0 && (
                                  <span>Wygrane 👑: <strong style={{ color: '#fde68a' }}>+{calc.breakdown.winPts}</strong></span>
                                )}
                                {calc.breakdown.matchPts > 0 && (
                                  <span>Mecze: <strong style={{ color: '#fdba74' }}>+{calc.breakdown.matchPts}</strong></span>
                                )}
                                {calc.breakdown.challengePts > 0 && (
                                  <span>Wyzwania: <strong style={{ color: '#fdba74' }}>+{calc.breakdown.challengePts}</strong></span>
                                )}
                                <span>Jakość/Zaang.: <strong style={{ color: calc.breakdown.surveyPts >= 0 ? '#86efac' : '#fca5a5' }}>{calc.breakdown.surveyPts >= 0 ? `+${calc.breakdown.surveyPts}` : calc.breakdown.surveyPts}</strong></span>
                              </div>

                              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                                <div>
                                  <div className="small-label">
                                    Obecność na treningach w tym tygodniu:{' '}
                                    <strong style={{ color: '#ffffff' }}>
                                      {calc.attendedSessions} / {calc.plannedSessions} ({attRatioPct}%)
                                    </strong>
                                  </div>
                                  <div className="att-stepper-bar">
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      onClick={() =>
                                        setAthleteAttendedSessions(athlete.id, calc.attendedSessions - 1)
                                      }
                                    >
                                      −
                                    </button>

                                    {Array.from({ length: calc.plannedSessions + 1 }, (_, i) => i).map(
                                      stepVal => {
                                        const isSelected = calc.attendedSessions === stepVal
                                        let chipClass = 'att-pill-chip'
                                        if (isSelected) {
                                          if (stepVal === calc.plannedSessions) chipClass += ' selected-full'
                                          else if (stepVal === 0) chipClass += ' selected-zero'
                                          else chipClass += ' selected-partial'
                                        }
                                        return (
                                          <button
                                            key={stepVal}
                                            type="button"
                                            className={chipClass}
                                            onClick={() => setAthleteAttendedSessions(athlete.id, stepVal)}
                                          >
                                            {stepVal}/{calc.plannedSessions}
                                          </button>
                                        )
                                      }
                                    )}

                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      onClick={() =>
                                        setAthleteAttendedSessions(athlete.id, calc.attendedSessions + 1)
                                      }
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <div className="small-label">
                                    👑 Wygrane treningi (+{effectiveWinterMode ? 5 : 4} pkt):
                                  </div>
                                  <div className="att-stepper-bar">
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      onClick={() =>
                                        setWeekDraftWinsCount(prev => ({
                                          ...prev,
                                          [athlete.id]: Math.max(0, (calc.trainingWinsCount ?? 0) - 1)
                                        }))
                                      }
                                    >
                                      −
                                    </button>
                                    <strong style={{ minWidth: 28, textAlign: 'center', color: (calc.trainingWinsCount ?? 0) > 0 ? '#fde68a' : '#a1a1aa' }}>
                                      {calc.trainingWinsCount ?? 0}
                                    </strong>
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      onClick={() =>
                                        setWeekDraftWinsCount(prev => ({
                                          ...prev,
                                          [athlete.id]: Math.min(calc.attendedSessions, (calc.trainingWinsCount ?? 0) + 1)
                                        }))
                                      }
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <div className="small-label">
                                    ⏰ Spóźnienia (-{latePenaltyPerSession} pkt):
                                  </div>
                                  <div className="att-stepper-bar">
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      onClick={() =>
                                        setWeekDraftLateCount(prev => ({
                                          ...prev,
                                          [athlete.id]: Math.max(0, (calc.lateCount ?? 0) - 1)
                                        }))
                                      }
                                    >
                                      −
                                    </button>
                                    <strong style={{ minWidth: 28, textAlign: 'center', color: (calc.lateCount ?? 0) > 0 ? '#fcd34d' : '#a1a1aa' }}>
                                      {calc.lateCount ?? 0}
                                    </strong>
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      onClick={() =>
                                        setWeekDraftLateCount(prev => ({
                                          ...prev,
                                          [athlete.id]: Math.min(calc.attendedSessions, (calc.lateCount ?? 0) + 1)
                                        }))
                                      }
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              </div>

                              <div className="test-grid" style={{ marginTop: 14 }}>
                                <div className="training-part-box" style={{ padding: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                    <span className="muted">⚽ Gra w tygodniu (1–10):</span>
                                    <strong style={{ color: '#f97316' }}>{calc.gameScore}/10</strong>
                                  </div>
                                  <input
                                    className="range-input"
                                    type="range"
                                    min="1"
                                    max="10"
                                    step="1"
                                    value={calc.gameScore}
                                    onChange={e =>
                                      setWeekDraftGameScore(prev => ({
                                        ...prev,
                                        [athlete.id]: Number(e.target.value)
                                      }))
                                    }
                                  />
                                </div>

                                <div className="training-part-box" style={{ padding: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                    <span className="muted">
                                      🔥 Zaangażowanie tr. {autoInfo.autoAvgCoachEngagement !== null && weekDraftEngagementScore[athlete.id] === undefined ? '(auto)' : ''}:
                                    </span>
                                    <strong style={{ color: '#ffffff' }}>{calc.engagementScore}/10</strong>
                                  </div>
                                  <input
                                    className="range-input"
                                    type="range"
                                    min="1"
                                    max="10"
                                    step="1"
                                    value={calc.engagementScore}
                                    onChange={e =>
                                      setWeekDraftEngagementScore(prev => ({
                                        ...prev,
                                        [athlete.id]: Number(e.target.value)
                                      }))
                                    }
                                  />
                                </div>

                                <div className="training-part-box" style={{ padding: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                    <span className="muted">✦ Bonus ekstra (0–15 pkt):</span>
                                    <strong style={{ color: '#e879f9' }}>
                                      +{weekDraftBeyondBonus[athlete.id] ?? 0} pkt
                                    </strong>
                                  </div>
                                  <input
                                    className="range-input"
                                    type="range"
                                    min="0"
                                    max="15"
                                    step="1"
                                    value={weekDraftBeyondBonus[athlete.id] ?? 0}
                                    onChange={e =>
                                      setWeekDraftBeyondBonus(prev => ({
                                        ...prev,
                                        [athlete.id]: Number(e.target.value)
                                      }))
                                    }
                                  />
                                </div>

                                <div className="training-part-box" style={{ padding: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                    <span className="muted">Korekta trenera (-15 do +15):</span>
                                    <strong style={{ color: '#fdba74' }}>
                                      {calc.coachAdjustment >= 0
                                        ? `+${calc.coachAdjustment} pkt`
                                        : `${calc.coachAdjustment} pkt`}
                                    </strong>
                                  </div>
                                  <input
                                    className="range-input"
                                    type="range"
                                    min="-15"
                                    max="15"
                                    step="1"
                                    value={calc.coachAdjustment}
                                    onChange={e =>
                                      setWeekDraftCoachAdj(prev => ({
                                        ...prev,
                                        [athlete.id]: Number(e.target.value)
                                      }))
                                    }
                                  />
                                </div>
                              </div>

                              <label style={{ display: 'block', marginTop: 12 }}>
                                <span style={{ fontSize: 12, color: '#fdba74', fontWeight: 700 }}>
                                  💬 Komentarz za cały tydzień dla {athlete.name} (widoczny dla gracza):
                                </span>
                                <input
                                  className="field"
                                  style={{ marginTop: 6, padding: '10px 12px', fontSize: 13 }}
                                  value={weekDraftFeedback[athlete.id] ?? ''}
                                  onChange={e =>
                                    setWeekDraftFeedback(prev => ({
                                      ...prev,
                                      [athlete.id]: e.target.value
                                    }))
                                  }
                                  placeholder={`Podsumowanie tygodnia dla ${athlete.name}...`}
                                />
                              </label>
                            </div>

                            <div style={{ textAlign: 'right', minWidth: 145 }}>
                              <div
                                style={{
                                  display: 'inline-block',
                                  padding: '10px 16px',
                                  borderRadius: 12,
                                  background: statusInfo.bg,
                                  border: `1px solid ${statusInfo.border}`,
                                  color: statusInfo.color,
                                  fontWeight: 900,
                                  fontSize: 22
                                }}
                              >
                                {shownScore} pkt
                              </div>
                              <div style={{ fontSize: 11, fontWeight: 800, color: statusInfo.color, marginTop: 6 }}>
                                {statusInfo.upperLabel}
                              </div>
                              <div style={{ fontSize: 10, color: '#71717a', marginTop: 2 }}>
                                (Gracz widzi tylko opis)
                              </div>
                              {liveGroupAverage !== null && (
                                <div style={{ fontSize: 11, color: aboveAvg ? '#86efac' : '#a1a1aa', marginTop: 4 }}>
                                  {aboveAvg ? '▲ Powyżej śr. grupy' : '▼ Poniżej śr. grupy'}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}

                    <div style={{ marginTop: 22, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <button className="primary" onClick={saveWeeklyRatingRecord}>
                        ✓ Zapisz stan tygodnia i zaktualizuj Formę Ogólną
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => openPlayerPortal('rating')}
                      >
                        📱 Podgląd widoku zawodnika
                      </button>
                    </div>
                  </div>
                )}
              </section>

              )}
              {formSubTab === 'history' && (
              <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <h2>📊 Historia Formy Tygodniowej</h2>
                  <span className="muted">{weeklyRatings.length} zapisanych tygodni</span>
                </div>

                {weeklyRatings.length === 0 ? (
                  <div className="empty-state">
                    Nie zapisano jeszcze żadnego tygodnia.<br />
                    Uzupełnij dane powyżej i kliknij <strong>Zapisz stan tygodnia</strong>.
                  </div>
                ) : weeklyRatings.map(record => {
                  const sortedEntries = [...record.entries].sort(
                    (a, b) =>
                      normalizeFormScore(b.displayRating ?? b.finalRating) -
                      normalizeFormScore(a.displayRating ?? a.finalRating)
                  )
                  const visibleEntries =
                    athletePositionFilter === 'Wszyscy'
                      ? sortedEntries
                      : sortedEntries.filter(entry =>
                          athletes.find(athlete => athlete.id === entry.athleteId)?.position ===
                          athletePositionFilter
                        )
                  const normGroupAvg = normalizeFormScore(record.groupAverage)

                  return (
                    <details className="test-card" key={record.id}>
                      <summary style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                        <div>
                          <span className="small-label">
                            {record.weekStart} – {record.weekEnd} • Planowane treningi: <strong>{record.plannedSessions}</strong>
                          </span>
                          <strong style={{ display: 'block', marginTop: 4, color: '#ffffff' }}>{record.label}</strong>
                          <span style={{ display: 'block', fontSize: 13, color: '#f97316', fontWeight: 700, marginTop: 3 }}>
                            ⭐ Średnia grupy: {normGroupAvg} pkt
                          </span>
                        </div>
                        <span className="small-label">Rozwiń historię</span>
                      </summary>

                      <div style={{ marginTop: 14 }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginBottom: 12 }}>
                          <button
                            className="secondary"
                            style={{ padding: '7px 12px', fontSize: 12 }}
                            onClick={() => loadWeekIntoDraft(record)}
                          >
                            Aktualizuj tydzień
                          </button>
                          <button
                            className="danger"
                            style={{ padding: '7px 12px', fontSize: 12 }}
                            onClick={() => deleteWeeklyRatingRecord(record.id)}
                          >
                            Usuń
                          </button>
                        </div>

                      <div className="table-scroll">
                        <div className="ranking-table-inner">
                          <div className="ranking-header">
                            <div>MIEJSCE</div>
                            <div>ZAWODNIK (TRENINGI)</div>
                            <div>FORMA TYG.</div>
                            <div>DO ŚR. GRUPY</div>
                          </div>

                          {visibleEntries.length === 0 ? (
                            <div className="empty-state">
                              Brak zawodników na wybranej pozycji w tym tygodniu.
                            </div>
                          ) : visibleEntries.map((en, idx) => {
                            const ath = athletes.find(a => a.id === en.athleteId)
                            const shownScore = normalizeFormScore(en.displayRating ?? en.finalRating)
                            const diff = shownScore - normGroupAvg
                            const statusInfo = getFormStatusInfo(shownScore)

                            return (
                              <div className="ranking-row" key={en.athleteId}>
                                <div className="ranking-place">{idx + 1}.</div>
                                <div className="ranking-athlete">
                                  {ath?.name ?? 'Zawodnik'}{' '}
                                  <span className="small-label" style={{ fontWeight: 400 }}>
                                    ({en.attendedSessions}/{en.plannedSessions} tr. • Gra {en.gameScore ?? '—'}/10 • Zaang. {en.engagementScore ?? '—'}/10)
                                  </span>
                                  {(en.trainingWinsCount ?? 0) > 0 && (
                                    <span className="crown-pill" style={{ marginLeft: 6 }}>
                                      👑 {en.trainingWinsCount}× wygrana
                                    </span>
                                  )}
                                  {(en.lateCount ?? 0) > 0 && (
                                    <span className="late-pill" style={{ marginLeft: 6 }}>
                                      ⏰ {en.lateCount} spóźn. ({en.latePenaltyPts} pkt)
                                    </span>
                                  )}
                                  {en.privateFeedback && (
                                    <div className="small-label" style={{ color: '#fdba74', marginTop: 2 }}>
                                      💬 Komentarz tyg.: „{en.privateFeedback}”
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <span
                                    style={{
                                      padding: '3px 9px',
                                      borderRadius: 6,
                                      background: statusInfo.bg,
                                      border: `1px solid ${statusInfo.border}`,
                                      color: statusInfo.color,
                                      fontWeight: 800
                                    }}
                                  >
                                    {shownScore} pkt ({statusInfo.label})
                                  </span>
                                </div>
                                <div style={{ fontWeight: 700, fontSize: 12, color: diff >= 0 ? '#86efac' : '#fcd34d' }}>
                                  {diff >= 0 ? `+${diff} pkt` : `${diff} pkt`}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                    </details>
                  )
                })}
              </section>
              )}
            </>
          )}

          {active === 'Wyzwania' && (
            <>
              <section className="panel">
                <h2>🔥 Utwórz nowe wyzwanie (tylko Trener)</h2>
                <div className="test-grid">
                  <label>
                    <span className="muted">Nazwa wyzwania</span>
                    <input
                      className="field"
                      value={chTitle}
                      onChange={e => setChTitle(e.target.value)}
                      placeholder="Np. Wyzwanie przygotowawcze: Bieg na 5 km"
                    />
                  </label>

                  <label>
                    <span className="muted">Rodzaj wyzwania</span>
                    <select
                      className="field"
                      value={chMode}
                      onChange={e => setChMode(e.target.value as 'metric' | 'completion')}
                    >
                      <option value="metric">Ranking czasowy / wynikowy (np. czas biegu, dystans)</option>
                      <option value="completion">Na zaliczenie (wykonane / niewykonane)</option>
                    </select>
                  </label>

                  <label>
                    <span className="muted">Data rozpoczęcia</span>
                    <input
                      className="field"
                      type="date"
                      value={chStartDate}
                      onChange={e => setChStartDate(e.target.value)}
                    />
                  </label>

                  <label>
                    <span className="muted">Termin zakończenia</span>
                    <input
                      className="field"
                      type="date"
                      value={chEndDate}
                      onChange={e => setChEndDate(e.target.value)}
                    />
                  </label>

                  {chMode === 'metric' && (
                    <>
                      <label>
                        <span className="muted">Jednostka pomiaru</span>
                        <input
                          className="field"
                          value={chUnit}
                          onChange={e => setChUnit(e.target.value)}
                          placeholder="Np. min, sek, km"
                        />
                      </label>

                      <label>
                        <span className="muted">Kierunek rankingu</span>
                        <select
                          className="field"
                          value={chDirection}
                          onChange={e => setChDirection(e.target.value as 'higher' | 'lower')}
                        >
                          <option value="lower">Niższy wynik = 1. miejsce (np. czas biegu)</option>
                          <option value="higher">Wyższy wynik = 1. miejsce (np. km)</option>
                        </select>
                      </label>
                    </>
                  )}
                </div>

                <label style={{ display: 'block', marginTop: 16 }}>
                  <span className="muted">Zasady / opis wyzwania (opcjonalnie)</span>
                  <textarea
                    className="field"
                    rows={2}
                    value={chDescription}
                    onChange={e => setChDescription(e.target.value)}
                    placeholder="Np. Przebiegnij 5 km i wrzuć zrzut ekranu z zegarka lub Stravy."
                  />
                </label>

                <div style={{ marginTop: 16 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={chRequirePhoto}
                      onChange={e => setChRequirePhoto(e.target.checked)}
                      style={{ width: 18, height: 18, accentColor: '#ea580c' }}
                    />
                    <span style={{ fontSize: 13 }}>
                      📷 Wymagaj od zawodnika wrzucenia zdjęcia jako potwierdzenia
                    </span>
                  </label>
                </div>

                <div style={{ marginTop: 20 }}>
                  <button className="primary" onClick={createChallenge}>
                    + Opublikuj wyzwanie
                  </button>
                </div>
              </section>

              {challenges.length === 0 ? (
                <section className="panel">
                  <div className="empty-state">
                    Nie utworzyłeś jeszcze żadnego wyzwania.
                  </div>
                </section>
              ) : challenges.map(challenge => {
                const completedCount = challenge.entries.length
                const totalAthletes = athletes.length
                const completionPct = totalAthletes > 0 ? Math.round((completedCount / totalAthletes) * 100) : 0
                const rankingRows = getChallengeRankingRows(challenge)

                return (
                  <section className="panel" key={challenge.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                      <div style={{ flex: 1, minWidth: 250 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 800,
                              background: challenge.active ? '#13362b' : '#221d1b',
                              color: challenge.active ? '#86efac' : '#a1a1aa'
                            }}
                          >
                            {challenge.active ? 'AKTYWNE' : 'ZAKOŃCZONE'}
                          </span>
                          <span className="small-label">{challenge.startDate} – {challenge.endDate}</span>
                          {challenge.requirePhoto && (
                            <span className="badge" style={{ marginTop: 0 }}>📷 Wymagane zdjęcie</span>
                          )}
                        </div>

                        <h2 style={{ margin: '8px 0 6px' }}>{challenge.title}</h2>
                        {challenge.description && (
                          <p className="muted" style={{ fontSize: 13, margin: '0 0 12px', lineHeight: 1.6 }}>
                            {challenge.description}
                          </p>
                        )}

                        <div style={{ maxWidth: 420 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span className="muted">Udział drużyny:</span>
                            <strong>{completedCount} / {totalAthletes} ({completionPct}%)</strong>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${completionPct}%`, background: '#f97316' }}
                            />
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <button
                          className="primary"
                          style={{ padding: '9px 13px', fontSize: 12 }}
                          onClick={() => openPlayerPortal('challenge', challenge.id)}
                        >
                          📱 Otwórz dla zawodnika
                        </button>
                        <button
                          className="secondary"
                          style={{ padding: '8px 13px', fontSize: 12 }}
                          onClick={() => copyChallengeLink(challenge.id)}
                        >
                          🔗 Kopiuj link wyzwania
                        </button>
                        <button
                          className="secondary"
                          style={{ padding: '8px 13px', fontSize: 12 }}
                          onClick={() => toggleChallengeActive(challenge.id)}
                        >
                          {challenge.active ? 'Zakończ wyzwanie' : 'Wznów wyzwanie'}
                        </button>
                        <button
                          className="danger"
                          style={{ padding: '8px 13px', fontSize: 12 }}
                          onClick={() => deleteChallenge(challenge.id)}
                        >
                          Usuń
                        </button>
                      </div>
                    </div>

                    {challenge.mode === 'metric' && (
                      <>
                        {renderRankingTable(
                          `🏆 Ranking wyzwania (${challenge.direction === 'lower' ? 'niższy czas = lepiej' : 'wyższy wynik = lepiej'})`,
                          rankingRows,
                          challenge.unit ?? ''
                        )}

                        {athletes.length > 0 && (
                          <div className="test-card" style={{ marginTop: 14 }}>
                            <div className="small-label" style={{ fontWeight: 700, marginBottom: 8 }}>
                              + Dodaj lub popraw wynik ręcznie (Trener):
                            </div>
                            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                              <select
                                className="field"
                                style={{ marginTop: 0, maxWidth: 240 }}
                                value={coachChEntryAthleteId[challenge.id] ?? ''}
                                onChange={e =>
                                  setCoachChEntryAthleteId(prev => ({
                                    ...prev,
                                    [challenge.id]: e.target.value
                                  }))
                                }
                              >
                                <option value="">Wybierz zawodnika...</option>
                                {positions.map(positionOption => {
                                  const athletesAtPosition = activeAthletes.filter(
                                    athlete => athlete.position === positionOption
                                  )

                                  return athletesAtPosition.length > 0 ? (
                                    <optgroup key={positionOption} label={positionOption}>
                                      {athletesAtPosition.map(athlete => (
                                        <option key={athlete.id} value={athlete.id}>
                                          {athlete.name}
                                        </option>
                                      ))}
                                    </optgroup>
                                  ) : null
                                })}
                              </select>
                              <input
                                className="field"
                                type="number"
                                step="any"
                                style={{ marginTop: 0, maxWidth: 160 }}
                                placeholder={`Wynik (${challenge.unit})`}
                                value={coachChEntryValue[challenge.id] ?? ''}
                                onChange={e =>
                                  setCoachChEntryValue(prev => ({
                                    ...prev,
                                    [challenge.id]: e.target.value
                                  }))
                                }
                              />
                              <button
                                type="button"
                                className="secondary"
                                onClick={() => saveCoachChallengeEntry(challenge)}
                              >
                                Zapisz wynik
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {challenge.mode === 'completion' && (
                      <div className="test-card" style={{ marginTop: 16 }}>
                        <h3 style={{ marginTop: 0, fontSize: 15 }}>Status wykonania w drużynie</h3>
                        {athletes.length === 0 ? (
                          <div className="empty-state">Dodaj zawodników w zakładce Zawodnicy.</div>
                        ) : displayAthletesByPosition.map(athlete => {
                          const entry = challenge.entries.find(e => e.athleteId === athlete.id)
                          const done = Boolean(entry)

                          return (
                            <div className="athlete-row" key={athlete.id} style={{ padding: '12px 0' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                                <input
                                  type="checkbox"
                                  checked={done}
                                  onChange={() => toggleCompletionByCoach(challenge.id, athlete.id)}
                                  style={{ width: 19, height: 19, cursor: 'pointer', accentColor: '#22c55e' }}
                                />
                                <div>
                                  <div style={{ fontWeight: 700, color: done ? '#86efac' : '#e4e4e7' }}>
                                    {athlete.name} {done && '✓'}
                                  </div>
                                  <div className="small-label">
                                    {done ? `Zaliczono (${entry?.submittedAt})` : 'Oczekuje na wykonanie'}
                                    {entry?.note && ` — „${entry.note}”`}
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                {entry?.proofImage && (
                                  <button
                                    type="button"
                                    className="secondary"
                                    style={{ padding: '6px 11px', fontSize: 12, color: '#fdba74' }}
                                    onClick={() => setPreviewImage(entry.proofImage!)}
                                  >
                                    📷 Zobacz dowód
                                  </button>
                                )}
                                {done && (
                                  <button
                                    type="button"
                                    className="danger"
                                    style={{ padding: '6px 10px', fontSize: 12 }}
                                    onClick={() => removeChallengeEntry(challenge.id, athlete.id)}
                                  >
                                    Cofnij
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </section>
                )
              })}
            </>
          )}

          {active === 'Treningi' && (
            <>
              <div className="panel" style={{ padding: '10px 14px', marginBottom: 14 }}>
                <span className="small-label">
                  {trainingNotes.length} treningów · {ratedTrainings.length} zakończonych · średnia ocena {avgTrainingRating !== null ? `${avgTrainingRating.toFixed(1)}/10` : '—'}
                </span>
              </div>

              <div className="subtabs-bar">
                <button
                  type="button"
                  className={`subtab-btn ${trainingCoachTab === 'list' ? 'active' : ''}`}
                  onClick={() => setTrainingCoachTab('list')}
                >
                  📋 Lista treningów ({trainingNotes.length})
                </button>
                <button
                  type="button"
                  className={`subtab-btn ${trainingCoachTab === 'manage' ? 'active' : ''}`}
                  onClick={() => setTrainingCoachTab('manage')}
                >
                  {editingTrainingId !== null ? '✏️ Edytuj trening' : '＋ Dodaj trening'}
                </button>
              </div>

              {trainingCoachTab === 'manage' && (
                <>
              <section className="panel">
                <h2>⚡ Zaplanuj tydzień treningowy (Generator jednostek)</h2>
                <div className="test-grid">
                  <label>
                    <span className="muted">Tydzień od (Poniedziałek)</span>
                    <input
                      className="field"
                      type="date"
                      value={batchWeekMonday}
                      onChange={e => setBatchWeekMonday(e.target.value)}
                    />
                  </label>
                  <label>
                    <span className="muted">Liczba treningów w tym tygodniu</span>
                    <input
                      className="field"
                      type="number"
                      min="1"
                      max="10"
                      value={batchTrainingsCount}
                      onChange={e =>
                        setBatchTrainingsCount(Math.max(1, Math.min(10, Math.floor(Number(e.target.value) || 1))))
                      }
                    />
                  </label>
                </div>

                <div style={{ marginTop: 18 }}>
                  <button type="button" className="primary" onClick={generateBatchWeekTrainings}>
                    ⚡ Wygeneruj {batchTrainingsCount} {batchTrainingsCount === 1 ? 'jednostkę' : batchTrainingsCount < 5 ? 'jednostki' : 'jednostek'} w tym tygodniu
                  </button>
                </div>
              </section>

              <section className="panel">
                <h2>
                  {editingTrainingId !== null
                    ? trainingStatus === 'completed'
                      ? '✓ Podsumowanie i ocena po treningu'
                      : '✏️ Edytuj zaplanowany trening / dodaj konspekt'
                    : '📝 Dodaj jednostkę treningową i konspekt dla graczy'}
                </h2>

                <div className="test-grid">
                  <label>
                    <span className="muted">Data treningu</span>
                    <input
                      className="field"
                      type="date"
                      value={trainingDate}
                      onChange={e => setTrainingDate(e.target.value)}
                    />
                  </label>
                  <label>
                    <span className="muted">Godzina (do kalendarza)</span>
                    <input
                      className="field"
                      type="time"
                      value={trainingTime}
                      onChange={e => setTrainingTime(e.target.value)}
                    />
                  </label>
                  <label>
                    <span className="muted">Nazwa / Temat treningu</span>
                    <input
                      className="field"
                      value={trainingTitle}
                      onChange={e => setTrainingTitle(e.target.value)}
                      placeholder="Np. Faza przejściowa A→O + finalizacja"
                    />
                  </label>
                  <label>
                    <span className="muted">Etap jednostki treningowej</span>
                    <select
                      className="field"
                      value={trainingStatus}
                      onChange={e => setTrainingStatus(e.target.value as 'planned' | 'completed')}
                    >
                      <option value="planned">⏳ Zaplanowany (przed treningiem — bez oceny)</option>
                      <option value="completed">✓ Zakończony (po treningu — z oceną i wygranymi 👑)</option>
                    </select>
                  </label>
                </div>

                {trainingStatus === 'completed' && (
                  <div className="winning-team-banner" style={{ marginTop: 18 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={trainingWinningEnabled}
                        onChange={e => setTrainingWinningEnabled(e.target.checked)}
                        style={{ width: 19, height: 19, accentColor: '#f59e0b' }}
                      />
                      <strong style={{ fontSize: 14, color: '#fde68a' }}>
                        🏆 Dodaj wygraną drużynę treningu (gierka / turniej treningowy • +4 pkt do formy)
                      </strong>
                    </label>

                    {trainingWinningEnabled && (
                      <div style={{ marginTop: 12 }}>
                        <input
                          className="field"
                          style={{ marginTop: 0, background: '#0c0a09' }}
                          value={trainingWinningLabel}
                          onChange={e => setTrainingWinningLabel(e.target.value)}
                          placeholder="Opcjonalna nazwa / opis zwycięskiej drużyny..."
                        />
                      </div>
                    )}
                  </div>
                )}

                {athletes.length > 0 && (
                  <div className="test-card" style={{ marginTop: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                      <div>
                        <strong style={{ fontSize: 14 }}>
                          {trainingStatus === 'completed'
                            ? '👥 Obecność, wygrani 👑, spóźnienia (⏰) i zaangażowanie (1–10)'
                            : '👥 Lista obecności / deklaracje zawodników przed treningiem'}
                        </strong>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="secondary"
                          style={{ padding: '6px 10px', fontSize: 12, color: '#86efac' }}
                          onClick={() => setAllTrainingAthletesPresent(true)}
                        >
                          ✓ Wszyscy obecni
                        </button>
                        {trainingStatus === 'completed' && (
                          <button
                            type="button"
                            className="secondary"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                            onClick={() => setAllTrainingAthletesEngagement(8)}
                          >
                            Ustaw wszystkim 8/10
                          </button>
                        )}
                        <button
                          type="button"
                          className="secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => setAllTrainingAthletesPresent(false)}
                        >
                          Odznacz wszystkich
                        </button>
                      </div>
                    </div>

                    {athletePositionFilter !== 'Wszyscy' && (
                      <div
                        className="small-label"
                        style={{
                          marginBottom: 8,
                          color: '#fcd34d',
                          lineHeight: 1.5
                        }}
                      >
                        Widok pokazuje tylko: {athletePositionFilter}. Przed zapisem wróć do „Wszyscy”, jeśli chcesz uzupełnić obecność całej kadry; przyciski zbiorcze nadal dotyczą wszystkich.
                      </div>
                    )}

                    <div className="train-att-row" style={{ color: '#a1a1aa', fontSize: 11, fontWeight: 700 }}>
                      <div style={{ textAlign: 'center' }}>OBECNY</div>
                      <div>ZAWODNIK</div>
                      <div style={{ textAlign: 'center' }}>
                        {trainingStatus === 'completed' && trainingWinningEnabled ? '👑 WYGRANA' : '—'}
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        {trainingStatus === 'completed' ? '⏰ SPÓŹN.' : 'DEKLARACJA'}
                      </div>
                      <div>
                        {trainingStatus === 'completed' ? 'ZAANGAŻOWANIE TRENERA (1–10)' : 'STATUS'}
                      </div>
                    </div>

                    {displayAthletesByPosition.map(athlete => {
                      const draft = trainingDraftAttendance[athlete.id] ?? {
                        present: false,
                        late: false,
                        winner: false,
                        coachEngagement: 8
                      }
                      const editingSess =
                        editingTrainingId !== null
                          ? trainingNotes.find(t => t.id === editingTrainingId)
                          : undefined
                      const prevRec = editingSess?.attendance?.find(
                        rec => rec.athleteId === athlete.id
                      )
                      const playerDecl = prevRec?.playerDeclared

                      return (
                        <div className="train-att-row" key={athlete.id}>
                          <div style={{ textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={draft.present}
                              onChange={e => toggleTrainingAthletePresent(athlete.id, e.target.checked)}
                              style={{ width: 19, height: 19, cursor: 'pointer', accentColor: '#ea580c' }}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13, color: draft.present ? '#ffffff' : '#71717a' }}>
                              {athlete.name}{' '}
                              {trainingStatus === 'completed' && trainingWinningEnabled && draft.winner && (
                                <span className="crown-pill" style={{ marginLeft: 6 }}>👑</span>
                              )}
                              {trainingStatus === 'completed' && draft.late && (
                                <span className="late-pill" style={{ marginLeft: 6 }}>⏰ Spóźniony</span>
                              )}
                            </div>
                            <div className="small-label">{athlete.position}</div>
                          </div>
                          <div style={{ textAlign: 'center' }}>
                            {trainingStatus === 'completed' && trainingWinningEnabled ? (
                              <input
                                type="checkbox"
                                checked={draft.winner}
                                disabled={!draft.present}
                                onChange={e => toggleTrainingAthleteWinner(athlete.id, e.target.checked)}
                                style={{
                                  width: 19,
                                  height: 19,
                                  cursor: draft.present ? 'pointer' : 'not-allowed',
                                  accentColor: '#f59e0b',
                                  opacity: draft.present ? 1 : 0.3
                                }}
                              />
                            ) : (
                              <span className="small-label">—</span>
                            )}
                          </div>
                          <div style={{ textAlign: 'center' }}>
                            {trainingStatus === 'completed' ? (
                              <input
                                type="checkbox"
                                checked={draft.late}
                                disabled={!draft.present}
                                onChange={e => toggleTrainingAthleteLate(athlete.id, e.target.checked)}
                                style={{
                                  width: 18,
                                  height: 18,
                                  cursor: draft.present ? 'pointer' : 'not-allowed',
                                  accentColor: '#f59e0b',
                                  opacity: draft.present ? 1 : 0.35
                                }}
                              />
                            ) : (
                              <span className="small-label">
                                {playerDecl === 'yes' ? '✓ Będzie' : playerDecl === 'no' ? '✕ Brak' : '—'}
                              </span>
                            )}
                          </div>
                          <div>
                            {trainingStatus === 'completed' ? (
                              draft.present ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <input
                                    className="range-input"
                                    style={{ marginTop: 0, maxWidth: 180 }}
                                    type="range"
                                    min="1"
                                    max="10"
                                    step="1"
                                    value={draft.coachEngagement}
                                    onChange={e =>
                                      setTrainingAthleteEngagement(athlete.id, Number(e.target.value))
                                    }
                                  />
                                  <strong style={{ color: '#f97316', minWidth: 42 }}>
                                    {draft.coachEngagement}/10
                                  </strong>
                                </div>
                              ) : (
                                <span className="small-label" style={{ fontStyle: 'italic' }}>
                                  Nieobecny
                                </span>
                              )
                            ) : (
                              <span className="small-label" style={{ fontStyle: 'italic' }}>
                                Ocena po treningu
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                <label style={{ display: 'block', marginTop: 16 }}>
                  <span style={{ color: '#fdba74', fontWeight: 700, fontSize: 13 }}>
                    📋 Trening opisowy / plan zajęć dla zawodników (widoczny w Strefie Zawodnika)
                  </span>
                  <textarea
                    className="field"
                    rows={3}
                    value={trainingDescriptive}
                    onChange={e => setTrainingDescriptive(e.target.value)}
                    placeholder="Wpisz opis treningu, cele jednostki, organizację gier lub wskazówki dla drużyny..."
                  />
                </label>

                <div className="training-parts-grid">
                  <label className="training-part-box">
                    <div className="training-part-label">1. Część wstępna (Rozgrzewka)</div>
                    <textarea
                      className="field"
                      rows={3}
                      value={trainingIntro}
                      onChange={e => setTrainingIntro(e.target.value)}
                      placeholder="Np. 15 min — aktywacja, gra w dziadka 5v2..."
                    />
                  </label>

                  <label className="training-part-box">
                    <div className="training-part-label">2. Część główna</div>
                    <textarea
                      className="field"
                      rows={3}
                      value={trainingMain}
                      onChange={e => setTrainingMain(e.target.value)}
                      placeholder="Np. 45 min — gra pozycyjna, finalizacja..."
                    />
                  </label>

                  <label className="training-part-box">
                    <div className="training-part-label">3. Część końcowa</div>
                    <textarea
                      className="field"
                      rows={3}
                      value={trainingClosing}
                      onChange={e => setTrainingClosing(e.target.value)}
                      placeholder="Np. 15 min — gra turniejowa na 2 bramki..."
                    />
                  </label>
                </div>

                <div className="test-card" style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <strong style={{ fontSize: 14 }}>📷 Zdjęcia konspektu / tablicy taktycznej (widoczne dla zawodników)</strong>
                    </div>
                    <label className="secondary" style={{ cursor: 'pointer', display: 'inline-block', fontSize: 13 }}>
                      + Wybierz zdjęcia konspektu
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleTrainingImagesUpload}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>

                  {trainingImages.length > 0 && (
                    <div className="training-images-grid">
                      {trainingImages.map((src, idx) => (
                        <div className="training-thumb-wrap" key={idx}>
                          <img
                            src={src}
                            alt={`Konspekt ${idx + 1}`}
                            className="training-thumb"
                            onClick={() => setPreviewImage(src)}
                          />
                          <button
                            type="button"
                            className="training-thumb-remove"
                            onClick={() => removeDraftTrainingImage(idx)}
                          >
                            ✕ Usuń
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {trainingStatus === 'completed' && (
                  <div className="test-card" style={{ marginTop: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <strong style={{ fontSize: 14 }}>Twoja ocena jakości treningu po zajęciach (1–10)</strong>
                      {(() => {
                        const styleInfo = getTrainingRatingStyle(trainingRating)
                        return (
                          <span
                            style={{
                              padding: '5px 12px',
                              borderRadius: 8,
                              background: styleInfo.bg,
                              border: `1px solid ${styleInfo.border}`,
                              color: styleInfo.color,
                              fontWeight: 800,
                              fontSize: 15
                            }}
                          >
                            {trainingRating} / 10 — {styleInfo.label}
                          </span>
                        )
                      })()}
                    </div>

                    <input
                      className="range-input"
                      type="range"
                      min="1"
                      max="10"
                      step="1"
                      value={trainingRating}
                      onChange={e => setTrainingRating(Number(e.target.value))}
                    />
                  </div>
                )}

                <label style={{ display: 'block', marginTop: 16 }}>
                  <span style={{ color: '#fdba74', fontWeight: 700, fontSize: 13 }}>
                    🔒 Twój prywatny komentarz / notatka trenera (ukryte przed zawodnikami)
                  </span>
                  <textarea
                    className="field"
                    rows={3}
                    value={trainingComment}
                    onChange={e => setTrainingComment(e.target.value)}
                    placeholder="Np. Bardzo wysoka intensywność w małych grach..."
                  />
                </label>

                <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button className="primary" onClick={() => saveTrainingNote()}>
                    {editingTrainingId !== null
                      ? '✓ Zapisz zmiany'
                      : trainingStatus === 'completed'
                        ? '✓ Zapisz zakończony trening'
                        : '+ Zapisz zaplanowany trening'}
                  </button>
                  {trainingStatus === 'planned' && (
                    <button
                      type="button"
                      className="secondary"
                      style={{ color: '#86efac', borderColor: '#21634b' }}
                      onClick={() => saveTrainingNote('completed')}
                    >
                      ✓ Zapisz od razu jako Zakończony
                    </button>
                  )}
                  {editingTrainingId !== null && (
                    <button className="secondary" onClick={resetTrainingForm}>
                      Anuluj edycję
                    </button>
                  )}
                </div>
              </section>

                </>
              )}
              {trainingCoachTab === 'list' && (
              <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <h2>📋 Zaplanowane i zakończone jednostki treningowe</h2>
                  <span className="muted">{trainingNotes.length} wpisów</span>
                </div>

                {trainingNotes.length === 0 ? (
                  <div className="empty-state">
                    Nie dodałeś jeszcze żadnego treningu.
                  </div>
                ) : trainingNotes.map(item => {
                  const isCompleted = (item.status ?? 'completed') === 'completed'
                  const ratingVal = item.rating ?? 8
                  const styleInfo = getTrainingRatingStyle(ratingVal)
                  const presentPlayers = Array.isArray(item.attendance)
                    ? item.attendance.filter(a => a.present)
                    : []
                  const winningPlayers = item.winningTeamEnabled
                    ? presentPlayers.filter(a => a.winner)
                        .map(record => athletes.find(athlete => athlete.id === record.athleteId))
                        .filter((athlete): athlete is Athlete => Boolean(athlete))
                    : []

                  return (
                    <div className="test-card" key={item.id} style={{ padding: '11px 13px', marginTop: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 260 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <input
                              type="date"
                              value={item.date}
                              onChange={e => updateTrainingInlineField(item.id, 'date', e.target.value)}
                              style={{
                                background: '#141211',
                                border: '1px solid #2e2521',
                                color: '#a1a1aa',
                                borderRadius: 6,
                                padding: '3px 7px',
                                fontSize: 12
                              }}
                            />

                            {isCompleted ? (
                              <>
                                <span className="auto-pill">✓ ZAKOŃCZONY</span>
                                <span
                                  style={{
                                    padding: '3px 10px',
                                    borderRadius: 6,
                                    background: styleInfo.bg,
                                    border: `1px solid ${styleInfo.border}`,
                                    color: styleInfo.color,
                                    fontWeight: 800,
                                    fontSize: 12
                                  }}
                                >
                                  Ocena: {ratingVal}/10
                                </span>
                              </>
                            ) : (
                              <span className="status-planned-pill">⏳ ZAPLANOWANY</span>
                            )}

                          </div>

                          <div style={{ marginTop: 6 }}>
                            <input
                              className="field"
                              style={{
                                marginTop: 0,
                                padding: '6px 9px',
                                fontSize: 14,
                                fontWeight: 700,
                                background: '#141211'
                              }}
                              value={item.title}
                              onChange={e => updateTrainingInlineField(item.id, 'title', e.target.value)}
                            />
                          </div>
                          {isCompleted && item.winningTeamEnabled && (
                            <div
                              className="winning-team-banner"
                              style={{
                                marginTop: 6,
                                padding: '9px 11px',
                                fontSize: 12,
                                lineHeight: 1.5,
                                borderColor: '#fbbf24',
                                boxShadow: '0 0 0 1px rgba(245, 158, 11, 0.18)'
                              }}
                            >
                              <strong style={{ display: 'block', fontSize: 13, color: '#fde68a' }}>
                                🏆 WYGRANA DRUŻYNA
                                {item.winningTeamLabel ? ` • ${item.winningTeamLabel}` : ''}
                              </strong>
                              <div style={{ marginTop: 4, color: '#fef3c7' }}>
                                {winningPlayers.length > 0
                                  ? `Zwycięzcy: ${winningPlayers.map(player => player.name).join(' · ')}`
                                  : 'Nie wskazano zawodników zwycięskiej drużyny.'}
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {!isCompleted && (
                            <button
                              className="primary"
                              style={{ padding: '8px 12px', fontSize: 12 }}
                              onClick={() => startEditTrainingNote(item, true)}
                            >
                              ✓ Zakończony (oceń)
                            </button>
                          )}
                          <button
                            className="secondary"
                            style={{ padding: '8px 12px', fontSize: 12 }}
                            onClick={() => startEditTrainingNote(item, false)}
                          >
                            Edytuj / Konspekt
                          </button>
                          <button
                            className="danger"
                            style={{ padding: '8px 12px', fontSize: 12 }}
                            onClick={() => deleteTrainingNote(item.id)}
                          >
                            Usuń
                          </button>
                        </div>
                      </div>

                    </div>
                  )
                })}
              </section>
              )}
            </>
          )}

          {active === 'Mecze' && (() => {
            const currentSlots = FORMATIONS[matchFormation] ?? FORMATIONS['1-4-3-3']
            const startersMapBySlot: Record<string, Athlete> = {}
            athletes.forEach(a => {
              const st = matchDraftStats[a.id]
              if (st?.played && st.role === 'starter' && st.pitchSlotId) {
                startersMapBySlot[st.pitchSlotId] = a
              }
            })

            const benchAthletes = sortAthletesByPosition(athletes.filter(
              a => matchDraftStats[a.id]?.played && matchDraftStats[a.id]?.role === 'bench'
            ))
            const availableAthletes = sortAthletesByPosition(displayAthletesByPosition.filter(
              a => !matchDraftStats[a.id]?.played
            ))

            const modalAthlete =
              matchModalAthleteId !== null
                ? athletes.find(a => a.id === matchModalAthleteId) ?? null
                : null
            const modalDraft = modalAthlete ? matchDraftStats[modalAthlete.id] : undefined

            return (
              <>
                {/* OKIENKO MODALNE PO KLIKNIĘCIU W ZAWODNIKA NA BOISKU LUB ŁAWCE (BEZ ZJEŻDŻANIA W DÓŁ) */}
                {modalAthlete && modalDraft && modalDraft.played && (
                  <div className="player-modal-overlay" onClick={() => setMatchModalAthleteId(null)}>
                    <div className="player-modal-card" onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div className="pitch-circle" style={{ width: 44, height: 44 }}>
                            {getPlayerInitials(modalAthlete.name)}
                          </div>
                          <div>
                            <div style={{ fontSize: 10, fontWeight: 800, color: '#f97316', letterSpacing: 1 }}>
                              ZADANIA I ROLA MECZOWA
                            </div>
                            <h3 style={{ margin: '2px 0', fontSize: 18 }}>
                              {modalAthlete.name}{' '}
                              <span className="small-label" style={{ fontWeight: 400 }}>
                                ({modalDraft.role === 'starter'
                                  ? `Wyjściowa 11 • ${modalDraft.pitchRoleLabel ?? ''}`
                                  : 'Ławka rezerwowych'})
                              </span>
                            </h3>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => setMatchModalAthleteId(null)}
                        >
                          ✕ Zamknij
                        </button>
                      </div>

                      {/* Przełącznik widoczności dla zawodnika */}
                      <div style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#0c0a09',
                        border: '1px solid #2e2521',
                        marginBottom: 14,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8
                      }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: modalDraft.showTacticalToPlayer ? '#86efac' : '#a1a1aa' }}>
                          <input
                            type="checkbox"
                            checked={modalDraft.showTacticalToPlayer}
                            onChange={e => updateDraftStat(modalAthlete.id, 'showTacticalToPlayer', e.target.checked)}
                            style={{ width: 17, height: 17, accentColor: '#22c55e' }}
                          />
                          <strong>
                            {modalDraft.showTacticalToPlayer ? '👁️ Widoczne dla zawodnika w jego panelu' : '🙈 Ukryte (widzi tylko Trener)'}
                          </strong>
                        </label>
                      </div>

                      {/* Polecenia taktyczne przypisane do klikniętego zawodnika */}
                      <div style={{ padding: 14, borderRadius: 12, background: '#0c0a09', border: '1px solid #2e2521' }}>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#fdba74', marginBottom: 8 }}>
                          🎯 Zadania taktyczne na ten mecz:
                        </div>

                        {modalDraft.tacticalInstructions.length === 0 ? (
                          <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                            Brak przypisanych zadań. Wpisz pierwsze polecenie taktyczne poniżej:
                          </div>
                        ) : (
                          modalDraft.tacticalInstructions.map(ins => (
                            <div className="tactical-row" key={ins.id}>
                              <span style={{ color: '#f4f4f5', flex: 1 }}>{ins.text}</span>
                              <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                <button
                                  type="button"
                                  className={`tac-btn ${ins.status === 'done' ? 'done-active' : ''}`}
                                  onClick={() =>
                                    setDraftTacticalStatus(
                                      modalAthlete.id,
                                      ins.id,
                                      ins.status === 'done' ? 'pending' : 'done'
                                    )
                                  }
                                >
                                  ➕ Zrobione
                                </button>
                                <button
                                  type="button"
                                  className={`tac-btn ${ins.status === 'failed' ? 'failed-active' : ''}`}
                                  onClick={() =>
                                    setDraftTacticalStatus(
                                      modalAthlete.id,
                                      ins.id,
                                      ins.status === 'failed' ? 'pending' : 'failed'
                                    )
                                  }
                                >
                                  ➖ Nie zrobione
                                </button>
                                <button
                                  type="button"
                                  style={{ background: 'transparent', border: 0, color: '#71717a', fontSize: 14 }}
                                  onClick={() => removeDraftTacticalInstruction(modalAthlete.id, ins.id)}
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ))
                        )}

                        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                          <input
                            className="field"
                            autoFocus
                            style={{ marginTop: 0, padding: '9px 11px', fontSize: 12 }}
                            value={newTacticalInputByPlayer[modalAthlete.id] ?? ''}
                            onChange={e =>
                              setNewTacticalInputByPlayer(prev => ({
                                ...prev,
                                [modalAthlete.id]: e.target.value
                              }))
                            }
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                addDraftTacticalInstruction(modalAthlete.id)
                              }
                            }}
                            placeholder={`Wpisz zadanie dla ${getShortPlayerName(modalAthlete.name)}...`}
                          />
                          <button
                            type="button"
                            className="primary"
                            style={{ padding: '9px 14px', fontSize: 12, whiteSpace: 'nowrap' }}
                            onClick={() => addDraftTacticalInstruction(modalAthlete.id)}
                          >
                            + Dodaj
                          </button>
                        </div>
                      </div>

                      {/* Statystyki po meczu (tylko gdy mecz jest Rozegrany) */}
                      {matchStatus === 'completed' && (
                        <div style={{ marginTop: 14, padding: 14, borderRadius: 12, background: '#0c0a09', border: '1px solid #2e2521' }}>
                          <div style={{ fontSize: 12, fontWeight: 800, color: '#fdba74', marginBottom: 8 }}>
                            📊 Liczby i ocena po meczu:
                          </div>
                          <div className="test-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                            <label>
                              <span className="small-label">Minuty</span>
                              <input
                                className="field"
                                type="number"
                                min="0"
                                max="130"
                                value={modalDraft.minutes}
                                onChange={e => updateDraftStat(modalAthlete.id, 'minutes', e.target.value)}
                              />
                            </label>
                            <label>
                              <span className="small-label">Bramki</span>
                              <input
                                className="field"
                                type="number"
                                min="0"
                                value={modalDraft.goals}
                                onChange={e => updateDraftStat(modalAthlete.id, 'goals', e.target.value)}
                              />
                            </label>
                            <label>
                              <span className="small-label">Asysty</span>
                              <input
                                className="field"
                                type="number"
                                min="0"
                                value={modalDraft.assists}
                                onChange={e => updateDraftStat(modalAthlete.id, 'assists', e.target.value)}
                              />
                            </label>
                          </div>
                          {Number(modalDraft.goals) > 0 && (
                            <div style={{ marginTop: 10 }}>
                              <div className="small-label" style={{ marginBottom: 6 }}>
                                Opcjonalne oznaczenie części ciała dla każdego gola
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
                                {Array.from({
                                  length: Math.max(0, Math.floor(Number(modalDraft.goals) || 0))
                                }).map((_, index) => (
                                  <label key={index}>
                                    <span className="small-label">Gol #{index + 1}</span>
                                    <select
                                      className="field"
                                      value={modalDraft.goalBodyParts[index] ?? ''}
                                      onChange={event => {
                                        const next = [...modalDraft.goalBodyParts]
                                        const value = event.target.value
                                        next[index] =
                                          value === 'head' || value === 'leftLeg' || value === 'rightLeg'
                                            ? value
                                            : null
                                        updateDraftStat(modalAthlete.id, 'goalBodyParts', next)
                                      }}
                                    >
                                      <option value="">Nieoznaczony</option>
                                      <option value="rightLeg">Prawa noga</option>
                                      <option value="leftLeg">Lewa noga</option>
                                      <option value="head">Głowa</option>
                                    </select>
                                  </label>
                                ))}
                              </div>
                              <div className="muted" style={{ fontSize: 10, marginTop: 5 }}>
                                Dawne gole oraz gole bez oznaczenia nie są doliczane do sylwetki.
                              </div>
                            </div>
                          )}

                          {(modalAthlete.position === 'Bramkarz' || modalAthlete.position === 'Obrońca') && (
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 10, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={modalDraft.cleanSheet}
                                onChange={e => updateDraftStat(modalAthlete.id, 'cleanSheet', e.target.checked)}
                                style={{ width: 17, height: 17, accentColor: '#f97316' }}
                              />
                              <span style={{ fontSize: 13 }}>🧤 Czyste konto</span>
                            </label>
                          )}

                          <label style={{ display: 'block', marginTop: 10 }}>
                            <span className="small-label">Komentarz pomeczowy dla zawodnika</span>
                            <input
                              className="field"
                              value={modalDraft.coachPlayerNote}
                              onChange={e => updateDraftStat(modalAthlete.id, 'coachPlayerNote', e.target.value)}
                              placeholder="Krótki feedback po występie..."
                            />
                          </label>
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {modalDraft.role === 'starter' && (
                            <button
                              type="button"
                              className="secondary"
                              style={{ padding: '8px 12px', fontSize: 12 }}
                              onClick={() => assignPlayerToBench(modalAthlete.id, false)}
                            >
                              🪑 Przenieś na ławkę
                            </button>
                          )}
                          <button
                            type="button"
                            className="danger"
                            style={{ padding: '8px 12px', fontSize: 12 }}
                            onClick={() => removePlayerFromSquad(modalAthlete.id)}
                          >
                            Usuń ze składu
                          </button>
                        </div>

                        <button
                          type="button"
                          className="primary"
                          style={{ padding: '10px 18px', fontSize: 13 }}
                          onClick={() => setMatchModalAthleteId(null)}
                        >
                          ✓ Zapisz i zamknij
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* GÓRNE ZAKŁADKI MODUŁU MECZE (ZERO CHAOSU) */}
                <div className="subtabs-bar">
                  <button
                    type="button"
                    className={`subtab-btn ${matchesSubTab === 'list' ? 'active' : ''}`}
                    onClick={() => setMatchesSubTab('list')}
                  >
                    📅 Lista meczów ({matches.length})
                  </button>
                  <button
                    type="button"
                    className={`subtab-btn ${matchesSubTab === 'builder' ? 'active' : ''}`}
                    onClick={() => setMatchesSubTab('builder')}
                  >
                    {editingMatchId !== null
                      ? `✏️ Edytujesz: vs ${matchOpponent || 'Mecz'}`
                      : '⚽ Kreator składu (Boisko + Ławka)'}
                  </button>
                  <button
                    type="button"
                    className={`subtab-btn ${matchesSubTab === 'summary' ? 'active' : ''}`}
                    onClick={() => setMatchesSubTab('summary')}
                  >
                    📊 Generator podsumowania
                  </button>
                  <button
                    type="button"
                    className="primary"
                    style={{ marginLeft: 'auto', padding: '10px 16px', fontSize: 13 }}
                    onClick={startNewMatchBuilder}
                  >
                    + Nowy mecz / skład
                  </button>
                </div>

                {/* ZAKŁADKA 1: CZYSTA LISTA MECZÓW */}
                {matchesSubTab === 'list' && (
                  <section className="panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                      <div>
                        <h2 style={{ marginBottom: 4 }}>📅 Zaplanowane i Rozegrane Mecze</h2>
                        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                          Kliknij <strong>⚽ Skład i zadania</strong>, aby otworzyć boisko taktyczne, ławkę rezerwowych i przypisać zadania zawodnikom.
                        </p>
                      </div>
                    </div>

                    {matches.length === 0 ? (
                      <div className="empty-state">
                        Nie dodano jeszcze żadnego meczu.<br />
                        Kliknij <strong>+ Nowy mecz / skład</strong> powyżej, aby ustawić pierwszą 11 i ławkę rezerwowych.
                      </div>
                    ) : (
                      <>
                        <label style={{ display: 'block', maxWidth: 260, marginBottom: 14 }}>
                          <span className="muted" style={{ fontSize: 12 }}>Pokaż mecze</span>
                          <select
                            className="field"
                            value={matchTypeFilter}
                            onChange={e => setMatchTypeFilter(e.target.value as 'all' | 'league' | 'friendly')}
                          >
                            <option value="all">Wszystkie mecze</option>
                            <option value="league">Mecze ligowe</option>
                            <option value="friendly">Sparingi</option>
                          </select>
                        </label>
                        {matches.filter(match => matchTypeFilter === 'all' || match.matchType === matchTypeFilter).length === 0 ? (
                          <div className="empty-state">Brak meczów w wybranej kategorii.</div>
                        ) : matches
                      .filter(match => matchTypeFilter === 'all' || match.matchType === matchTypeFilter)
                      .map(match => {
                      const isPlannedMatch = (match.status ?? 'completed') === 'planned'
                      const { avgEngagement, avgFatigue, responsesCount } = getMatchAverages(match)
                      const playerNotesCount = match.playerStats.filter(stat => stat.playerNote?.trim()).length
                      const matchPlayers = getSortedMatchPlayers(match, athletes, true)
                      const { slots: summarySlots, startersBySlot, bench: substitutePlayers } =
                        getMatchLineup(match, athletes, true)
                      const startingPlayers = summarySlots
                        .map(slot => startersBySlot[slot.id])
                        .filter((player): player is MatchScoreboardEntry => Boolean(player))
                      const mvpVoteCounts = getMatchMvpVoteCounts(match)
                      const mvpLeaders = getMatchMvpLeaders(matchPlayers, mvpVoteCounts)
                      const mvpVoteDetails = (match.mvpVotes ?? [])
                        .flatMap(vote => {
                          const voter = athletes.find(athlete => athlete.id === vote.voterAthleteId) ?? {
                            id: vote.voterAthleteId,
                            name: `Zawodnik ${vote.voterAthleteId}`,
                            position: '—'
                          }
                          const candidate = athletes.find(
                            athlete => athlete.id === vote.candidateAthleteId
                          ) ?? {
                            id: vote.candidateAthleteId,
                            name: `Zawodnik ${vote.candidateAthleteId}`,
                            position: '—'
                          }
                          return [{ ...vote, voter, candidate }]
                        })
                        .sort((a, b) => a.voter.name.localeCompare(b.voter.name, 'pl'))
                      const startersCount = startingPlayers.length
                      const benchCount = substitutePlayers.length
                      const totalTasksCount = match.playerStats.reduce(
                        (sum, ps) => sum + (ps.tacticalInstructions?.length ?? 0),
                        0
                      )
                      const renderScoreboardRows = (players: MatchScoreboardEntry[]) => (
                        <div style={{ overflowX: 'auto' }}>
                          <div style={{ minWidth: 650 }}>
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'minmax(170px, 1.8fr) 58px 54px 54px 60px 75px 58px',
                                gap: 8,
                                padding: '7px 10px',
                                color: '#a1a1aa',
                                fontSize: 10,
                                fontWeight: 800,
                                letterSpacing: 0.4
                              }}
                            >
                              <span>ZAWODNIK</span><span>MIN</span><span>⚽</span><span>👟</span><span>🧤</span><span>OCENA</span><span>MVP</span>
                            </div>
                            {players.length === 0 ? (
                              <div className="muted" style={{ padding: 10, fontSize: 12 }}>Brak zawodników w tej części składu.</div>
                            ) : players.map(({ athlete, stat }) => {
                              const rating = getMatchPerformanceRating(stat, athlete)
                              const ratingColor = rating >= 8
                                ? { color: '#86efac', background: '#13362b', border: '#21634b' }
                                : rating >= 6
                                  ? { color: '#fcd34d', background: '#3d2e14', border: '#75561e' }
                                  : { color: '#fca5a5', background: '#3f1717', border: '#7f1d1d' }
                              const isDefenderOrGoalkeeper =
                                athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'

                              return (
                                <button
                                  type="button"
                                  key={athlete.id}
                                  onClick={() => {
                                    setPostMatchCommentTarget({ matchId: match.id, athleteId: athlete.id })
                                    setPostMatchCommentDraft(stat.coachMatchPlayerNote ?? '')
                                  }}
                                  aria-label={`Otwórz komentarz pomeczowy: ${athlete.name}`}
                                  style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'minmax(170px, 1.8fr) 58px 54px 54px 60px 75px 58px',
                                    alignItems: 'center',
                                    gap: 8,
                                    width: '100%',
                                    padding: '9px 10px',
                                    border: 0,
                                    borderTop: '1px solid #27272a',
                                    background: 'transparent',
                                    color: '#f4f4f5',
                                    textAlign: 'left',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <span>
                                    <span style={{ display: 'block', color: '#a1a1aa', fontSize: 10 }}>{athlete.position}</span>
                                    <strong style={{ display: 'block', marginTop: 2, fontSize: 12 }}>
                                      {athlete.name} <span className="muted">#{getAthleteShirtNumber(athlete)}</span>
                                    </strong>
                                    {stat.playerNote?.trim() && (
                                      <span style={{ display: 'block', marginTop: 3, color: '#fdba74', fontSize: 10, fontWeight: 700 }}>
                                        💬 Odpowiedź zawodnika
                                      </span>
                                    )}
                                    <span style={{ display: 'block', marginTop: 3, color: '#d4d4d8', fontSize: 10 }}>
                                      Samoocena: 🔥 {formatMatchSelfRating(stat.engagement)} ·
                                      {' '}⚽ {formatMatchSelfRating(stat.gameRating)} ·
                                      {' '}🔋 {formatMatchSelfRating(stat.fatigue)}
                                    </span>
                                  </span>
                                  <span style={{ fontSize: 12 }}>{stat.minutes ?? 0}&apos;</span>
                                  <span style={{ fontSize: 12 }}>⚽ {stat.goals ?? 0}</span>
                                  <span style={{ fontSize: 12 }}>👟 {stat.assists ?? 0}</span>
                                  <span style={{ fontSize: 12 }}>
                                    {isDefenderOrGoalkeeper && stat.cleanSheet ? '🧤' : '—'}
                                  </span>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      justifyContent: 'center',
                                      padding: '4px 7px',
                                      border: `1px solid ${ratingColor.border}`,
                                      borderRadius: 7,
                                      color: ratingColor.color,
                                      background: ratingColor.background,
                                      fontSize: 12,
                                      fontWeight: 900
                                    }}
                                  >
                                    {rating.toFixed(1)}
                                  </span>
                                  <span style={{ fontSize: 11, color: '#fdba74', fontWeight: 800 }}>
                                    🏆 {mvpVoteCounts[athlete.id] ?? 0}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )

                      return (
                        <div className="test-card" key={match.id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                            <div style={{ flex: 1, minWidth: 250 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span className="small-label">
                                  {match.date}{match.time ? ` • ${match.time}` : ''}
                                </span>
                                {isPlannedMatch ? (
                                  <span className="status-planned-pill">⏳ ZAPLANOWANY</span>
                                ) : (
                                  <span className="auto-pill">✓ ROZEGRANY</span>
                                )}
                                <span className="badge" style={{ marginTop: 0 }}>
                                  {match.matchType === 'friendly' ? '🤝 Sparing' : match.matchType === 'league' ? '🏆 Liga' : 'Mecz bez kategorii'}
                                </span>
                                {match.formation && (
                                  <span className="badge" style={{ marginTop: 0 }}>Formacja: {match.formation}</span>
                                )}
                                {totalTasksCount > 0 && (
                                  <span className="badge" style={{ marginTop: 0 }}>🎯 Zadania taktyczne: {totalTasksCount}</span>
                                )}
                              </div>

                              <h3 style={{ margin: '8px 0 6px', fontSize: 19 }}>
                                vs {match.opponent}{' '}
                                {!isPlannedMatch && (
                                  <span style={{ color: '#f97316', marginLeft: 8 }}>({match.result})</span>
                                )}
                              </h3>

                              {(match.meetingTime || match.location) && (
                                <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                                  {match.meetingTime && <>🕒 Zbiórka: {match.meetingTime} </>}
                                  {match.location && <>• 📍 {match.location}</>}
                                </div>
                              )}

                              <div className="muted" style={{ fontSize: 13 }}>
                                Wyjściowa 11: <strong style={{ color: '#ffffff' }}>{startersCount}</strong> • Ławka: <strong style={{ color: '#ffffff' }}>{benchCount}</strong>
                                {!isPlannedMatch && (
                                  <>
                                    {' • '}Ankiety graczy: <strong>{responsesCount}/{match.playerStats.length}</strong>
                                    {' • '}💬 Odpowiedzi tekstowe: <strong>{playerNotesCount}</strong>
                                  </>
                                )}
                              </div>

                              {!isPlannedMatch && (avgEngagement !== null || avgFatigue !== null) && (
                                <div style={{ marginTop: 4 }}>
                                  {avgEngagement !== null && (
                                    <span className="metric-pill-green">
                                      🔥 Śr. zaangażowanie: {avgEngagement.toFixed(1)}/10
                                    </span>
                                  )}
                                  {avgFatigue !== null && (
                                    <span className="metric-pill-amber">
                                      🔋 Śr. zmęczenie: {avgFatigue.toFixed(1)}/10
                                    </span>
                                  )}
                                </div>
                              )}

                              {editingMatchNoteId === match.id ? (
                                <div style={{ marginTop: 12 }}>
                                  <textarea
                                    className="field"
                                    rows={2}
                                    value={editingMatchNoteText}
                                    onChange={e => setEditingMatchNoteText(e.target.value)}
                                    placeholder="Wpisz prywatną analizę meczu..."
                                  />
                                  <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                                    <button className="primary" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => saveEditedCoachMatchNote(match.id)}>
                                      Zapisz notatkę
                                    </button>
                                    <button className="secondary" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => setEditingMatchNoteId(null)}>
                                      Anuluj
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="coach-private-box">
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                    <strong style={{ fontSize: 11, letterSpacing: .5, color: '#f97316' }}>
                                      🔒 NOTATKA TRENERA DO MECZU
                                    </strong>
                                    <button
                                      type="button"
                                      style={{ background: 'transparent', border: 0, color: '#fdba74', fontSize: 12, textDecoration: 'underline' }}
                                      onClick={() => {
                                        setEditingMatchNoteId(match.id)
                                        setEditingMatchNoteText(match.coachPrivateNote ?? '')
                                      }}
                                    >
                                      {match.coachPrivateNote ? 'Edytuj' : '+ Dodaj notatkę'}
                                    </button>
                                  </div>
                                  <div style={{ marginTop: 4 }}>
                                    {match.coachPrivateNote || <span style={{ opacity: 0.7 }}>Brak wpisanej notatki.</span>}
                                  </div>
                                </div>
                              )}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 190 }}>
                              <button
                                className="primary"
                                style={{ padding: '10px 14px', fontSize: 12 }}
                                onClick={() => startEditMatch(match, false)}
                              >
                                ⚽ Skład i zadania
                              </button>
                              {isPlannedMatch && (
                                <button
                                  className="secondary"
                                  style={{ padding: '8px 13px', fontSize: 12, color: '#86efac', borderColor: '#21634b' }}
                                  onClick={() => startEditMatch(match, true)}
                                >
                                  ✓ Rozlicz mecz (wynik i ➕/➖)
                                </button>
                              )}
                              <button
                                className="secondary"
                                style={{ padding: '8px 13px', fontSize: 12 }}
                                onClick={() => copySurveyLink(match.id)}
                              >
                                🔗 Kopiuj link meczu
                              </button>
                              <button
                                className="danger"
                                style={{ padding: '8px 13px', fontSize: 12 }}
                                onClick={() => deleteMatch(match.id)}
                              >
                                Usuń mecz
                              </button>
                            </div>
                          </div>
                          {!isPlannedMatch && (
                            <details
                              className="slider-box"
                              style={{ marginTop: 14, padding: 14, background: '#111827', borderColor: '#374151' }}
                            >
                              <summary style={{ cursor: 'pointer', fontWeight: 800, color: '#fdba74' }}>
                                📊 Podsumowanie meczu — tablica SofaScore
                              </summary>
                              <div style={{ marginTop: 14 }}>
                                <div className="player-match-lineup">
                                  <strong style={{ fontSize: 14 }}>
                                    🟢 Skład meczowy · {match.formation && FORMATIONS[match.formation] ? match.formation : '1-4-3-3'}
                                  </strong>
                                  <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                                    Kliknij zawodnika na boisku lub ławce, aby zobaczyć jego odpowiedź i komentarz trenera.
                                  </div>
                                  <div className="pitch-board" style={{ marginTop: 10 }}>
                                    <div className="pitch-box-top" />
                                    <div className="pitch-half-line" />
                                    <div className="pitch-center-circle" />
                                    <div className="pitch-box-bottom" />
                                    {summarySlots.map(slot => {
                                      const player = startersBySlot[slot.id]
                                      if (!player) {
                                        return (
                                          <div
                                            key={slot.id}
                                            className="pitch-node"
                                            style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                          >
                                            <div className="pitch-player-card empty">
                                              <span className="pitch-player-name">+ {slot.label}</span>
                                            </div>
                                          </div>
                                        )
                                      }
                                      const taskCount = player.stat.tacticalInstructions?.length ?? 0
                                      const voteCount = mvpVoteCounts[player.athlete.id] ?? 0

                                      return (
                                        <button
                                          type="button"
                                          key={slot.id}
                                          className="pitch-node"
                                          style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                          onClick={() => {
                                            setPostMatchCommentTarget({ matchId: match.id, athleteId: player.athlete.id })
                                            setPostMatchCommentDraft(player.stat.coachMatchPlayerNote ?? '')
                                          }}
                                          aria-label={`Otwórz komentarz pomeczowy: ${player.athlete.name}`}
                                        >
                                          <div className="pitch-player-card">
                                            <span className="pitch-player-number">#{getAthleteShirtNumber(player.athlete)}</span>
                                            <span className="pitch-player-name">{getShortPlayerName(player.athlete.name)}</span>
                                            <span className="pitch-player-role">
                                              {slot.label} · {player.athlete.position}{player.stat.cleanSheet ? ' · 🧤' : ''}
                                            </span>
                                            <MatchStatsLine athlete={player.athlete} stat={player.stat} />
                                            <MatchMvpBadge
                                              voteCount={voteCount}
                                              isLeader={voteCount > 0 && voteCount === mvpLeaders.maxVotes}
                                            />
                                            {taskCount > 0 && (
                                              <span className="pitch-task-badge" title={`Zadania taktyczne: ${taskCount}`}>
                                                🎯{taskCount}
                                              </span>
                                            )}
                                          </div>
                                        </button>
                                      )
                                    })}
                                  </div>

                                  <div className="player-match-bench">
                                    <strong style={{ fontSize: 13 }}>🪑 Ławka rezerwowych ({substitutePlayers.length})</strong>
                                    {substitutePlayers.length === 0 ? (
                                      <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                                        Brak rezerwowych przypisanych do tego meczu.
                                      </div>
                                    ) : (
                                      <div className="player-match-bench-grid">
                                        {substitutePlayers.map(({ athlete, stat }) => (
                                          <button
                                            type="button"
                                            className="player-match-bench-card"
                                            key={athlete.id}
                                            onClick={() => {
                                              setPostMatchCommentTarget({ matchId: match.id, athleteId: athlete.id })
                                              setPostMatchCommentDraft(stat.coachMatchPlayerNote ?? '')
                                            }}
                                            aria-label={`Otwórz komentarz pomeczowy: ${athlete.name}`}
                                            style={{
                                              width: '100%',
                                              color: '#ffffff',
                                              textAlign: 'left',
                                              cursor: 'pointer'
                                            }}
                                          >
                                            <div style={{ fontSize: 12, fontWeight: 800 }}>
                                              #{getAthleteShirtNumber(athlete)} · {getShortPlayerName(athlete.name)}
                                            </div>
                                            <div style={{ fontSize: 10, color: '#a1a1aa', marginTop: 2 }}>
                                              {athlete.position}{stat.cleanSheet ? ' · 🧤 Czyste konto' : ''}
                                            </div>
                                            <MatchStatsLine athlete={athlete} stat={stat} />
                                            <MatchMvpBadge
                                              voteCount={mvpVoteCounts[athlete.id] ?? 0}
                                              isLeader={
                                                (mvpVoteCounts[athlete.id] ?? 0) > 0 &&
                                                mvpVoteCounts[athlete.id] === mvpLeaders.maxVotes
                                              }
                                            />
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div style={{ fontSize: 11, color: '#86efac', fontWeight: 800, letterSpacing: 0.6, marginBottom: 4 }}>
                                  📋 PEŁNA TABELA STATYSTYK I KOMENTARZY
                                </div>
                                <details style={{ marginTop: 8 }}>
                                  <summary style={{ cursor: 'pointer', fontSize: 12, color: '#d4d4d8' }}>
                                    Pokaż tabelaryczne statystyki składu i rezerwowych
                                  </summary>
                                  <div style={{ marginTop: 10 }}>
                                    <div style={{ fontSize: 11, color: '#86efac', fontWeight: 800, letterSpacing: 0.6, marginBottom: 4 }}>
                                      WYJŚCIOWY SKŁAD
                                    </div>
                                    {renderScoreboardRows(startingPlayers)}

                                    <div style={{ fontSize: 11, color: '#fdba74', fontWeight: 800, letterSpacing: 0.6, margin: '16px 0 4px' }}>
                                      ŁAWKA / REZERWOWI
                                    </div>
                                    {renderScoreboardRows(substitutePlayers)}
                                  </div>
                                </details>

                                <div className="coach-feedback-box" style={{ marginTop: 14 }}>
                                  <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 0.6 }}>
                                    🏆 MVP MECZU
                                  </div>
                                  {mvpLeaders.leaders.length === 0 ? (
                                    <div className="muted" style={{ fontSize: 12, marginTop: 5 }}>Nie oddano jeszcze głosów.</div>
                                  ) : (
                                    <div style={{ marginTop: 5, fontSize: 13, fontWeight: 800, color: '#86efac' }}>
                                      {mvpLeaders.leaders.length > 1 ? 'Remis MVP: ' : 'MVP meczu: '}
                                      {mvpLeaders.leaders.map(player => player.athlete.name).join(' • ')}
                                    </div>
                                  )}
                                  {mvpVoteDetails.length > 0 && (
                                    <details style={{ marginTop: 10 }}>
                                      <summary style={{ cursor: 'pointer', color: '#d4d4d8', fontSize: 12 }}>
                                        Zobacz, kto na kogo głosował ({mvpVoteDetails.length})
                                      </summary>
                                      <div style={{ display: 'grid', gap: 6, marginTop: 9 }}>
                                        {mvpVoteDetails.map(vote => (
                                          <div
                                            key={vote.voterAthleteId}
                                            style={{
                                              display: 'flex',
                                              alignItems: 'center',
                                              flexWrap: 'wrap',
                                              gap: 7,
                                              padding: '7px 9px',
                                              borderRadius: 8,
                                              background: '#141211',
                                              fontSize: 12
                                            }}
                                          >
                                            <strong>{vote.voter.name}</strong>
                                            <span className="muted">głosuje na →</span>
                                            <strong style={{ color: '#fdba74' }}>{vote.candidate.name}</strong>
                                            <span className="muted" style={{ marginLeft: 'auto', fontSize: 10 }}>
                                              {vote.changeCount === undefined
                                                ? 'zmiany: brak danych'
                                                : vote.changeCount > 0
                                                  ? 'zmienił wybór 1×'
                                                  : 'bez zmiany'}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </details>
                                  )}
                                </div>
                              </div>
                            </details>
                          )}
                        </div>
                      )
                        })}
                      </>
                    )}
                  </section>
                )}

                {matchesSubTab === 'summary' && (
                  <section className="panel">
                    <div style={{ marginBottom: 16 }}>
                      <h2 style={{ marginBottom: 4 }}>📊 Generator podsumowania meczów</h2>
                      <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                        Zbierz wszystkie rozegrane mecze z wybranego okresu, niezależnie od ich rodzaju.
                        Zapisane podsumowania nie są ponownie wliczane do statystyk.
                      </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'end', flexWrap: 'wrap', gap: 12 }}>
                      <label style={{ minWidth: 170 }}>
                        <span className="field-label">Data od</span>
                        <input
                          className="field"
                          type="date"
                          value={summaryStartDate}
                          onChange={event => {
                            setSummaryStartDate(event.target.value)
                            setSummaryDraft(null)
                            setSummaryError('')
                          }}
                        />
                      </label>
                      <label style={{ minWidth: 170 }}>
                        <span className="field-label">Data do</span>
                        <input
                          className="field"
                          type="date"
                          value={summaryEndDate}
                          onChange={event => {
                            setSummaryEndDate(event.target.value)
                            setSummaryDraft(null)
                            setSummaryError('')
                          }}
                        />
                      </label>
                      <label style={{ minWidth: 180 }}>
                        <span className="field-label">Formacja</span>
                        <select
                          className="field"
                          value={summaryFormation}
                          onChange={event => {
                            setSummaryFormation(event.target.value)
                            setSummaryDraft(null)
                            setSummaryError('')
                          }}
                        >
                          {Object.keys(FORMATIONS).map(formation => (
                            <option key={formation} value={formation}>{formation}</option>
                          ))}
                        </select>
                      </label>
                      <button type="button" className="primary" onClick={generateMatchPeriodSummary}>
                        Generuj podsumowanie
                      </button>
                    </div>

                    {summaryError && (
                      <div role="alert" style={{ marginTop: 14, color: '#fca5a5', fontSize: 13 }}>
                        {summaryError}
                      </div>
                    )}

                    {summaryDraft && (
                      <div style={{ marginTop: 20 }}>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: 10,
                            marginBottom: 14
                          }}
                        >
                          <div className="test-card">
                            <strong>{summaryDraft.sourceMatchCount}</strong>
                            <div className="muted" style={{ fontSize: 12 }}>Rozegrane mecze</div>
                          </div>
                          <div className="test-card">
                            <strong>{summaryDraft.playerStats.length}</strong>
                            <div className="muted" style={{ fontSize: 12 }}>Zawodnicy</div>
                          </div>
                          <div className="test-card">
                            <strong>
                              {summaryDraft.averageRating === null ? '—' : summaryDraft.averageRating.toFixed(1)}
                            </strong>
                            <div className="muted" style={{ fontSize: 12 }}>
                              Średnia ocena okresu ({summaryDraft.ratingSamples} ocen)
                            </div>
                          </div>
                        </div>

                        <label style={{ display: 'block', maxWidth: 240 }}>
                          <span className="field-label">Wynik zbiorczy (możesz skorygować)</span>
                          <input
                            className="field"
                            value={summaryResultInput}
                            onChange={event => {
                              setSummaryResultInput(event.target.value)
                              setSummaryError('')
                            }}
                            inputMode="numeric"
                            aria-label="Edytowalny wynik zbiorczy"
                          />
                        </label>
                        {summaryDraft.scoredMatchesCount < summaryDraft.sourceMatchCount && (
                          <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                            Wynik udało się odczytać z {summaryDraft.scoredMatchesCount} z {summaryDraft.sourceMatchCount} meczów.
                            Sprawdź lub popraw wynik przed zapisem.
                          </p>
                        )}

                        <div style={{ overflowX: 'auto', marginTop: 16 }}>
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Zawodnik</th>
                                <th>Rola</th>
                                <th>Minuty</th>
                                <th>Gole</th>
                                <th>Asysty</th>
                                <th>Czyste konta</th>
                                <th>Śr. ocena</th>
                              </tr>
                            </thead>
                            <tbody>
                              {summaryDraft.playerStats.map((stat, index) => {
                                const athlete = athletes.find(item => item.id === stat.athleteId)
                                const bodyPartGoals = (stat.goalBodyParts ?? [])
                                  .filter((part): part is GoalBodyPart => part !== null)
                                  .map(part =>
                                    part === 'head'
                                      ? 'głowa'
                                      : part === 'leftLeg'
                                        ? 'lewa noga'
                                        : 'prawa noga'
                                  )
                                  .join(', ')
                                return (
                                  <tr key={stat.athleteId}>
                                    <td>{index + 1}</td>
                                    <td>{athlete?.name ?? `Zawodnik ${stat.athleteId}`}</td>
                                    <td>
                                      {stat.role === 'starter'
                                        ? `Podstawowy · ${stat.pitchRoleLabel ?? ''}`
                                        : 'Ławka'}
                                    </td>
                                    <td>{stat.minutes}</td>
                                    <td>
                                      {stat.goals}
                                      {bodyPartGoals && (
                                        <span className="muted" style={{ display: 'block', fontSize: 10 }}>
                                          {bodyPartGoals}
                                        </span>
                                      )}
                                    </td>
                                    <td>{stat.assists}</td>
                                    <td>{stat.periodCleanSheets ?? (stat.cleanSheet ? 1 : 0)}</td>
                                    <td>
                                      {stat.periodAverageRating === undefined
                                        ? '—'
                                        : stat.periodAverageRating.toFixed(1)}
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
                          <button type="button" className="primary" onClick={saveMatchPeriodSummary}>
                            Zapisz podsumowanie
                          </button>
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => {
                              setSummaryDraft(null)
                              setSummaryResultInput('')
                              setSummaryError('')
                            }}
                          >
                            Odrzuć podgląd
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* ZAKŁADKA 2: KREATOR SKŁADU (BOISKO 580PX + RÓWNA ŁAWKA + MODAL PO KLIKNIĘCIU) */}
                {matchesSubTab === 'builder' && (
                  <section className="panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <h2 style={{ marginBottom: 4 }}>
                          {editingMatchId !== null ? `✏️ Edycja meczu: vs ${matchOpponent}` : '⚽ Nowy mecz — Kreator składu'}
                        </h2>
                        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                          Kliknij zawodnika na boisku lub ławce, aby w okienku na środku ekranu wpisać mu <strong>zadania taktyczne</strong> lub statystyki.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setMatchesSubTab('list')}
                      >
                        ← Wróć do listy meczów
                      </button>
                    </div>

                    {athletes.length === 0 ? (
                      <div className="empty-state">
                        Najpierw dodaj zawodników w zakładce <strong>Zawodnicy</strong>.
                      </div>
                    ) : (
                      <>
                        <div className="test-grid" style={{ marginTop: 16 }}>
                          <label>
                            <span className="muted">Data meczu</span>
                            <input
                              className="field"
                              type="date"
                              value={matchDate}
                              onChange={e => setMatchDate(e.target.value)}
                            />
                          </label>
                          <label>
                            <span className="muted">Godzina</span>
                            <input
                              className="field"
                              type="time"
                              value={matchTime}
                              onChange={e => setMatchTime(e.target.value)}
                            />
                          </label>
                          <label>
                            <span className="muted">Rodzaj meczu</span>
                            <select
                              className="field"
                              value={matchType}
                              onChange={e => setMatchType(e.target.value as 'league' | 'friendly')}
                            >
                              <option value="league">🏆 Mecz ligowy</option>
                              <option value="friendly">🤝 Sparing</option>
                            </select>
                          </label>
                          <label>
                            <span className="muted">Godzina zbiórki</span>
                            <input
                              className="field"
                              type="time"
                              value={matchMeetingTime}
                              onChange={e => setMatchMeetingTime(e.target.value)}
                            />
                          </label>
                          <label>
                            <span className="muted">Miejsce rozegrania meczu</span>
                            <input
                              className="field"
                              value={matchLocation}
                              onChange={e => setMatchLocation(e.target.value)}
                              placeholder="Np. Stadion Rudzik, boisko główne"
                            />
                          </label>
                          <label>
                            <span className="muted">Przeciwnik</span>
                            <input
                              className="field"
                              value={matchOpponent}
                              onChange={e => setMatchOpponent(e.target.value)}
                              placeholder="Np. Orzeł Rzeszów"
                            />
                          </label>
                          <label>
                            <span className="muted">Etap meczu</span>
                            <select
                              className="field"
                              value={matchStatus}
                              onChange={e => setMatchStatus(e.target.value as 'planned' | 'completed')}
                            >
                              <option value="planned">⏳ Zaplanowany (przed meczem)</option>
                              <option value="completed">✓ Rozegrany (po meczu)</option>
                            </select>
                          </label>
                          {matchStatus === 'completed' && (
                            <label>
                              <span className="muted">Wynik meczu</span>
                              <input
                                className="field"
                                value={matchResult}
                                onChange={e => setMatchResult(e.target.value)}
                                placeholder="Np. 3:1"
                              />
                            </label>
                          )}
                        </div>

                        <div className="lineup-builder-grid">
                          {/* LEWA KOLUMNA: WYSOKIE BOISKO TAKTYCZNE (580px) */}
                          <div className="test-card" style={{ marginTop: 0, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                                <div>
                                  <strong style={{ fontSize: 15 }}>🟢 Pierwszy skład ({Object.keys(startersMapBySlot).length}/11)</strong>
                                  <div className="small-label">Kliknij kartę gracza, aby otworzyć zadania i komentarz</div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span className="small-label">Formacja:</span>
                                  <select
                                    className="field"
                                    style={{ marginTop: 0, padding: '6px 10px', width: 'auto', fontSize: 13, fontWeight: 700 }}
                                    value={matchFormation}
                                    onChange={e => handleFormationChange(e.target.value)}
                                  >
                                    {Object.keys(FORMATIONS).map(fKey => (
                                      <option key={fKey} value={fKey}>
                                        {fKey}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              <div className="pitch-board">
                                <div className="pitch-box-top" />
                                <div className="pitch-half-line" />
                                <div className="pitch-center-circle" />
                                <div className="pitch-box-bottom" />

                                {currentSlots.map(slot => {
                                  const assignedAthlete = startersMapBySlot[slot.id]
                                  const assignedStat = assignedAthlete
                                    ? matchDraftStats[assignedAthlete.id]
                                    : undefined
                                  const isSlotActive = activePitchSlotId === slot.id
                                  const taskCount = assignedStat?.tacticalInstructions?.length ?? 0
                                  const assignedMatchStat: MatchPlayerStat | undefined =
                                    assignedAthlete && assignedStat
                                      ? {
                                          athleteId: assignedAthlete.id,
                                          minutes: Number(assignedStat.minutes) || 0,
                                          goals: Number(assignedStat.goals) || 0,
                                          assists: Number(assignedStat.assists) || 0,
                                          cleanSheet: assignedStat.cleanSheet,
                                          coachMatchGameRating: Number(assignedStat.coachGame) || 6,
                                          coachMatchEngagementRating: Number(assignedStat.coachEngagement) || 6,
                                          coachMatchBeyondScaleBonus: Number(assignedStat.beyondBonus) || 0,
                                          tacticalInstructions: assignedStat.tacticalInstructions
                                        }
                                      : undefined

                                  return (
                                    <button
                                      key={slot.id}
                                      type="button"
                                      className="pitch-node"
                                      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                      onClick={() => {
                                        setActivePitchSlotId(slot.id)
                                        if (assignedAthlete) {
                                          setMatchModalAthleteId(assignedAthlete.id)
                                        }
                                      }}
                                    >
                                      <div
                                        className={`pitch-player-card ${!assignedAthlete ? 'empty' : ''} ${
                                          isSlotActive ? 'selected-slot' : ''
                                        }`}
                                      >
                                        {assignedAthlete ? (
                                          <>
                                            <span className="pitch-player-number">#{getAthleteShirtNumber(assignedAthlete)}</span>
                                            <span className="pitch-player-name">{getShortPlayerName(assignedAthlete.name)}</span>
                                            <span className="pitch-player-role">{slot.label} · {assignedAthlete.position}</span>
                                            {matchStatus === 'completed' && assignedMatchStat && (
                                              <MatchStatsLine athlete={assignedAthlete} stat={assignedMatchStat} />
                                            )}
                                          </>
                                        ) : (
                                          <span className="pitch-player-name">+ {slot.label}</span>
                                        )}
                                        {taskCount > 0 && (
                                          <span className="pitch-task-badge" title={`Zadania taktyczne: ${taskCount}`}>
                                            🎯{taskCount}
                                          </span>
                                        )}
                                      </div>
                                    </button>
                                  )
                                })}
                              </div>
                            </div>

                            {/* Szybkie przypisanie / zmiana zawodnika na aktywnej pozycji */}
                            {activePitchSlotId && (() => {
                              const selectedSlotObj = currentSlots.find(s => s.id === activePitchSlotId)
                              if (!selectedSlotObj) return null
                              const currentHolder = startersMapBySlot[selectedSlotObj.id]

                              return (
                                <div style={{
                                  marginTop: 12,
                                  padding: '10px 12px',
                                  borderRadius: 10,
                                  background: '#141211',
                                  border: '1px solid #382c26',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: 8,
                                  flexWrap: 'wrap'
                                }}>
                                  <div style={{ fontSize: 12 }}>
                                    Pozycja <strong style={{ color: '#f97316' }}>{selectedSlotObj.label}</strong>:
                                  </div>
                                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                                    <select
                                      className="field"
                                      style={{ marginTop: 0, padding: '6px 10px', fontSize: 12, width: 'auto', minWidth: 175 }}
                                      value={currentHolder ? String(currentHolder.id) : ''}
                                      onChange={e => {
                                        const val = Number(e.target.value)
                                        if (val) assignPlayerToPitchSlot(selectedSlotObj, val, false)
                                      }}
                                    >
                                      <option value="">-- Wybierz zawodnika --</option>
                                      {positions.map(positionOption => {
                                        const athletesAtPosition = activeAthletes.filter(
                                          athlete => athlete.position === positionOption
                                        )

                                        return athletesAtPosition.length > 0 ? (
                                          <optgroup key={positionOption} label={positionOption}>
                                            {athletesAtPosition.map(athlete => (
                                              <option key={athlete.id} value={athlete.id}>
                                                {athlete.name}
                                              </option>
                                            ))}
                                          </optgroup>
                                        ) : null
                                      })}
                                    </select>
                                    {currentHolder && (
                                      <>
                                        <button
                                          type="button"
                                          className="primary"
                                          style={{ padding: '6px 10px', fontSize: 11 }}
                                          onClick={() => setMatchModalAthleteId(currentHolder.id)}
                                        >
                                          🎯 Zadania
                                        </button>
                                        <button
                                          type="button"
                                          className="secondary"
                                          style={{ padding: '6px 10px', fontSize: 11 }}
                                          onClick={() => assignPlayerToBench(currentHolder.id, false)}
                                        >
                                          Na ławkę
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              )
                            })()}

                            <div className="test-card" style={{ marginTop: 14, padding: 16 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <strong style={{ fontSize: 14 }}>🪑 Ławka rezerwowych ({benchAthletes.length})</strong>
                                <span className="small-label">Kliknij gracza → zadania i komentarz</span>
                              </div>

                              {benchAthletes.length === 0 ? (
                                <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>
                                  Brak zawodników na ławce rezerwowych.
                                </div>
                              ) : (
                                <div className="bench-scroll-grid">
                                  {benchAthletes.map(bAth => {
                                    const bStat = matchDraftStats[bAth.id]
                                    const bTasks = bStat?.tacticalInstructions?.length ?? 0
                                    const benchMatchStat: MatchPlayerStat | undefined = bStat
                                      ? {
                                          athleteId: bAth.id,
                                          minutes: Number(bStat.minutes) || 0,
                                          goals: Number(bStat.goals) || 0,
                                          assists: Number(bStat.assists) || 0,
                                          cleanSheet: bStat.cleanSheet,
                                          coachMatchGameRating: Number(bStat.coachGame) || 6,
                                          coachMatchEngagementRating: Number(bStat.coachEngagement) || 6,
                                          coachMatchBeyondScaleBonus: Number(bStat.beyondBonus) || 0,
                                          tacticalInstructions: bStat.tacticalInstructions
                                        }
                                      : undefined

                                    return (
                                      <div
                                        key={bAth.id}
                                        className="bench-card"
                                        onClick={() => setMatchModalAthleteId(bAth.id)}
                                        style={{ cursor: 'pointer' }}
                                      >
                                        <div style={{ minWidth: 0, textAlign: 'left', flex: 1 }}>
                                          <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            #{getAthleteShirtNumber(bAth)} · {getShortPlayerName(bAth.name)}
                                          </div>
                                          <div style={{ fontSize: 10, color: '#a1a1aa' }}>
                                            {bAth.position}{bTasks > 0 ? ` · 🎯 ${bTasks}` : ''}
                                          </div>
                                          {matchStatus === 'completed' && benchMatchStat && (
                                            <MatchStatsLine athlete={bAth} stat={benchMatchStat} />
                                          )}
                                        </div>

                                        <button
                                          type="button"
                                          style={{
                                            background: 'transparent',
                                            border: 0,
                                            color: '#fca5a5',
                                            fontSize: 12,
                                            padding: '2px 4px'
                                          }}
                                          title="Usuń ze składu"
                                          onClick={e => {
                                            e.stopPropagation()
                                            removePlayerFromSquad(bAth.id)
                                          }}
                                        >
                                          ✕
                                        </button>
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* PRAWA KOLUMNA: DOSTĘPNA KADRA */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'space-between' }}>
                            <div className="test-card" style={{ marginTop: 0, padding: 16 }}>
                              <strong style={{ fontSize: 14 }}>📋 Dostępna kadra ({availableAthletes.length})</strong>
                              <div className="small-label" style={{ marginTop: 2, marginBottom: 8 }}>
                                Dodaj na wybraną pozycję na boisku lub na ławkę:
                              </div>

                              {availableAthletes.length === 0 ? (
                                <div className="muted" style={{ fontSize: 12 }}>
                                  Wszyscy zawodnicy są już przypisani.
                                </div>
                              ) : (
                                <div style={{ maxHeight: 245, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 4 }}>
                                  {availableAthletes.map(avAth => {
                                    const targetSlot =
                                      currentSlots.find(s => s.id === activePitchSlotId) ??
                                      currentSlots.find(s => !startersMapBySlot[s.id]) ??
                                      currentSlots[0]

                                    return (
                                      <div
                                        key={avAth.id}
                                        style={{
                                          display: 'flex',
                                          justifyContent: 'space-between',
                                          alignItems: 'center',
                                          gap: 8,
                                          padding: '6px 8px',
                                          borderRadius: 8,
                                          background: '#141211',
                                          border: '1px solid #26201d'
                                        }}
                                      >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                          <div className="pitch-circle" style={{ width: 28, height: 28, fontSize: 10, flexShrink: 0, borderColor: '#52525b', boxShadow: 'none' }}>
                                            {getPlayerInitials(avAth.name)}
                                          </div>
                                          <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                              {avAth.name}
                                            </div>
                                            <div style={{ fontSize: 10, color: '#a1a1aa' }}>{avAth.position}</div>
                                          </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                                          {targetSlot && (
                                            <button
                                              type="button"
                                              className="secondary"
                                              style={{ padding: '4px 8px', fontSize: 11, borderColor: '#f97316', color: '#fdba74' }}
                                              onClick={() => assignPlayerToPitchSlot(targetSlot, avAth.id, false)}
                                            >
                                              + {targetSlot.label}
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            className="secondary"
                                            style={{ padding: '4px 8px', fontSize: 11 }}
                                            onClick={() => assignPlayerToBench(avAth.id, false)}
                                          >
                                            + Ławka
                                          </button>
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <label style={{ display: 'block', marginTop: 18 }}>
                          <span style={{ color: '#fdba74', fontWeight: 700, fontSize: 13 }}>
                            🔒 Prywatna notatka trenera do całego meczu (tylko dla Ciebie)
                          </span>
                          <textarea
                            className="field"
                            rows={2}
                            value={matchCoachNote}
                            onChange={e => setMatchCoachNote(e.target.value)}
                            placeholder="Np. Założenia taktyczne, plan na stałe fragmenty gry..."
                          />
                        </label>

                        <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          <button className="primary" onClick={() => saveMatch()}>
                            {editingMatchId !== null
                              ? '✓ Zapisz zmiany w meczu'
                              : matchStatus === 'planned'
                                ? '⏳ Zapisz zaplanowany mecz i skład'
                                : '+ Zapisz rozegrany mecz'}
                          </button>
                          {matchStatus === 'completed' && (
                            <button
                              type="button"
                              className="secondary"
                              style={{ color: '#fdba74' }}
                              onClick={toggleCleanSheetForDefendersAndGk}
                            >
                              🧤 Czyste konto (GK + OBR)
                            </button>
                          )}
                          {matchStatus === 'planned' && (
                            <button
                              type="button"
                              className="secondary"
                              style={{ color: '#86efac', borderColor: '#21634b' }}
                              onClick={() => saveMatch('completed')}
                            >
                              ✓ Zapisz od razu jako Rozegrany
                            </button>
                          )}
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => {
                              resetMatchForm()
                              setMatchesSubTab('list')
                            }}
                          >
                            Anuluj
                          </button>
                        </div>
                      </>
                    )}
                  </section>
                )}
              </>
            )
          })()}

          {active === 'Zawodnicy' && !selectedAthlete && (
            <>
              <div className="rtp-actions">
                <button className={showReturnToPlay ? 'primary' : 'secondary'} onClick={() => setShowReturnToPlay(!showReturnToPlay)}>
                  Kontuzje i powrót do gry {returnToPlay.loaded && !returnToPlay.error && `(${injuredAthletes})`}
                </button>
              </div>
              {showReturnToPlay && <CoachReturnToPlay store={returnToPlay} athletes={athletes} />}
              <section className="panel">
                <h2>{editingId !== null ? 'Edytuj zawodnika' : 'Dodaj zawodnika'}</h2>
                <div className="test-grid">
                  <label>
                    <span className="muted">Pseudonim / nazwa zawodnika</span>
                    <input className="field" value={name} onChange={e => setName(e.target.value)} placeholder="Wpisz pseudonim" />
                  </label>
                  <label>
                    <span className="muted">Pozycja na boisku</span>
                    <select className="field" value={position} onChange={e => setPosition(e.target.value)}>
                      {positions.map(p => <option key={p}>{p}</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="muted">Indywidualny PIN zawodnika (4 cyfry)</span>
                    <input
                      className="field"
                      maxLength={8}
                      value={athletePinInput}
                      onChange={e => setAthletePinInput(e.target.value)}
                      placeholder="Zostaw puste – wygeneruje się automatycznie"
                    />
                  </label>
                </div>
                {editingId !== null && (() => {
                  const editedAthlete = athletes.find(athlete => athlete.id === editingId)
                  return editedAthlete ? (
                    <div className="muted" style={{ fontSize: 11, marginTop: 10 }}>
                      {getStatsConsentStatus(editedAthlete)}
                    </div>
                  ) : null
                })()}
                <div style={{ marginTop: 20 }}>
                  <button className="primary" onClick={saveAthlete}>
                    {editingId !== null ? 'Zapisz zmiany' : '+ Dodaj zawodnika'}
                  </button>
                  {editingId !== null && (
                    <button className="secondary" style={{ marginLeft: 10 }} onClick={() => {
                      setEditingId(null)
                      setName('')
                      setPosition('Napastnik')
                      setAthletePinInput('')
                    }}>Anuluj</button>
                  )}
                </div>
              </section>

              <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <h2>Kadra zawodników</h2>
                  <span className="muted">
                    {displayAthletesByPosition.length}
                    {athletePositionFilter !== 'Wszyscy' && ` / ${activeAthletes.length}`} zawodników
                  </span>
                </div>
                {activeAthletes.length === 0 ? (
                  <div className="empty-state">Brak zawodników w aktywnej kadrze.</div>
                ) : displayAthletesByPosition.map(athlete => (
                  <div className="athlete-row" key={athlete.id}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#ffffff' }}>
                        {athlete.name} <span className="muted" style={{ fontSize: 12 }}>#{getAthleteShirtNumber(athlete)}</span>
                      </div>
                      <div className="muted" style={{ fontSize: 13, marginTop: 5 }}>
                        {athlete.position} • <span style={{ color: '#f97316' }}>PIN gracza: <strong>{athlete.pin}</strong></span>
                      </div>
                      <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                        {getStatsConsentStatus(athlete)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button className="primary" onClick={() => setSelectedAthlete(athlete)}>Profil</button>
                      <button className="secondary" onClick={() => editAthlete(athlete)}>Edytuj</button>
                      <button className="danger" onClick={() => deleteAthlete(athlete.id)}>Usuń</button>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {selectedAthlete && active === 'Zawodnicy' && (
            <>
              <CoachReturnToPlay store={returnToPlay} athletes={athletes} selectedId={selectedAthlete.id} />
              <section className="panel">
                <div className="profile-heading">
                  <div className="profile-avatar">{getPlayerInitials(selectedAthlete.name)}</div>
                  <div>
                    <h2 style={{ margin: '0 0 6px' }}>{selectedAthlete.name}</h2>
                    <div className="muted" style={{ fontSize: 13 }}>
                      {selectedAthlete.position} • Nr <strong>{getAthleteShirtNumber(selectedAthlete)}</strong> • <span style={{ color: '#f97316' }}>PIN gracza: <strong>{selectedAthlete.pin}</strong></span>
                    </div>
                    <div className="muted" style={{ fontSize: 11, marginTop: 5 }}>
                      {getStatsConsentStatus(selectedAthlete)}
                    </div>
                  </div>
                </div>

                {(() => {
                  const goalTotals = getAvatarGoalTotals(selectedAthlete.id)
                  const bodyPartResults = selectedAvatarBodyPart
                    ? getAvatarBodyPartTestResults(selectedAthlete.id, selectedAvatarBodyPart)
                    : []
                  return (
                    <section
                      aria-label={`Sylwetka zawodnika ${selectedAthlete.name}`}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                        gap: 12,
                        alignItems: 'center',
                        padding: 12,
                        marginTop: 16,
                        border: '1px solid #2e2521',
                        borderRadius: 12,
                        background: '#0c0a09'
                      }}
                    >
                      <PlayerSilhouette
                        name={selectedAthlete.name}
                        shirtNumber={getAthleteShirtNumber(selectedAthlete)}
                        headGoals={goalTotals.head}
                        leftLegGoals={goalTotals.leftLeg}
                        rightLegGoals={goalTotals.rightLeg}
                        selectedBodyPart={selectedAvatarBodyPart}
                        onSelectBodyPart={bodyPart => setSelectedAvatarBodyPart(bodyPart)}
                      />
                      <div>
                        <div style={{ color: '#fdba74', fontSize: 12, fontWeight: 800 }}>
                          AWATAR • #{getAthleteShirtNumber(selectedAthlete)}
                        </div>
                        <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                          Kliknij wybraną partię ciała, aby przejrzeć przypisane testy.
                        </div>
                        {selectedAvatarBodyPart && (
                          <div className="slider-box" style={{ marginTop: 10, padding: 10 }}>
                            <strong style={{ color: '#fdba74', fontSize: 11 }}>
                              TESTY: {BODY_PART_LABELS[selectedAvatarBodyPart].toUpperCase()}
                            </strong>
                            {bodyPartResults.length === 0 ? (
                              <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
                                Brak zapisanych wyników testów przypisanych do tej partii.
                              </div>
                            ) : bodyPartResults.map(result => (
                              <div key={result.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6, fontSize: 11 }}>
                                <span>
                                  {result.test.name}
                                  <span className="muted"> · {result.category} · {result.date}</span>
                                </span>
                                <strong>{result.value} {result.test.unit}</strong>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </section>
                  )
                })()}

                {(() => {
                  const playerMatches = completedMatchesOnly.filter(m =>
                    m.playerStats.some(
                      ps =>
                        ps.athleteId === selectedAthlete.id &&
                        ((ps.minutes ?? 0) > 0 || ps.goals > 0 || ps.assists > 0 || ps.cleanSheet || ps.role === 'starter')
                    )
                  )
                  const minutes = playerMatches.reduce((sum, m) => {
                    const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
                    return sum + (stat?.minutes ?? 0)
                  }, 0)
                  const goals = playerMatches.reduce((sum, m) => {
                    const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
                    return sum + (stat?.goals ?? 0)
                  }, 0)
                  const assists = playerMatches.reduce((sum, m) => {
                    const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
                    return sum + (stat?.assists ?? 0)
                  }, 0)
                  const cleanSheets = playerMatches.reduce((sum, m) => {
                    const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
                    return sum + (stat?.cleanSheet ? 1 : 0)
                  }, 0)

                  const playerWeeklyRatings = weeklyRatings
                    .map(w => {
                      const en = w.entries.find(e => e.athleteId === selectedAthlete.id)
                      if (!en) return null
                      return normalizeFormScore(en.displayRating ?? en.finalRating)
                    })
                    .filter((v): v is number => typeof v === 'number')

                  const avgSeasonForm =
                    playerWeeklyRatings.length > 0
                      ? Math.round(playerWeeklyRatings.reduce((a, b) => a + b, 0) / playerWeeklyRatings.length)
                      : null

                  const prevRound = getPreviousRoundFormForAthlete(selectedAthlete)

                  return (
                    <div className="test-grid" style={{ marginTop: 18, marginBottom: 18 }}>
                      <div className="result-box" style={{ marginTop: 0 }}>
                        <div className="small-label">Minuty / Mecze</div>
                        <div className="result-value" style={{ color: '#ffffff' }}>
                          {minutes}&apos; ({playerMatches.length} m.)
                        </div>
                      </div>
                      <div className="result-box" style={{ marginTop: 0 }}>
                        <div className="small-label">Bramki / Asysty / Cz. konta</div>
                        <div className="result-value">{goals} / {assists} / {cleanSheets}</div>
                      </div>
                      <div className="result-box" style={{ marginTop: 0 }}>
                        <div className="small-label">Forma Ogólna</div>
                        <div className="result-value" style={{ color: '#86efac' }}>
                          {avgSeasonForm !== null
                            ? `${avgSeasonForm} pkt (${getFormStatusInfo(avgSeasonForm).label})`
                            : '—'}
                        </div>
                      </div>
                      <div className="result-box" style={{ marginTop: 0 }}>
                        <div className="small-label">📜 Forma z poprzedniej rundy</div>
                        <div className="result-value" style={{ color: '#fcd34d' }}>
                          {prevRound.score !== null
                            ? `${prevRound.score} pkt (${getFormStatusInfo(prevRound.score).label})`
                            : '—'}
                        </div>
                      </div>
                    </div>
                  )
                })()}

                <button className="secondary" onClick={() => editAthlete(selectedAthlete)}>Edytuj profil</button>
                <button className="secondary" style={{ marginLeft: 10 }} onClick={() => setSelectedAthlete(null)}>Wróć do listy</button>
              </section>

              <details className="panel test-panel-details">
                <summary className="test-panel-summary">
                  <h2>Dodaj wynik testu</h2>
                  <span>Rozwiń formularz</span>
                </summary>
                {tests.length === 0 ? (
                  <div className="empty-state">Najpierw utwórz test w module Testy sportowe.</div>
                ) : (
                  <>
                    <div className="test-grid">
                      <label>
                        <span className="muted">Kategoria testu</span>
                        <select
                          className="field"
                          value={measurementCategoryFilter}
                          onChange={e => {
                            setMeasurementCategoryFilter(e.target.value as TestCategoryFilter)
                            setMeasurementTestId('')
                            setAttemptsInput('')
                            setLeftAttemptsInput('')
                            setRightAttemptsInput('')
                          }}
                        >
                          <option value="all">Wszystkie kategorie</option>
                          {(['speed', 'strength', 'asymmetry'] as SportTestCategory[]).map(category => (
                            <option key={category} value={category}>{TEST_CATEGORY_LABELS[category]}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span className="muted">Wybierz test</span>
                        <select className="field" value={measurementTestId} onChange={e => {
                          setMeasurementTestId(e.target.value)
                          setAttemptsInput('')
                          setLeftAttemptsInput('')
                          setRightAttemptsInput('')
                        }}>
                          <option value="">Wybierz test...</option>
                          {visibleMeasurementTests.map(test => (
                            <option key={test.id} value={test.id}>
                              {TEST_CATEGORY_LABELS[getSportTestCategory(test)]} — {test.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span className="muted">Data pomiaru</span>
                        <input className="field" type="date" value={measurementDate} onChange={e => setMeasurementDate(e.target.value)} />
                      </label>
                    </div>

                    {(() => {
                      const selectedTest = tests.find(t => t.id === Number(measurementTestId))
                      if (!selectedTest) return null

                      return selectedTest.type === 'single' ? (
                        <div style={{ marginTop: 17 }}>
                          <label>
                            <span className="muted">Wyniki prób ({selectedTest.unit})</span>
                            <input className="field" value={attemptsInput} onChange={e => setAttemptsInput(e.target.value)} placeholder="Wpisz próby oddzielone przecinkami" />
                          </label>
                        </div>
                      ) : (
                        <div className="test-grid" style={{ marginTop: 17 }}>
                          <label>
                            <span className="muted">Próby lewej strony ({selectedTest.unit})</span>
                            <input className="field" value={leftAttemptsInput} onChange={e => setLeftAttemptsInput(e.target.value)} placeholder="Wpisz próby lewej strony" />
                          </label>
                          <label>
                            <span className="muted">Próby prawej strony ({selectedTest.unit})</span>
                            <input className="field" value={rightAttemptsInput} onChange={e => setRightAttemptsInput(e.target.value)} placeholder="Wpisz próby prawej strony" />
                          </label>
                        </div>
                      )
                    })()}

                    <div style={{ marginTop: 20 }}>
                      <button className="primary" onClick={saveMeasurement}>+ Zapisz pomiar</button>
                    </div>
                  </>
                )}
              </details>

              <section className="panel">
                <h2>Historia testów i progres</h2>
                <div className="test-category-filters" role="group" aria-label="Filtr historii testów zawodnika">
                  {(['all', 'speed', 'strength', 'asymmetry'] as TestCategoryFilter[]).map(category => {
                    const count = category === 'all'
                      ? selectedAthleteTestSummaries.length
                      : selectedAthleteTestSummaries.filter(
                        item => getSportTestCategory(item.test) === category
                      ).length
                    const label = category === 'all' ? 'Wszystkie' : TEST_CATEGORY_LABELS[category]
                    const selected = athleteTestCategoryFilter === category
                    return (
                      <button
                        key={category}
                        type="button"
                        className={`test-category-filter ${selected ? 'selected' : ''}`}
                        aria-pressed={selected}
                        onClick={() => setAthleteTestCategoryFilter(category)}
                      >
                        <strong>{label}</strong>
                        <span>{count} {count === 1 ? 'wynik' : 'wyników'}</span>
                      </button>
                    )
                  })}
                </div>
                {selectedAthleteTestSummaries.length === 0 ? (
                  <div className="empty-state">Nie zapisano jeszcze wyników.</div>
                ) : visibleSelectedAthleteTestSummaries.length === 0 ? (
                  <div className="empty-state">Brak wyników w wybranej kategorii.</div>
                ) : visibleSelectedAthleteTestSummaries.map(({ test, measurement: current, analysis: currentAnalysis }) => {
                  if (test.template === 'rast') {
                    return (
                      <details className="test-history-row" key={test.id}>
                        <summary>
                          <div className="test-history-heading">
                            <span className="test-category-badge">Fizyczne / Szybkościowe</span>
                            <strong>{test.name}</strong>
                            <span>{current.date}</span>
                          </div>
                          <strong className="test-history-preview">{formatNumber(current.attempts[0])} s</strong>
                        </summary>
                        <div className="test-history-details">
                          {measurements.filter(item => item.athleteId === selectedAthlete.id && item.testId === test.id && item.rast)
                            .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
                            .map(item => item.rast && (
                              <details className="result-box" key={item.id}>
                                <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{item.date} • Suma {formatNumber(item.rast.totalTime)} s</summary>
                                <RastResultView result={item.rast} />
                              </details>
                            ))}
                        </div>
                      </details>
                    )
                  }
                  const normKey = `${selectedAthlete.id}-${test.id}`
                  const norm = individualNorms[normKey] ?? test.teamNorm

                  return (
                    <details className="test-history-row" key={test.id}>
                      <summary>
                        <div className="test-history-heading">
                          <span className="test-category-badge">{TEST_CATEGORY_LABELS[getSportTestCategory(test)]}</span>
                          <strong>{test.name}</strong>
                          <span>{current.date}</span>
                          {current.enteredByPlayer && <span className="test-history-player-entry">Wpis zawodnika</span>}
                        </div>
                        <strong className="test-history-preview">
                          {test.type === 'single'
                            ? `${currentAnalysis.best === null ? '—' : formatNumber(currentAnalysis.best)} ${test.unit}`
                            : `${currentAnalysis.left === null ? '—' : formatNumber(currentAnalysis.left)} / ${currentAnalysis.right === null ? '—' : formatNumber(currentAnalysis.right)} ${test.unit}`}
                        </strong>
                      </summary>
                      <div className="test-history-details">
                        {test.type === 'single' ? (
                          <>
                            <div className="result-box">
                              <div className="small-label">Najlepsza próba ({current.date})</div>
                              <div className="result-value">{currentAnalysis.best} {test.unit}</div>
                            </div>
                            {norm !== undefined && currentAnalysis.best !== null && renderNormStatus(currentAnalysis.best, norm, test)}
                          </>
                        ) : (
                          <>
                            <div className="result-box">
                              <div className="small-label">Lewa / Prawa ({current.date})</div>
                              <div className="result-value">
                                {currentAnalysis.left} / {currentAnalysis.right} {test.unit}
                              </div>
                              <div style={{ marginTop: 8, color: getAsymmetryColor(currentAnalysis.asymmetry ?? 0), fontWeight: 700 }}>
                                Asymetria: {formatNumber(currentAnalysis.asymmetry ?? 0)}% ({getAsymmetryLabel(currentAnalysis.asymmetry ?? 0)})
                              </div>
                            </div>
                            {norm !== undefined && currentAnalysis.left !== null && currentAnalysis.right !== null && (() => {
                              const weakestSide =
                                test.direction === 'higher'
                                  ? Math.min(currentAnalysis.left, currentAnalysis.right)
                                  : Math.max(currentAnalysis.left, currentAnalysis.right)
                              return renderNormStatus(weakestSide, norm, test)
                            })()}
                          </>
                        )}
                      </div>
                    </details>
                  )
                })}
              </section>

              <details className="panel test-panel-details">
                <summary className="test-panel-summary">
                  <h2>Normy zawodnika</h2>
                  <span>{visibleAthleteNormTests.length} testów · pokaż / ukryj</span>
                </summary>
                {tests.length === 0 ? (
                  <div className="empty-state">Nie ma jeszcze utworzonych testów.</div>
                ) : visibleAthleteNormTests.map(test => {
                  const key = `${selectedAthlete.id}-${test.id}`
                  const individual = individualNorms[key]

                  return (
                    <div className="test-card" key={test.id}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ marginTop: 0, marginBottom: 0 }}>{test.name}</h3>
                        <span className="test-category-badge">{TEST_CATEGORY_LABELS[getSportTestCategory(test)]}</span>
                      </div>
                      <label style={{ display: 'block', marginTop: 13 }}>
                        <span className="muted">Norma indywidualna ({test.unit})</span>
                        <input
                          className="field"
                          type="number"
                          min="0"
                          step="any"
                          value={individual === undefined ? '' : individual}
                          onChange={e => setIndividualNorm(selectedAthlete.id, test.id, e.target.value)}
                          placeholder="Pozostaw puste, aby używać normy drużynowej"
                        />
                      </label>
                    </div>
                  )
                })}
              </details>
            </>
          )}

          {active === 'Testy sportowe' && (
            <>
              <section className="panel">
                <h2>Testy sportowe</h2>
                <div className="test-category-filters" role="group" aria-label="Filtr kategorii testów">
                  {(['all', 'speed', 'strength', 'asymmetry'] as TestCategoryFilter[]).map(category => {
                    const count = category === 'all'
                      ? tests.length
                      : tests.filter(test => getSportTestCategory(test) === category).length
                    const label = category === 'all' ? 'Wszystkie' : TEST_CATEGORY_LABELS[category]
                    const selected = testCategoryView === category
                    return (
                      <button
                        key={category}
                        type="button"
                        className={`test-category-filter ${selected ? 'selected' : ''}`}
                        aria-pressed={selected}
                        onClick={() => setTestCategoryView(category)}
                      >
                        <strong>{label}</strong>
                        <span>{count} {count === 1 ? 'test' : 'testów'}</span>
                      </button>
                    )
                  })}
                </div>
              </section>

              {(testCategoryView === 'all' || testCategoryView === 'speed') && (
                <section className="panel">
                  <h2>Szablony testów fizycznych</h2>
                  <div className="test-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <div><h3 style={{ margin: '0 0 6px' }}>RAST Test (6 × 35 m)</h3><span className="test-category-badge">Fizyczne / Szybkościowe</span></div>
                      <button type="button" className="secondary" aria-expanded={rastOpen} onClick={() => setRastOpen(open => !open)}>
                        {rastOpen ? 'Zamknij kalkulator' : 'Otwórz kalkulator'}
                      </button>
                    </div>
                    {rastOpen && <div style={{ marginTop: 16 }}><RastTest athletes={activeAthletes} onSave={saveRastMeasurement} /></div>}
                  </div>
                </section>
              )}

              <section className="panel">
                <h2>{editingTestId !== null ? 'Edytuj test' : 'Utwórz test'}</h2>
                <div className="test-grid">
                  <label>
                    <span className="muted">Kategoria testu</span>
                    <select
                      className="field"
                      value={testFormCategory}
                      onChange={e => setTestFormCategory(e.target.value as SportTestCategory)}
                    >
                      {(['speed', 'strength', 'asymmetry'] as SportTestCategory[]).map(category => (
                        <option key={category} value={category}>{TEST_CATEGORY_LABELS[category]}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="muted">Nazwa testu</span>
                    <input className="field" value={testName} onChange={e => setTestName(e.target.value)} placeholder="Wpisz własną nazwę testu" />
                  </label>
                  <label>
                    <span className="muted">Jednostka pomiaru</span>
                    <input className="field" value={testUnit} onChange={e => setTestUnit(e.target.value)} placeholder="Np. sekundy, kg, cm, liczba" />
                  </label>
                  <label>
                    <span className="muted">Kierunek progresu</span>
                    <select className="field" value={testDirection} onChange={e => setTestDirection(e.target.value as 'higher' | 'lower')}>
                      <option value="higher">Wyższy wynik = lepiej</option>
                      <option value="lower">Niższy wynik = lepiej</option>
                    </select>
                  </label>
                  <label>
                    <span className="muted">Rodzaj testu</span>
                    <select className="field" value={testType} onChange={e => setTestType(e.target.value as 'single' | 'bilateral')}>
                      <option value="single">Zwykły test</option>
                      <option value="bilateral">Lewa i prawa strona</option>
                    </select>
                  </label>
                  <label>
                    <span className="muted">Partia ciała, której dotyczy test (opcjonalnie)</span>
                    <select
                      className="field"
                      value={testBodyPart}
                      onChange={event => {
                        const selected = TEST_BODY_PART_OPTIONS.find(
                          option => option.value === event.target.value
                        )
                        setTestBodyPart(selected?.value ?? '')
                      }}
                    >
                      <option value="">Ogólny / brak przypisania</option>
                      {TEST_BODY_PART_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="muted">Norma drużynowa – opcjonalnie</span>
                    <input className="field" type="number" min="0" step="any" value={testTeamNorm} onChange={e => setTestTeamNorm(e.target.value)} placeholder="Np. 4.30" />
                  </label>
                </div>

                <div style={{ marginTop: 16 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={testAllowPlayerEntry}
                      onChange={e => setTestAllowPlayerEntry(e.target.checked)}
                      style={{ width: 18, height: 18, accentColor: '#ea580c' }}
                    />
                    <span style={{ fontSize: 13 }}>
                      📱 Pozwól zawodnikom samodzielnie wpisywać wynik tego testu w Strefie Zawodnika
                    </span>
                  </label>
                </div>

                <div style={{ marginTop: 20 }}>
                  <button className="primary" onClick={saveTest}>
                    {editingTestId !== null ? 'Zapisz zmiany' : '+ Utwórz test'}
                  </button>
                  {editingTestId !== null && (
                    <button className="secondary" style={{ marginLeft: 10 }} onClick={resetTestForm}>
                      Anuluj
                    </button>
                  )}
                </div>
              </section>

              <section className="panel">
                <h2>{testCategoryView === 'all' ? 'Testy' : `Testy ${TEST_CATEGORY_LABELS[testCategoryView].toLowerCase()}`}</h2>
                {visibleTests.length === 0 ? (
                  <div className="empty-state">Nie utworzyłeś jeszcze żadnego testu w tej kategorii.</div>
                ) : visibleTests.map(test => {
                  const assignedBodyPart = getTestBodyPart(test)
                  return (
                  <div className="test-card" key={test.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <h3 style={{ margin: '0 0 6px' }}>{test.name}</h3>
                          <span className="test-category-badge">{TEST_CATEGORY_LABELS[getSportTestCategory(test)]}</span>
                          {test.allowPlayerEntry && (
                            <span className="badge" style={{ marginTop: 0 }}>📱 Otwarty dla zawodników</span>
                          )}
                        </div>
                        <div className="muted" style={{ fontSize: 13 }}>
                          Jednostka: {test.unit} • {test.direction === 'higher' ? 'Wyższy = lepiej' : 'Niższy = lepiej'}
                          {assignedBodyPart && ` • Partia: ${BODY_PART_LABELS[assignedBodyPart]}`}
                          {test.teamNorm !== undefined && ` • Norma drużynowa: ${formatNumber(test.teamNorm)} ${test.unit}`}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {test.template === 'rast' ? (
                          <button className="secondary" onClick={() => {
                            setTestCategoryView('speed')
                            setRastOpen(true)
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}>Kalkulator</button>
                        ) : (
                          <>
                            <button className="secondary" onClick={() => editTest(test)}>Edytuj</button>
                            <button className="danger" onClick={() => deleteTest(test.id)}>Usuń</button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  )
                })}
              </section>
            </>
          )}

          {active === 'Ustawienia' && (
            <>
              <section className="panel">
                <h2>☁️ Synchronizacja z chmurą i kopia zapasowa</h2>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
                  <button type="button" className="secondary" onClick={() => pullFromCloud()}>
                    🔄 Odśwież dane z chmury teraz
                  </button>
                  <button type="button" className="primary" onClick={exportBackupFile}>
                    ⬇️ Pobierz kopię zapasową (.json)
                  </button>
                  <label className="secondary" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                    ⬆️ Wczytaj kopię z pliku (.json)
                    <input type="file" accept=".json,application/json" onChange={importBackupFile} style={{ display: 'none' }} />
                  </label>
                </div>
              </section>

              <section className="panel">
                <h2>🔒 Zabezpieczenie Panelu Trenera (Kod PIN)</h2>
                <div style={{ maxWidth: 320 }}>
                  <label>
                    <span className="muted">Twój PIN Trenera</span>
                    <input
                      className="field"
                      type="text"
                      minLength={8}
                      maxLength={12}
                      value={coachPin}
                      onChange={e => {
                        if (e.target.value.trim().length >= 8) {
                          setCoachPin(e.target.value.trim())
                          showToast('PIN trenera został zapisany.')
                        }
                      }}
                    />
                    <span className="muted" style={{ fontSize: 11 }}>
                      Użyj co najmniej 8 znaków. PIN trenera krótszy niż 8 znaków nie będzie akceptowany.
                    </span>
                  </label>
                </div>
              </section>

              <section className="panel">
                <h2>⏰ Kara punktowa za spóźnienie na trening (skala 0–100 pkt)</h2>
                <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
                  Ustal ile punktów (w skali 0–100 pkt) zostanie odjętych z Formy tygodniowej za każde spóźnienie na treningu (domyślnie 3 pkt).
                </p>
                <div style={{ maxWidth: 320 }}>
                  <label>
                    <span className="muted">Punkty ujemne za 1 spóźnienie (np. 3)</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      max="20"
                      step="1"
                      value={latePenaltyPerSession}
                      onChange={e => {
                        const val = Number(e.target.value)
                        if (e.target.value !== '' && Number.isFinite(val) && val >= 0 && val <= 20) {
                          setLatePenaltyPerSession(val)
                          showToast('Ustawienia zostały zapisane.')
                        }
                      }}
                    />
                  </label>
                </div>
              </section>

              <section className="panel">
                <h2>Normy asymetrii</h2>
                <div className="test-grid">
                  <label>
                    <span className="muted">Zielony – maksymalna asymetria (%)</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={asymmetrySettings.greenMax}
                      onChange={e => {
                        const value = Number(e.target.value)
                        if (e.target.value !== '' && Number.isFinite(value) && value >= 0 && value < asymmetrySettings.yellowMax) {
                          setAsymmetrySettings(current => ({ ...current, greenMax: value }))
                          showToast('Ustawienia zostały zapisane.')
                        }
                      }}
                    />
                  </label>
                  <label>
                    <span className="muted">Żółty – maksymalna asymetria (%)</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={asymmetrySettings.yellowMax}
                      onChange={e => {
                        const value = Number(e.target.value)
                        if (e.target.value !== '' && Number.isFinite(value) && value > asymmetrySettings.greenMax && value <= 100) {
                          setAsymmetrySettings(current => ({ ...current, yellowMax: value }))
                          showToast('Ustawienia zostały zapisane.')
                        }
                      }}
                    />
                  </label>
                </div>
              </section>
            </>
          )}

          {active === 'Analityka' && analyticsSection === null && (
            <section className="panel">
              <h2>Analityka drużyny seniorów</h2>
              <div className="test-grid">
                <button className="category-card" onClick={() => setAnalyticsSection('matches')}>
                  <div>
                    <div className="category-icon">🏆</div>
                    <div className="category-title">Mecze i Statystyki Sezonu</div>
                    <div className="category-description">Minuty, bramki, asysty oraz czyste konta bramkarzy i obrońców.</div>
                  </div>
                  <div className="category-count">{completedMatchesOnly.length} meczów</div>
                </button>
                <button className="category-card" onClick={() => setAnalyticsSection('physical')}>
                  <div>
                    <div className="category-icon">🏃</div>
                    <div className="category-title">Trening i testy fizyczne</div>
                    <div className="category-description">Rankingi motoryczne i asymetria.</div>
                  </div>
                  <div className="category-count">{physicalTests.length} testów</div>
                </button>
                <button className="category-card" onClick={() => setAnalyticsSection('technical')}>
                  <div>
                    <div className="category-icon">⚽</div>
                    <div className="category-title">Testy techniczne</div>
                    <div className="category-description">Rankingi umiejętności technicznych.</div>
                  </div>
                  <div className="category-count">{technicalTests.length} testów</div>
                </button>
              </div>
            </section>
          )}

          {active === 'Analityka' && analyticsSection !== null && (
            <>
              <div style={{ marginBottom: 18 }}>
                <button className="secondary" onClick={() => setAnalyticsSection(null)}>
                  ← Wróć do kategorii analityki
                </button>
              </div>

              {analyticsSection === 'matches' && (
                <section className="panel">
                  <h2>🏆 Statystyki sezonu i klasyfikacja kanadyjska</h2>
                  {renderSeasonStatsTable('points', false)}
                </section>
              )}

              {(analyticsSection === 'physical' || analyticsSection === 'technical') && (
                <section className="panel">
                  <h2>{analyticsSection === 'physical' ? '🏃 Testy fizyczne' : '⚽ Testy techniczne'}</h2>
                  {(analyticsSection === 'physical' ? physicalTests : technicalTests).map(test => (
                    <div key={test.id} style={{ marginTop: 20 }}>
                      <h3>{test.name}</h3>
                      {test.type === 'single'
                        ? renderRankingTable('Ranking', getRankingRows(test, 'single'), test.unit)
                        : (
                          <>
                            {renderRankingTable('Lewa strona', getRankingRows(test, 'left'), test.unit)}
                            {renderRankingTable('Prawa strona', getRankingRows(test, 'right'), test.unit)}
                            {renderRankingTable('Najmniejsza asymetria', getRankingRows(test, 'asymmetry'), '%')}
                          </>
                        )}
                    </div>
                  ))}
                </section>
              )}
            </>
          )}

          {seasonStatsEditorAthleteId !== null && (() => {
            const athlete = athletes.find(item => item.id === seasonStatsEditorAthleteId)
            if (!athlete) return null

            const editorMatches = matches
              .filter(
                match =>
                  (match.status ?? 'completed') === 'completed' &&
                  Boolean(seasonStatsDrafts[match.id])
              )
              .sort((a, b) => b.date.localeCompare(a.date))
            const isDefOrGk = athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'

            return (
              <div
                className="player-modal-overlay"
                role="presentation"
                onClick={closeSeasonStatsEditor}
              >
                <section
                  className="player-modal-card"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="season-stats-editor-title"
                  onClick={event => event.stopPropagation()}
                  style={{ maxWidth: 920 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div>
                      <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>
                        EDYCJA DANYCH MECZOWYCH
                      </div>
                      <h2 id="season-stats-editor-title" style={{ margin: '5px 0 0' }}>
                        {athlete.name} · {athlete.position}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="secondary"
                      aria-label="Zamknij edycję statystyk"
                      onClick={closeSeasonStatsEditor}
                      style={{ padding: '6px 10px' }}
                    >
                      ✕
                    </button>
                  </div>

                  <p className="muted" style={{ fontSize: 12, lineHeight: 1.5, margin: '10px 0 14px' }}>
                    Zmiany dotyczą poszczególnych meczów. Statystyki sezonu zostaną przeliczone, a dane meczu zaktualizowane.
                  </p>

                  {editorMatches.length === 0 ? (
                    <div className="empty-state">Brak rozegranych meczów do edycji.</div>
                  ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {editorMatches.map(match => {
                        const draft = seasonStatsDrafts[match.id]
                        const existingStat = match.playerStats.find(
                          stat => stat.athleteId === athlete.id
                        )
                        const fieldsEnabled = Boolean(existingStat) || draft.included

                        return (
                          <div key={match.id} className="slider-box">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <div>
                                <strong>{match.date} · vs {match.opponent}</strong>
                                <div className="small-label" style={{ marginTop: 3 }}>
                                  {match.matchType === 'friendly' ? 'Sparing' : 'Liga'} · Wynik {match.result}
                                </div>
                              </div>
                              {existingStat ? (
                                <span className="small-label">Dane zawodnika zapisane</span>
                              ) : (
                                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
                                  <input
                                    type="checkbox"
                                    checked={draft.included}
                                    onChange={event =>
                                      updateSeasonStatsDraft(match.id, { included: event.target.checked })
                                    }
                                  />
                                  Dodaj zawodnika do meczu
                                </label>
                              )}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10, marginTop: 12 }}>
                              <label>
                                <span className="small-label">Minuty</span>
                                <input
                                  className="field"
                                  type="number"
                                  min="0"
                                  max="5000"
                                  step="1"
                                  disabled={!fieldsEnabled}
                                  value={draft.minutes}
                                  onChange={event =>
                                    updateSeasonStatsDraft(match.id, { minutes: event.target.value })
                                  }
                                />
                              </label>
                              <label>
                                <span className="small-label">Bramki</span>
                                <input
                                  className="field"
                                  type="number"
                                  min="0"
                                  step="1"
                                  disabled={!fieldsEnabled}
                                  value={draft.goals}
                                  onChange={event =>
                                    updateSeasonStatsDraft(match.id, { goals: event.target.value })
                                  }
                                />
                              </label>
                              <label>
                                <span className="small-label">Asysty</span>
                                <input
                                  className="field"
                                  type="number"
                                  min="0"
                                  step="1"
                                  disabled={!fieldsEnabled}
                                  value={draft.assists}
                                  onChange={event =>
                                    updateSeasonStatsDraft(match.id, { assists: event.target.value })
                                  }
                                />
                              </label>
                              {isDefOrGk && (
                                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, paddingTop: 20 }}>
                                  <input
                                    type="checkbox"
                                    disabled={!fieldsEnabled}
                                    checked={draft.cleanSheet}
                                    onChange={event =>
                                      updateSeasonStatsDraft(match.id, { cleanSheet: event.target.checked })
                                    }
                                  />
                                  Czyste konto
                                </label>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <div className="muted" style={{ fontSize: 11, marginTop: 12 }}>
                    Po zapisaniu zmiany zostaną automatycznie zsynchronizowane z Supabase.
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                    <button type="button" className="secondary" onClick={closeSeasonStatsEditor}>
                      Anuluj
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={saveSeasonStatsEditor}
                      disabled={editorMatches.length === 0}
                    >
                      Zapisz statystyki
                    </button>
                  </div>
                </section>
              </div>
            )
          })()}

          {postMatchCommentTarget && (() => {
            const targetMatch = matches.find(match => match.id === postMatchCommentTarget.matchId)
            const targetPlayer = targetMatch
              ? getSortedMatchPlayers(targetMatch, athletes, true).find(
                  player => player.athlete.id === postMatchCommentTarget.athleteId
                )
              : undefined

            if (!targetMatch || !targetPlayer) return null

            const rating = getMatchPerformanceRating(targetPlayer.stat, targetPlayer.athlete)
            return (
              <div
                className="player-modal-overlay"
                role="presentation"
                onClick={() => setPostMatchCommentTarget(null)}
              >
                <section
                  className="player-modal-card"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="post-match-comment-title"
                  onClick={event => event.stopPropagation()}
                  style={{ maxWidth: 560 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div>
                      <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>
                        KOMENTARZ POMECZOWY · VS {targetMatch.opponent}
                      </div>
                      <h2 id="post-match-comment-title" style={{ margin: '5px 0 0' }}>
                        {targetPlayer.athlete.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="secondary"
                      aria-label="Zamknij komentarz pomeczowy"
                      onClick={() => setPostMatchCommentTarget(null)}
                      style={{ padding: '6px 10px' }}
                    >
                      ✕
                    </button>
                  </div>

                  <div className="slider-box" style={{ marginTop: 14 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12 }}>
                      <span>Pozycja: <strong>{targetPlayer.athlete.position}</strong></span>
                      <span>⏱️ <strong>{targetPlayer.stat.minutes ?? 0}&apos;</strong></span>
                      <span>⚽ <strong>{targetPlayer.stat.goals ?? 0}</strong></span>
                      <span>👟 <strong>{targetPlayer.stat.assists ?? 0}</strong></span>
                      <span>Ocena: <strong style={{ color: rating >= 8 ? '#86efac' : rating >= 6 ? '#fcd34d' : '#fca5a5' }}>{rating.toFixed(1)}</strong></span>
                    </div>
                  </div>

                  <div className="coach-feedback-box" style={{ marginTop: 12 }}>
                    <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, marginBottom: 5 }}>
                      💬 ODPOWIEDŹ ZAWODNIKA PO MECZU
                    </div>
                    <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>
                      {targetPlayer.stat.playerNote?.trim() || (
                        <span className="muted">Zawodnik nie dodał odpowiedzi w ankiecie pomeczowej.</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10, fontSize: 12 }}>
                      <span>🔥 Zaangażowanie: <strong>{formatMatchSelfRating(targetPlayer.stat.engagement)}</strong></span>
                      <span>⚽ Jakość gry: <strong>{formatMatchSelfRating(targetPlayer.stat.gameRating)}</strong></span>
                      <span>🔋 Zmęczenie: <strong>{formatMatchSelfRating(targetPlayer.stat.fatigue)}</strong></span>
                    </div>
                  </div>

                  <div className="coach-feedback-box" style={{ marginTop: 12 }}>
                    <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, marginBottom: 5 }}>
                      ✍️ KOMENTARZ TRENERA DLA ZAWODNIKA
                    </div>
                    <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>
                      {targetPlayer.stat.coachMatchPlayerNote || <span className="muted">Brak komentarza.</span>}
                    </div>
                  </div>

                  <label style={{ display: 'block', marginTop: 12 }}>
                    <span className="muted" style={{ fontSize: 12 }}>Twój komentarz pomeczowy dla zawodnika</span>
                    <textarea
                      className="field"
                      rows={4}
                      value={postMatchCommentDraft}
                      onChange={event => setPostMatchCommentDraft(event.target.value)}
                      placeholder="Dodaj krótką informację zwrotną po meczu..."
                    />
                  </label>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setPostMatchCommentTarget(null)}
                    >
                      Anuluj
                    </button>
                    <button type="button" className="primary" onClick={savePostMatchComment}>
                      Zapisz komentarz
                    </button>
                  </div>
                </section>
              </div>
            )
          })()}
          <footer style={{ padding: '22px 4px 12px', textAlign: 'center' }}>
            <button
              type="button"
              onClick={openStatsConsentInfo}
              style={{
                padding: 4,
                border: 0,
                background: 'transparent',
                color: '#a1a1aa',
                fontSize: 12,
                textDecoration: 'underline'
              }}
            >
              Zasady i zgoda na statystyki
            </button>
          </footer>
        </main>
      </div>
      {renderStatsConsentModal()}
      {renderToast()}
    </div>
  )
}

export default App