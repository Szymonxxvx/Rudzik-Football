import { useState } from 'react'
import { requestApi } from '@/api/client'
import type { Measurement } from '@/types/test'

export function PlayerTestComment({ measurement, canSave, onSaved }: {
  measurement: Measurement
  canSave: boolean
  onSaved: () => Promise<void>
}) {
  const [comment, setComment] = useState(measurement.playerComment ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function save() {
    setSaving(true)
    setMessage('')
    try {
      await requestApi('/api/test-comment', 'POST', { measurementId: measurement.id, comment })
      await onSaved()
      setMessage('Komentarz zapisany.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Nie udało się zapisać komentarza.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="result-box" style={{ marginTop: 10 }}>
      <label>
        <span className="muted">Twoja odpowiedź do wyniku z {measurement.date} (widoczna tylko dla trenera)</span>
        <textarea className="field" rows={2} maxLength={2000} value={comment} onChange={event => setComment(event.target.value)} />
      </label>
      <button type="button" className="secondary" disabled={!canSave || saving} onClick={() => void save()}>
        {saving ? 'Zapisywanie...' : 'Zapisz odpowiedź'}
      </button>
      {message && <div role="status">{message}</div>}
      {!canSave && <div className="muted">Poczekaj na synchronizację danych przed zapisaniem odpowiedzi.</div>}
    </div>
  )
}
