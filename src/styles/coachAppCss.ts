export const COACH_CSS = `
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
          .nav-item { gap: 5px; padding: 11px 5px; }
          .nav-icon { flex: 0 0 18px; width: 18px; font-size: 16px; }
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
      `
