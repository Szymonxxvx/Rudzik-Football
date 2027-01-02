import { describe, expect, it } from 'vitest'
import { getFeedbackItems } from '../src/utils/feedback'
import type { Athlete } from '../src/types/athlete'
import type { Challenge } from '../src/types/challenge'
import type { MatchRecord } from '../src/types/match'
import type { Measurement } from '../src/types/test'
import type { TrainingNote } from '../src/types/training'

describe('coach feedback', () => {
  it('includes historical and inactive sources without position or active filters', () => {
    const items = getFeedbackItems({
      athletes: [{ id: 1, name: 'A', position: 'Napastnik', inactive: true }] as Athlete[],
      challenges: [{
        id: 1, title: 'Bieg', active: false, mode: 'completion',
        entries: [{ athleteId: 1, completed: true, submittedAt: '2026-01-01', note: 'Gotowe' }]
      }] as Challenge[],
      matches: [{
        id: 2, date: '2026-01-02', opponent: 'B',
        playerStats: [{ athleteId: 1, goals: 0, assists: 0, playerNote: 'Mecz' }]
      }] as MatchRecord[],
      measurements: [{
        id: 3, athleteId: 1, testId: 4, date: '2026-01-03',
        attempts: [10], leftAttempts: [], rightAttempts: [], enteredByPlayer: true
      }] as Measurement[],
      tests: [],
      trainingNotes: [{
        id: 5, date: '2026-01-04', title: 'Trening',
        attendance: [{ athleteId: 1, present: true, playerSelfNote: 'Trening' }]
      }] as TrainingNote[],
      playerTrainingSurveys: []
    })
    expect(items.map(item => item.id)).toEqual([
      'training:5:1', 'measurement:3', 'match:2:1', 'challenge:1:1'
    ])
    expect(items.every(item => item.athleteName === 'A')).toBe(true)
    expect(items.find(item => item.id === 'challenge:1:1')?.detail).toContain('Gotowe')
  })

  it('changes the same item version when a test comment is edited', () => {
    const measurement: Measurement = {
      id: 1, athleteId: 1, testId: 1, date: '2026-01-01',
      attempts: [1], leftAttempts: [], rightAttempts: [], enteredByPlayer: true
    }
    const state = {
      athletes: [], challenges: [], matches: [], tests: [], trainingNotes: [],
      playerTrainingSurveys: [], measurements: [measurement]
    }
    const before = getFeedbackItems(state)[0]
    const after = getFeedbackItems({
      ...state,
      measurements: [{ ...measurement, playerComment: 'Komentarz', playerCommentUpdatedAt: '2026-01-02T10:00:00Z' }]
    })[0]
    expect(after.id).toBe(before.id)
    expect(after.version).not.toBe(before.version)
    expect(after.detail).toContain('Komentarz')
  })

  it('updates one challenge item after review without storing proof images in read status', () => {
    const challenge = {
      id: 1, title: 'Bieg', startDate: '2026-01-01', active: true, mode: 'completion',
      entries: [{ athleteId: 1, completed: true, submittedAt: '2026-01-01', note: 'Gotowe', proofImage: 'private-image' }]
    } as Challenge
    const state = {
      athletes: [], challenges: [challenge], matches: [], tests: [], trainingNotes: [],
      playerTrainingSurveys: [], measurements: []
    }
    const before = getFeedbackItems(state)[0]
    const after = getFeedbackItems({
      ...state,
      challenges: [{
        ...challenge,
        entries: [{ ...challenge.entries[0], status: 'approved', reviewedAt: '2026-01-02T10:00:00Z' }]
      }]
    })[0]
    expect(after.id).toBe(before.id)
    expect(after.version).not.toBe(before.version)
    expect(after.version).not.toContain('private-image')
    expect(after.detail).toContain('Gotowe')
  })
})
