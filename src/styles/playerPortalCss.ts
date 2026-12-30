export const PLAYER_PORTAL_CSS = `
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
        `
