import { useState } from 'react'
import type { AppController } from '@/hooks/useAppController'
import { getFeedbackItems } from '@/utils/feedback'

export function FeedbackView({ ctx }: { ctx: AppController }) {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const items = getFeedbackItems(ctx)
  const unread = items.filter(item => ctx.feedbackRead[item.id] !== item.version)
  const visible = unreadOnly ? unread : items

  return (
    <section className="panel">
      <h2>Odpowiedzi zawodników</h2>
      <p className="muted">Zgłoszenia wyzwań, wyniki testów oraz odpowiedzi po meczach i treningach. Nieprzejrzane: {unread.length}.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="secondary" onClick={() => setUnreadOnly(value => !value)}>
          {unreadOnly ? 'Pokaż wszystkie' : 'Tylko nieprzejrzane'}
        </button>
        <button type="button" className="secondary" disabled={!unread.length} onClick={() =>
          ctx.setFeedbackRead(current => ({
            ...current,
            ...Object.fromEntries(unread.map(item => [item.id, item.version]))
          }))
        }>Oznacz wszystkie jako przejrzane</button>
      </div>
      {visible.length === 0 && <div className="empty-state">Brak odpowiedzi do wyświetlenia.</div>}
      {visible.map(item => {
        const isRead = ctx.feedbackRead[item.id] === item.version
        return (
          <div className="test-card" key={item.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <strong>{item.title}</strong>
                <div className="muted">{item.athleteName} · {item.date} · {isRead ? 'Przejrzane' : 'Nieprzejrzane'}</div>
                <p style={{ whiteSpace: 'pre-wrap' }}>{item.detail}</p>
              </div>
              {!isRead && <button type="button" className="secondary" onClick={() =>
                ctx.setFeedbackRead(current => ({ ...current, [item.id]: item.version }))
              }>Oznacz jako przejrzane</button>}
            </div>
          </div>
        )
      })}
    </section>
  )
}
