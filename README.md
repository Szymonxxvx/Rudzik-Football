# React + TypeScript + Vite

## Secure Supabase access

Cloud access is handled by the Vercel API under `api/`. Do not add the service-role
key or the session secret to client-side variables (for example, variables prefixed
with `VITE_`).

Before enabling the new API, add these environment variables in Vercel for every
deployment environment that will serve the app:

- `SUPABASE_URL` — the Supabase project URL.
- `SUPABASE_SERVICE_ROLE_KEY` — the project service-role key; keep it server-only.
- `APP_SESSION_SECRET` — a securely generated random secret of at least 32 characters.

Before deploying, use the currently deployed app to change the coach PIN to at
least 8 characters. The API rejects shorter coach PINs so the old default or a
four-digit coach PIN cannot be used after the migration.

Deploy the API and verify the environment variables are present, then run
`supabase/migrations/202612050001_lock_app_state.sql` in the Supabase SQL Editor.
That migration removes client access to `public.app_state`; running it before the
API is available will temporarily stop application synchronization. Until the
migration is applied, direct access to the table remains governed by its existing
policies.

The application no longer trusts consent timestamps supplied by browser storage.
Players whose consent exists only in older local storage will be asked to confirm
once more; the new acceptance is recorded server-side.

Use a Vercel deployment or `vercel dev` to exercise API-backed login locally;
the Vite development server alone does not provide the Vercel API routes.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
