import type { AppController } from '@/hooks/useAppController'
import RastTest from '@/views/SportTests/RastTest'
import { BODY_PART_LABELS, TEST_BODY_PART_OPTIONS } from '@/constants/bodyParts'
import { TEST_CATEGORY_LABELS } from '@/constants/tests'
import type { SportTestCategory, TestCategoryFilter } from '@/types/test'
import { formatNumber } from '@/utils/format'
import { getSportTestCategory, getTestBodyPart } from '@/utils/sportTests'

export function SportTestsView({ ctx }: { ctx: AppController }) {
  const { activeAthletes, deleteTest, editTest, editingTestId, rastOpen, resetTestForm, saveRastMeasurement, saveTest, setRastOpen, setTestAllowPlayerEntry, setTestBodyPart, setTestCategoryView, setTestDescription, setTestDirection, setTestFormCategory, setTestName, setTestTeamNorm, setTestType, setTestUnit, testAllowPlayerEntry, testBodyPart, testCategoryView, testDescription, testDirection, testFormCategory, testName, testTeamNorm, testType, testUnit, tests, visibleTests } = ctx

  return (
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

        <label style={{ display: 'block', marginTop: 16 }}>
          <span className="muted">Opis ćwiczenia (widoczny dla zawodnika)</span>
          <textarea className="field" rows={3} maxLength={2000} value={testDescription} onChange={e => setTestDescription(e.target.value)} />
        </label>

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
                {test.description && <p style={{ whiteSpace: 'pre-wrap' }}>{test.description}</p>}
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
  )
}
