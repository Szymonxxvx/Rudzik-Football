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

## Transfery

Transfery i zapotrzebowanie kadrowe są częścią dokumentu `payload` w istniejącym
`public.app_state`; nie wymagają nowej tabeli ani migracji SQL. Dostęp do nich ma
panel trenera. Zatwierdzenie przyjścia tworzy profil i PIN zawodnika. Po
potwierdzeniu odejścia profil zostaje oznaczony jako nieaktywny, a cele, wpisy
w wyzwaniach, wyniki testów, normy indywidualne, oceny formy i ankiety treningowe
zawodnika są trwale usuwane. Statystyki meczowe i obecności na treningach pozostają
zachowane. Nieaktywny zawodnik nie może się zalogować. Zasada dotyczy tylko nowo
zatwierdzanych odejść; wcześniejsze dane nie są automatycznie usuwane.
W przypadku wcześniejszego odejścia trener może osobno usunąć pozostałe dane
zawodnika przy jego wpisie na liście odejść, po potwierdzeniu operacji.

Zmiany korzystają z istniejącej synchronizacji oraz zapisu lokalnego przeglądarki.
Stan chmury i błędy są widoczne w aplikacji; po błędzie zapisu przycisk „Spróbuj
ponownie” ponawia wysłanie bieżących zmian. Lokalna kopia nie zastępuje dostępu
do API przy logowaniu ani nie zapewnia rozwiązywania konfliktów między trenerami.

## RAST

Szablon RAST znajduje się w testach fizycznych / szybkościowych. Dla aktywnego
zawodnika można zapisać sześć czasów z dystansu 35 m oraz opcjonalnie wykonać
pełny protokół z masą ciała. Wyniki i wszystkie wskaźniki są przechowywane w
historii pomiarów i synchronizowane w istniejącym stanie aplikacji; nie wymagają
nowej tabeli. Dane szczegółowe RAST, w tym masa ciała, są dostępne trenerowi
i danemu zawodnikowi, a innym zawodnikom udostępniana jest tylko suma czasów.
Ocena FI obejmuje wartość 10 W/s w grupie „Wysokie zmęczenie (≥10 W/s)”.

## Kontuzje i powrót do gry

Po wdrożeniu API uruchom `supabase/migrations/202612160001_return_to_play.sql`
w Supabase SQL Editor. Tabela ma włączone RLS i jest dostępna wyłącznie przez
serwerowe API z kluczem service-role: trener widzi historię, a zalogowany
zawodnik tylko własne wpisy i może zmieniać wyłącznie realizację oraz dodawać
raporty. Zmiany w tym samym planie są kontrolowane wersją; w razie konfliktu
należy odrzucić lokalną zmianę, odświeżyć dane i wprowadzić ją ponownie.

Bez tabeli lub po utracie połączenia aplikacja pokazuje błąd. Niezapisana
zmiana pozostaje tylko w pamięci otwartej karty (nie w localStorage); można
ponowić zapis po przywróceniu połączenia. Zamknięcie lub odświeżenie karty
powoduje jej utratę. Synchronizacja i uwierzytelnianie wymagają działających
tras API; sam serwer Vite ich nie udostępnia. Zewnętrzny link do obrazu może
ujawnić dostawcy obrazu adres IP użytkownika.

## Odpowiedzi zawodników i opisy

Panel „Odpowiedzi” pokazuje także starsze, zachowane zgłoszenia wyzwań,
wyniki testów zawodników, ankiety pomeczowe i odpowiedzi po treningach.
Pozycje bez zapisanego statusu są nieprzejrzane; trener oznacza je ręcznie.
Zmiana odpowiedzi lub decyzji ponownie oznacza pozycję jako nieprzejrzaną.
Statusy są przechowywane w `app_state`, bez dodatkowej migracji. Usunięcie
rekordu źródłowego usuwa go również z tej listy.

Opis meczu i opis ćwiczenia są częścią tego samego dokumentu `app_state`.
Opis meczu jest widoczny dla zawodników. Dawniejsze opisy zapisane w polu
prywatnej notatki trenera nie są automatycznie ujawniane; można je osobno
przenieść do nowego pola opisu. Komentarz do wyniku testu może zapisać jego
autor po synchronizacji wyniku; widzą go wyłącznie autor i trener. Nie jest
on zapisywany w lokalnej kopii pomiarów przeglądarki.

Dostęp do `app_state` nadal wymaga wdrożenia wymienionej wyżej migracji RLS.
API odrzuca zapis, jeśli wykryje starszą wersję danych; przed odświeżeniem
należy zachować niezapisane zmiany. Sprawdzenie i zapis całego dokumentu nie
są atomowe, więc nie eliminują wszystkich konfliktów równoczesnych sesji.

## Skład i stałe fragmenty gry

Trener może ukryć skład przy tworzeniu, edycji lub na liście meczów. Dopóki
skład jest ukryty, API nie zwraca zawodnikom formacji, ról, pozycji, minut
ani wariantów SFG; trener nadal je widzi i może odkryć przełącznikiem.
Warianty SFG tworzy się na liście meczów, wybierając zawodnika z pierwszego
składu i klikając boisko lub zmieniając współrzędne suwakami. Pionki osób
usuniętych z XI są ukrywane, ale pozostają w wariancie i wracają po ponownym
przypisaniu do składu. Warianty wraz z notatkami są widoczne zawodnikom po
odkryciu składu.
Rożne przybliżają właściwą bramkę; przy rzucie wolnym trener wybiera bramkę
(domyślnie przeciwnika). Przycisk pełnego boiska pozwala wrócić do całego
planu. Pionki można przeciągać dotykiem, a dokładne położenie ustawić suwakami.
Strona rozegrania (domyślnie lewa, patrząc na boisko) określa bliższy i dalszy
słupek. Przyciski ustawiają zawodnika w strefie, a legenda pokazuje zawodników
aktualnie znajdujących się w danej strefie; przeciągnięcie zmienia legendę.

Nowe pola są przechowywane w istniejącym `app_state`; migracja nie jest
potrzebna. Lokalna kopia ukrytego składu nie zawiera powyższych danych,
więc pełny podgląd trenera po ponownym otwarciu wymaga synchronizacji.
Ukrycie nie cofa informacji wcześniej pobranych lub zapamiętanych przez
zawodnika; otwarte sesje pobierają aktualizację podczas synchronizacji.

Pseudonimy i PIN-y nie anonimizują danych o zdrowiu. Przed użyciem administrator
musi ustalić właściwą podstawę prawną i zasady informowania, przechowywania
oraz usuwania takich danych; dotychczasowa zgoda na statystyki nie stanowi
automatycznie zgody na przetwarzanie danych o zdrowiu. Trener może trwale usunąć
poszczególne wpisy wraz z planem i raportami w panelu kontuzji. Przed usunięciem
profilu zawodnika należy usunąć jego historię kontuzji; przy niedostępnej bazie
kontuzji usuwanie profilu jest zablokowane.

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
