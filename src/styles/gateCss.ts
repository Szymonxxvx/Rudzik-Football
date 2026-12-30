export const GATE_CSS = `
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
        `
