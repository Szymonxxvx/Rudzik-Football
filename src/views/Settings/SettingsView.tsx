import type { AppController } from '@/hooks/useAppController'

export function SettingsView({ ctx }: { ctx: AppController }) {
  const { asymmetrySettings, coachPin, exportBackupFile, importBackupFile, latePenaltyPerSession, pullFromCloud, setAsymmetrySettings, setCoachPin, setLatePenaltyPerSession, showToast } = ctx

  return (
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
  )
}
