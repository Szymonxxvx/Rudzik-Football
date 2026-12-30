# Rudzik Football – instrukcje dla Copilota

Aplikacja do zarządzania drużyną piłkarską (React 19 + TypeScript + Vite, backend jako funkcje Vercel w `api/`, dane w Supabase). Język interfejsu i komunikatów: polski.

## Komendy

- `npm run dev` – serwer deweloperski (bez tras `api/`; do logowania użyj `vercel dev`)
- `npm run build` – `tsc -b` + build Vite
- `npm run lint` – ESLint
- `npm test` – Vitest (`tests/**/*.test.{ts,mjs}`)

Przed commitem uruchom build i testy.

## Struktura `src/`

| Folder | Zawartość |
|---|---|
| `types/` | Typy domenowe (`Athlete`, `MatchRecord`, `Challenge`, …) |
| `constants/` | Stałe: menu, formacje, klucze localStorage, teksty zgód |
| `api/` | **Jedyne** miejsce z `fetch` do `/api/*` (`client.ts`, `state.ts`, `auth.ts`, `consent.ts`) |
| `storage/` | Dostęp do `localStorage` |
| `utils/` | Czyste funkcje (sortowanie, daty, formatowanie, statystyki meczów, …) – bez Reacta, z testami |
| `store/` | Stan globalny w Zustand; komponenty subskrybują wąskie selektory |
| `hooks/` | `useAppController` – cała logika domenowa i efekty; zwraca obiekt `ctx` przekazywany do widoków |
| `components/layout/`, `components/shared/` | `RoleGate`, `CoachApp` (shell trenera) oraz komponenty wielokrotnego użytku |
| `styles/` | CSS wyniesiony z komponentów (`*Css.ts`) |
| `views/<Widok>/` | Jeden folder na widok z menu (Dashboard, Matches, Trainings, …) |

`src/App.tsx` jest cienki: `useAppController()` + wybór `RoleGate` / `PlayerPortal` / `CoachApp`. Nowa logika trafia do `useAppController`, store lub `utils/`, a nie do `App.tsx`.

## Zasady

- Importy z `src/` przez alias `@/` (np. `@/utils/dates`), nie przez `../../..`.
- Funkcje czyste trafiają do `utils/` i dostają test w `tests/`.
- Nie dodawaj `fetch` ani `localStorage` bezpośrednio w komponentach – używaj `api/` i `storage/`.
- Do selektorów Zustand używaj wąskich wyborów (`useStore(s => s.x)`), nie całego store.
- Ciężkie widoki ładuj przez `React.lazy` tylko tam, gdzie jest to już zrobione w `components/layout/CoachApp.tsx` (każdy lazy widok w osobnym `Suspense`).
- Klucz serwisowy Supabase i sekret sesji nigdy nie trafiają do kodu klienta (żadnych `VITE_` na sekrety).
- Refaktoryzacje nie zmieniają zachowania aplikacji; zmiany logiki robimy w osobnych commitach.
- Nie zostawiaj kopii zapasowych plików w repo – od tego jest git.
