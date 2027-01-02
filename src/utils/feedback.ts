import type { Athlete } from '@/types/athlete'
import type { Challenge } from '@/types/challenge'
import type { MatchRecord } from '@/types/match'
import type { Measurement, SportTest } from '@/types/test'
import type { PlayerTrainingWeekSurvey, TrainingNote } from '@/types/training'

export type FeedbackItem = {
  id: string
  athleteId: number
  athleteName: string
  title: string
  date: string
  detail: string
  version: string
}

export function getFeedbackItems(data: {
  athletes: Athlete[]
  challenges: Challenge[]
  matches: MatchRecord[]
  measurements: Measurement[]
  tests: SportTest[]
  trainingNotes: TrainingNote[]
  playerTrainingSurveys: PlayerTrainingWeekSurvey[]
}): FeedbackItem[] {
  const items: FeedbackItem[] = []
  const name = (athleteId: number) =>
    data.athletes.find(athlete => athlete.id === athleteId)?.name ?? `Zawodnik ${athleteId}`
  const add = (item: Omit<FeedbackItem, 'athleteName' | 'version'>, version: unknown) =>
    items.push({ ...item, athleteName: name(item.athleteId), version: JSON.stringify(version) })

  for (const challenge of data.challenges) {
    for (const entry of challenge.entries ?? []) {
      const runs = Array.isArray(entry.runs) ? entry.runs : []
      const status = entry.status === 'approved' ? 'Zatwierdzone'
        : entry.status === 'rejected' ? 'Odrzucone' : 'Zgłoszone'
      const detail = [
        status,
        entry.value !== undefined ? `Wynik: ${entry.value} ${challenge.unit ?? ''}` : '',
        entry.note ?? '',
        ...runs.map(run => `${run.date}: ${run.value} ${challenge.unit ?? ''} (${run.status})${run.note ? ` — ${run.note}` : ''}`)
      ].filter(Boolean).join('\n')
      add({
        id: `challenge:${challenge.id}:${entry.athleteId}`,
        athleteId: entry.athleteId,
        title: `Wyzwanie: ${challenge.title}`,
        date: entry.reviewedAt ?? entry.submittedAt ?? challenge.startDate ?? '',
        detail
      }, [entry.value, entry.completed, entry.note, entry.submittedAt, entry.status, entry.reviewedAt,
        Boolean(entry.proofImage || entry.proofPath),
        runs.map(run => [run.id, run.date, run.value, run.note, run.status, run.submittedAt, run.reviewedAt])])
    }
  }
  for (const measurement of data.measurements) {
    if (!measurement.enteredByPlayer && measurement.playerCommentUpdatedAt === undefined) continue
    const test = data.tests.find(item => item.id === measurement.testId)
    add({
      id: `measurement:${measurement.id}`,
      athleteId: measurement.athleteId,
      title: `Test: ${test?.name ?? `#${measurement.testId}`}`,
      date: measurement.playerCommentUpdatedAt ?? measurement.date,
      detail: [
        `Wynik: ${[...(measurement.attempts ?? []), ...(measurement.leftAttempts ?? []), ...(measurement.rightAttempts ?? [])].join(', ')} ${test?.unit ?? ''}`,
        measurement.playerComment ?? ''
      ].filter(Boolean).join('\n')
    }, [measurement.date, measurement.attempts, measurement.leftAttempts, measurement.rightAttempts,
      measurement.playerComment, measurement.playerCommentUpdatedAt])
  }
  for (const match of data.matches) {
    for (const stat of match.playerStats ?? []) {
      if (stat.gameRating === undefined && stat.engagement === undefined &&
          stat.fatigue === undefined && !stat.playerNote) continue
      add({
        id: `match:${match.id}:${stat.athleteId}`,
        athleteId: stat.athleteId,
        title: `Ankieta pomeczowa: ${match.opponent}`,
        date: match.date,
        detail: [
          `Gra: ${stat.gameRating ?? '—'}, zaangażowanie: ${stat.engagement ?? '—'}, zmęczenie: ${stat.fatigue ?? '—'}`,
          stat.playerNote ?? ''
        ].filter(Boolean).join('\n')
      }, [stat.gameRating, stat.engagement, stat.fatigue, stat.playerNote])
    }
  }
  for (const training of data.trainingNotes) {
    for (const entry of training.attendance ?? []) {
      if (entry.playerSelfEngagement === undefined && !entry.playerSelfNote) continue
      add({
        id: `training:${training.id}:${entry.athleteId}`,
        athleteId: entry.athleteId,
        title: `Trening: ${training.title}`,
        date: training.date,
        detail: [`Zaangażowanie: ${entry.playerSelfEngagement ?? '—'}`, entry.playerSelfNote ?? ''].filter(Boolean).join('\n')
      }, [entry.playerSelfEngagement, entry.playerSelfNote])
    }
  }
  for (const survey of data.playerTrainingSurveys) {
    add({
      id: `training-survey:${survey.id}`,
      athleteId: survey.athleteId,
      title: `Ankieta treningowa: ${survey.weekStart} – ${survey.weekEnd}`,
      date: survey.submittedAt,
      detail: [`Zaangażowanie: ${survey.engagement}`, survey.note ?? ''].filter(Boolean).join('\n')
    }, [survey.engagement, survey.note, survey.submittedAt])
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
}
