import { GATE_CSS } from '@/styles/gateCss'
import type { AppController } from '@/hooks/useAppController'

export function RoleGate({ ctx }: { ctx: AppController }) {
  const { cloudErrorMsg, cloudStatus, gateCoachPinError, gateCoachPinInput, handleCoachGateLogin, openPlayerPortal, openStatsConsentInfo, renderStatsConsentModal, renderToast, roleGateStep, setGateCoachPinError, setGateCoachPinInput, setRoleGateStep } = ctx

  return (
    <div className="app-shell" style={{ padding: '42px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <style>{GATE_CSS}</style>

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
