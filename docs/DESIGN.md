# Horse Manager — Design Document

| | |
|---|---|
| **Version** | 1.0 |
| **Date** | 27 November 2026 |
| **Scope** | Tasks 1–5 implemented; the final hardening pass is implemented. Task 6 (comparison) designed but not implemented. |
| **Stack** | Vite · React · TypeScript · Material UI · TanStack Query · React Hook Form · zod · Vitest |

---

## 1. Overview

### 1.1 Purpose

Horse Manager is a small administrative web application for viewing, editing and adding horses held by a REST API (`localhost:3016`). It is intended for a handful of non-technical staff, not a large public user base.

### 1.2 Guiding principles

1. **Simple and familiar.** Plain language, standard controls, no new interaction paradigms.
2. **Proportionate engineering.** Small scale, so no global state library, no premature abstraction, and scalability is not a primary concern.
3. **Let libraries do the heavy lifting.** Prefer popular, well-supported, free libraries over custom code, without making the application bloated.
4. **Derive, don't duplicate.** Anything computable from existing data (classification, food options) is computed, not stored.
5. **Validate at the boundary.** Data from the API is parsed and normalised once, on arrival.
6. **Never lose user input,** and never repeat a write silently.

### 1.3 Scope

| Task | Status | Notes |
|---|---|---|
| 1. List horses (10 per page) | Implemented | Table with client-side pagination |
| 2. Display details | Implemented | The table is the details view (§5, Task 2) |
| 3. Classification | Implemented | Height-based rather than weight-based (§5, Task 3) |
| 4. Edit a horse | Implemented | Dialog form with validation |
| 5. Add a horse | Implemented | Same form as edit |
| 6. Compare two horses | **Not implemented** | Nice-to-have, deferred because of the time constraint. Intended approach in §5, Task 6. |

---

## 2. API behaviour

Observed against the supplied container (`firstaml/horse-test`) on 27 November 2026.

| # | Observation | Design consequence |
|---|---|---|
| A1 | `GET /horse` returns **complete** horse objects, identical in shape to `GET /horse/{id}`. | The list is sufficient for every view. `GET /horse/{id}` is not needed. |
| A2 | Seed data: heights 180.66–205.44, weights 400–500.23. Values are **decimals**. Heights are consistent with **centimetres**. | Height is treated as cm and weight as kg. Numeric inputs accept decimals. |
| A3 | `PUT /horse` returns the new id as a bare JSON string (`"9c7d…"`). | Create parses a JSON string, not an object. |
| A4 | `PUT /horse` with a missing or empty name returns `400` with a **plain-text** body: `Must provide a name`. | The server enforces name as required. The client validates first and falls back to displaying the server text. |
| A5 | Malformed JSON or a non-GUID id returns `400` with `application/problem+json` containing an `errors` map. | The error layer handles two body formats (§6.5). Ids are GUIDs. |
| A6 | `PUT /horse/{id}` **replaces** the whole record. A body of `{"name":"Probe"}` set `profile` to `null`. | Every save must send the complete known record. |
| A7 | Omitted fields come back as `null`. Empty objects (`"physical": {}`) are accepted, and the response fills `favouriteFood`, `height` and `weight` with `null`. | "Cleared" means omitted. The client normalises `null` to "missing". |
| A8 | Unknown properties in a PUT body are discarded by the server. | The server schema is fixed. Properties added in future must be round-tripped by the client (§7.3). |
| A9 | `OPTIONS /horse` returned `204` with `Access-Control-Allow-Origin: *` and `Access-Control-Allow-Methods: PUT`, and **no** `Access-Control-Allow-Headers`. | A browser JSON `PUT` needs `content-type` permitted, so cross-origin writes would probably be blocked. The probe sent no `Access-Control-Request-Headers`, so this is inconclusive. A same-origin dev proxy removes the question (§6.5). |
| A10 | Twenty consecutive `GET /horse` calls: all `200`, 2–6 ms. | The local API is fast and reliable, so slow and failing paths cannot be exercised against it. They are simulated with MSW (§10). |

**Not verified** (handled defensively): the status for a well-formed but unknown GUID, whitespace-only names, duplicate names, maximum field lengths, and whether data resets when the container restarts.

---

## 3. Requirements review

Gaps, contradictions and risks found in the brief, and how each is resolved.

| ID | Finding | Resolution |
|---|---|---|
| R1 | **Task 2 and Task 4 overlap.** Task 2 says a click presents all details and that blanks show "-" in "view mode". Task 4 needs an edit form. | The table is the view mode and shows every field with "-" for blanks. A row click opens the edit dialog. Rationale in §5, Task 2. |
| R2 | **Task 3 is a business rule (weight) that does not match domain convention.** A 400 kg threshold misclassifies light riding horses (commonly cited as roughly 380–550 kg). Several breeds (Arabian, Quarter Horse, Morgan) are horses regardless of height. | Classify by height, the standard convention, behind a single function that takes the whole profile, so the weight rule can be substituted in one place. §5, Task 3. |
| R3 | **The classification boundary is undefined.** "14.2hh" means 14 hands 2 inches (58 in ≈ 147.3 cm), not 14.2 as a decimal. | Pony if height ≤ 148 cm, horse if > 148 cm, unknown if no height. |
| R4 | **Units are unstated** for height. | Centimetres, supported by the data (A2). Units appear in labels and headers. |
| R5 | **The API has no delete.** A typo on Add would be permanent if names were read-only. | Names are editable (§5, Task 4). |
| R6 | **Save is a full replace** (A6). Sending only edited fields would erase the rest, and properties added to the API later would be erased too. | Build every payload from the latest cached horse plus form values (§7.3). |
| R7 | **Create is not idempotent** (`PUT /horse` makes a new horse). A double-click or an automatic retry can create duplicates. | Disable submit while pending. Never retry writes automatically. On ambiguous failure, ask the user to check the list. |
| R8 | **Add returns only an id** (A3), so "add to local state" must build the row from the submitted payload. | Update the query cache with the payload plus the returned id. Focus-triggered refetch reconciles later. |
| R9 | **Pagination hides new rows.** After Add, the new horse may be on another page. | API order is kept, so the new horse is last. The table jumps to the last page. |
| R10 | **The API has no pagination.** | "10 at a time" is applied client-side. |
| R11 | **Favourite food has no option source** and "add option" reintroduces spelling variants. | Options are derived from loaded horses, matched case-insensitively. A typed value that matches an existing option snaps to that spelling. |
| R12 | **Validation bounds are unspecified**, and tight bounds could block edits to existing horses. | Generous sanity bounds (§5, Task 4). All seed values fall inside them. |
| R13 | **Error responses are inconsistent** (A4, A5). | A single error normaliser produces one user-safe message. |
| R14 | **CORS is uncertain** (A9). | Same-origin dev proxy. |
| R15 | **Concurrent edits** are last-write-wins. The API has no version field or ETag. | Accepted for a few-user admin tool. Mitigated by refetch on window focus. |
| R16 | **Clickable rows are inaccessible** to keyboard and screen-reader users. | Row click for mouse users plus an explicit Edit button. |
| R17 | **Once classification exists, the list contains ponies.** | Page title "Horses & ponies". The button stays "Add horse", matching the brief. |
| R18 | **Scope against a 3–5 hour budget.** | Task 6 is deferred; everything else is in scope. |

---

## 4. Technology decisions

### 4.1 Framework and language
Vite with React and TypeScript (`strict`). There is one screen with dialogs, so no router is required.

### 4.2 UI library: Material UI (MUI) v9, core components

| Option | Table and pagination | Inputs | Assessment |
|---|---|---|---|
| **MUI core** | `Table` + `TablePagination` | `TextField`, `Autocomplete` (`freeSolo`), `Dialog`, `Snackbar` | **Selected** |
| MUI + MUI X DataGrid | Sorting, filtering, overlays built in | As above | Heavier and overkill for four columns. Upgrade path. |
| Ant Design | Built-in | Built-in form and tags select | Most complete, heaviest. Its form system overlaps React Hook Form. |
| Mantine | `Table` without pagination (separate component) | Strong inputs. Creatable select needs `Combobox` composition. | Reasonable alternative |
| Headless (Radix/shadcn + TanStack Table) | Headless | Headless | Excluded by requirement |

*(Alternatives were assessed from general knowledge, not re-verified.)*

**Rationale.** The only fiddly control, a searchable select that can create options, is a documented MUI pattern. The table needs only pagination, and a semantic `<table>` is more accessible than a grid-role widget. MUI is widely used, extensively documented and free (MIT).

**Trade-offs.**
- It is not the lightest option. A modest bundle cost is accepted in exchange for far less custom code.
- MUI v9 (April 2026) removed many deprecated props: `TextField` `InputProps`/`inputProps`, `Autocomplete` `renderTags`, `ListboxComponent`, `Dialog` `disableEscapeKeyDown`, and system props on `Box`/`Stack`/`Typography`. Code must use `slotProps`/`slots`, `sx` and the `reason` argument of `onClose`. TypeScript flags most violations.
- The domain, API and state layers do not import MUI, so replacing it would be confined to the UI components.
- DataGrid becomes appropriate when sorting, filtering by type or many more columns are needed.

### 4.3 State management: TanStack Query plus local state

The horse list is **server state**, a cache of remote data, not global client state. A query cache handles it better than Redux, MobX or Context.

| State | Owner |
|---|---|
| Horse list | TanStack Query cache, key `['horses']` |
| Current page | `useState` in `HorsesPage` |
| Open dialog (`none`, `add`, or `edit` + id) | `useState` |
| Form fields | React Hook Form |
| Food options, horse type | Derived (pure functions, `useMemo`) |

**Rejected:** `useEffect` + `fetch` + `useState` (no cache, race conditions, hand-rolled retry); SWR (weaker mutation and cache-update ergonomics); Redux/Zustand/Context (no shared client state exists).

**Configuration**
- Queries: `staleTime` 30 s, refetch on window focus, up to 2 retries with exponential backoff, **no retry on 4xx**.
- Mutations: **`retry: false`**.
- Add: `setQueryData(['horses'], old => [...old, newHorse])`. Edit: replace the item with the server's response. No immediate list refetch.

### 4.4 Forms and validation: React Hook Form + zod
One zod schema provides form validation, TypeScript types (`z.infer`) and parsing of API responses. Native browser validation was rejected (inconsistent tooltips, no schema reuse).

### 4.5 HTTP: `fetch` wrapper and dev proxy
- A small `request()` helper, no axios.
- It merges the caller's `AbortSignal` with a **10 s timeout** (`AbortSignal.any`, `AbortSignal.timeout`).
- It throws a typed `ApiError` with `kind` of `network`, `timeout`, `http` or `parse`.
- **Error normalisation (A4, A5):** read the body as text. For `application/problem+json`, flatten the `errors` map (fall back to `title`). For `text/plain`, use the text. Otherwise use a generic message. Raw bodies are never shown.
- Base URL from `VITE_API_BASE_URL`, default `/api`.
- Dev and preview proxy (R14):

```ts
// vite.config.ts
const proxy = {
  '/api': { target: 'http://localhost:3016', changeOrigin: true, rewrite: (p: string) => p.replace(/^\/api/, '') },
};
export default defineConfig({ plugins: [react()], server: { proxy }, preview: { proxy } });
```

The proxy applies to development and preview only. A deployment would serve the app and API from one origin, or the API would enable CORS properly.

### 4.6 Testing: Vitest + React Testing Library + user-event + MSW (jsdom)
- Vitest reuses Vite's configuration and is fast.
- RTL and user-event exercise behaviour users see, not implementation.
- **MSW** makes failures, delays and incomplete payloads deterministic. The local API is fast and reliable (A10), so these paths cannot be provoked any other way.
- jsdom keeps the repository runnable without browser binaries.
- Setup: `@testing-library/dom` installed explicitly (RTL v16 peer); `onUnhandledRequest: 'error'`; a `renderApp()` helper creating a fresh `QueryClient` per test (`retry: false`, `gcTime: 0`).

### 4.7 Tooling
ESLint, Prettier and `tsc`. Scripts: `dev`, `build`, `preview`, `test`, `test:watch`, `lint`, `typecheck`, `format`.

### 4.8 Versions (as of 28 November 2026; exact versions pinned in `package.json`)

| Package | Expected |
|---|---|
| `react`, `react-dom` | `19.3.1` |
| `vite`, `@vitejs/plugin-react` | `8.4.0`, `6.3.0` |
| `typescript` | `6.0.3` |
| `@mui/material`, `@mui/icons-material` | `9.6.0`, `9.6.0` |
| `@emotion/react`, `@emotion/styled` | `11.14.0`, `11.14.1` |
| `@tanstack/react-query` | `5.108.4` |
| `react-hook-form`, `zod`, `@hookform/resolvers` | `7.92.0`, `4.6.7`, `5.9.2` |
| `vitest`, `jsdom`, `msw` | `5.1.2`, `31.0.1`, `2.15.0` |
| `@testing-library/react`, `/dom`, `/user-event`, `/jest-dom` | `16.3.3`, `10.4.2`, `14.6.13`, `8.0.0` |
| `eslint`, `@eslint/js`, `typescript-eslint` | `10.16.0`, `10.0.1`, `8.74.0` |
| `prettier` | `3.10.1` |

---

## 5. Design by task

### Task 1 — List horses

MUI `Table` with client-side pagination (`TablePagination`), 10 rows per page.

| Aspect | Specification |
|---|---|
| Columns | Name · Favourite food · Height (cm) · Weight (kg) · Type · Actions (Edit). `id` is never displayed; it is the React key. |
| Order | API order, no sorting. The newest horse is therefore last. |
| Blank values | `-` |
| Page size | Fixed at 10. A single `rowsPerPageOptions` entry hides the selector (the default offers 5/10/25). |
| Page clamping | If the row count shrinks below the current page, clamp to the last valid page. |
| Loading | 10 skeleton rows |
| First-load error | Inline alert with **Retry** |
| Background refetch error | Keep showing the last good data and show a "Couldn't refresh" notice |
| Empty list | Message with an **Add horse** call to action |
| Unusable records | Records without a valid `id` are skipped. A notice reads "N records couldn't be displayed." |

**Acceptance:** 25 horses give three pages (10, 10, 5) and no page-size control. A horse with `profile: null` renders `-` in every data cell. With the API down, Retry recovers once it returns.

### Task 2 — Display details

**Decision:** the table is the details view. Each row shows every field, and a row click opens the edit dialog.

**Why a table rather than a separate detail screen**
- The record has four fields, so all of it fits on one row. A second screen would add navigation and no information.
- **Missing data is easy to spot.** Every blank renders as `-` in a column, so gaps are visible at a glance across all horses. A per-horse detail view would require opening each record to find incomplete ones.
- It keeps the interface to one screen, matching the "no new paradigms" principle.

**Rules**
- A value is *blank* if it is `null`, `undefined`, `""` or whitespace-only. Blank displays as `-`. **`0` is not blank.** One `isBlank()` helper is used everywhere.
- Units appear in headers, not cells.

**Residual risk.** The brief's wording ("click → presented with all the details") is met by the table rather than a dialog. If more properties are added, the row could open a read-only dialog with an Edit action (`mode: 'view' | 'edit'`).

### Task 3 — Classification

Type is derived from **height** and never stored or sent to the API.

| Result | Condition |
|---|---|
| Pony | height ≤ 148 cm |
| Horse | height > 148 cm |
| Unknown (`-`) | no height, non-finite, or ≤ 0 |

**Why height rather than weight**
- The conventional dividing line is 14.2 hands. The FEI expresses it as 148 cm.
- Sources differ slightly on whether exactly 148 cm is "under" or "at" the limit, so the boundary is stated as a convention.
- A 400 kg weight threshold would classify lighter riding horses as ponies, and no single measurement is perfect: some breeds are horses at any height, and some large ponies exceed the line. Height is the standard convention, not a taxonomy.
- The brief presents the weight rule as a business decision. The implementation therefore isolates the rule in one function so it can be changed without touching call sites.

```ts
// domain/classify.ts — the only place the rule lives
export const PONY_MAX_HEIGHT_CM = 148;
export type EquineType = 'horse' | 'pony' | 'unknown';

export function classify(profile?: Profile | null): EquineType {
  const h = profile?.physical?.height;
  if (h == null || !Number.isFinite(h) || h <= 0) return 'unknown';
  return h <= PONY_MAX_HEIGHT_CM ? 'pony' : 'horse';
}
```

**UI:** a Type column, plus a live helper under the Height field ("Classified as: Pony"). All four seed horses exceed 148 cm and therefore classify as horses.

**Acceptance:** 147.99 and 148 → pony; 148.01 → horse; `undefined`, `null`, `0`, `NaN` → unknown.

### Task 4 — Edit a horse

A row click or the Edit button opens a dialog containing the shared `HorseForm`.

| Field | Control | Rules |
|---|---|---|
| Name | Text | **Required**, trimmed, 1–60 characters |
| Favourite food | `Autocomplete` (`freeSolo`), searchable, clearable | Optional, trimmed, ≤ 60 characters |
| Height (cm) | Number input, decimals allowed (`step="any"`) | **Required**, 30–250 |
| Weight (kg) | Number input, decimals allowed | **Required**, 10–2000 |
| `id` | Not rendered | Never editable |

**Name is editable.** The API offers no delete (R5), so a mistake made when adding a horse could otherwise never be corrected. A horse is identified by `id`, so renaming does not affect identity or the cache.

The numeric bounds are sanity checks, not business rules, wide enough for miniature horses to the heaviest draught breeds. All seed values are within them.

**Favourite food**
- Options come from `buildFoodOptions(horses)`: distinct values compared case-insensitively after trimming and whitespace collapse. The first-seen spelling is canonical. Sorted alphabetically.
- Typing filters the list.
- If no case-insensitive match exists, an `Add "xyz"` entry appears. The text is kept as typed (trimmed); no forced casing, which would mangle entries such as "fish & chips".
- If the text matches an existing option it snaps to that spelling, so saving a horse stored as `hot chips` may normalise it to `Hot Chips`.
- Options are derived, so an added option persists only once a horse uses it. Variants cannot be eliminated completely.

**Form behaviour**
- Form state holds **strings**. Numbers are parsed once, in the schema, which avoids `NaN` and empty-string problems.
- Validate on blur, revalidate on change, focus the first invalid field on submit.
- Save is disabled while pending and, in edit mode, while nothing has changed. It is never disabled merely because the form is invalid.
- Backdrop click does not close the dialog (protects unsaved input). Escape and Cancel close it unless a save is in flight.
- The form is remounted per horse (`key={horse.id}`) so values cannot leak between horses.

**Save flow**
1. Build the payload from the **latest cached horse** plus form values, excluding `id` (§7.3).
2. `PUT /horse/{id}`.
3. On success, replace the cached row with the server response, close the dialog and show a confirmation. If the response is unusable, merge payload and id instead.
4. On failure the dialog stays open, input is preserved and an inline error appears (§8).

**Acceptance:** empty name, height or weight blocks submit and sends no request; unedited fields (including any added to the API later) survive a save; a `500` leaves the dialog open with values intact.

### Task 5 — Add a horse

- **Entry point:** an "Add horse" button above the table.
- **Form:** the same dialog and `HorseForm` in `add` mode. Name, height and weight are required; favourite food is optional.
- **Create:** `PUT /horse`. The response is a bare JSON string id (A3). The new row is `{ id, ...payload }`, appended to the cache.
- **After success:** close the dialog, jump to the last page, show "Added *name*" in an `aria-live` snackbar.
- **Duplicate names** are permitted; the brief does not forbid them.
- **Duplicate protection (R7):** exactly one request per submission, and no automatic retry.

**Acceptance:** a rapid double-click sends one request; the new horse is visible on the page the table navigates to; the request body has no `id`.

### Task 6 — Compare two horses (not implemented)

Deferred as a nice-to-have given the time constraint. The intended approach:

- **Flow:** each row has a Compare button. The first press enters a "picking" state with a banner ("Choose a horse to compare with *X*") and a Cancel action. Choosing a second horse opens a dialog; choosing the same horse again cancels.
- **State:** a small pure reducer with `idle`, `picking` and `comparing` states, holding **ids, not objects**, so edits stay current.
- **Dialog:** side-by-side columns for the two horses, showing name, type, favourite food, height and weight.
- **Percent change:** shown under the second horse for height and weight, relative to the first: `(B − A) / A × 100`, signed, one decimal, labelled "vs *first horse's name*". Shown as `-` when either value is missing or the baseline is zero.
- **Presentation:** neutral colour with an arrow and text, because larger is not "better".
- **Testing:** unit tests for the reducer and percentage function, plus one integration test.

An alternative is checkbox selection ("select two, press Compare"), which maps more literally to the brief's wording.

---

## 6. Architecture

### 6.1 Structure

```
src/
  api/
    http.ts            # request(), ApiError, timeout/abort, error normalisation
    schemas.ts         # zod: Horse (loose), parseHorses(), parseCreatedId()
    horses.ts          # fetchHorses, createHorse, updateHorse
  app/
    ErrorBoundary.tsx  # top-level render-error fallback
    queryClient.ts     # shared TanStack Query configuration
  domain/              # pure functions: no React, no MUI
    classify.ts
    foods.ts           # normaliseFood(), buildFoodOptions()
    payload.ts         # toPayload()
    format.ts          # isBlank(), display(), number formatters (en-NZ)
  features/horses/
    queries.ts         # horseKeys, useHorses, useCreateHorse, useUpdateHorse
    HorsesPage.tsx     # page, dialog state
    HorseTable.tsx
    HorseFormDialog.tsx
    HorseForm.tsx
    FoodAutocomplete.tsx
  test/                # setup, MSW handlers, factories, renderApp()
  App.tsx  main.tsx  theme.ts
```

### 6.2 Data flow

```mermaid
flowchart LR
  Page[HorsesPage] --> Table[HorseTable]
  Page --> Form[HorseFormDialog]
  Page --> Hooks[queries.ts hooks]
  Hooks --> Cache[(TanStack Query cache)]
  Hooks --> Api[api/horses.ts]
  Api --> Http[api/http.ts + zod]
  Http -->|"/api proxy"| Server[(localhost:3016)]
  Table --> Domain[domain/ pure functions]
  Form --> Domain
```

### 6.3 Model and payload construction

```ts
// api/schemas.ts
// Everything optional except id. looseObject keeps unknown keys, because zod
// objects strip them by default. (zod v3 equivalent: .passthrough())
export const PhysicalSchema = z.looseObject({
  height: z.number().nullish(),
  weight: z.number().nullish(),
});
export const ProfileSchema = z.looseObject({
  favouriteFood: z.string().nullish(),
  physical: PhysicalSchema.nullish(),
});
export const HorseSchema = z.looseObject({
  id: z.string().min(1),
  name: z.string().nullish(),
  profile: ProfileSchema.nullish(),
});
export type Horse = z.infer<typeof HorseSchema>;
```

- **Normalise at the boundary:** `null`, `""` and whitespace become `undefined`, so the UI has one representation of "missing".
- `parseHorses(raw)` parses each item with `safeParse`, drops items without a valid `id` and returns `{ horses, skipped }`. A non-array response throws `ApiError('parse')`.

```ts
// domain/payload.ts — a PUT replaces the record (A6), so always send everything known
export function toPayload(existing: Horse | undefined, form: ParsedFormValues) {
  const { id: _id, ...rest } = existing ?? {};
  return {
    ...rest,                                   // properties the form doesn't know about
    name: form.name.trim(),
    profile: {
      ...existing?.profile,
      favouriteFood: form.favouriteFood,       // undefined => omitted => cleared (A7)
      physical: {
        ...existing?.profile?.physical,
        height: form.height,
        weight: form.weight,
      },
    },
  };
}
```

`JSON.stringify` drops `undefined`, so a blanked field is omitted, which the API stores as `null` (A7).

### 6.4 Extraction rules

Extract when there is a second real consumer, or when the logic is pure and worth testing alone.

- **Extracted from the start:** `HorseForm` (shared by add and edit), `domain/*` (pure, shared, unit-testable), `api/http.ts` (one choke point for timeouts and errors).
- **Not extracted:** a generic data-table component (one table), a generic mutation-with-toast hook (two mutations), a wrapper layer over MUI, a shared "utils" folder.

---

## 7. Data handling rules

1. **Missing is one thing.** `null`, empty and whitespace values are normalised to `undefined` on arrival.
2. **Writes are complete.** Every PUT contains the full known record (§6.3).
3. **Writes are not retried automatically,** and submission is single-flight.
4. **Derived values are not stored:** type and food options are computed from the cache.
5. **Ids are the only keys.** Names are labels.

---

## 8. Resilience

| Scenario | Detection | User sees | Recovery |
|---|---|---|---|
| List loading | `isPending` | 10 skeleton rows | — |
| List slow (> 10 s) | timeout → `ApiError('timeout')` | Error state | Retry |
| List `5xx` or network down | `ApiError` | "Couldn't load horses. Is the API running?" + **Retry** | Two automatic retries, then manual |
| Background refetch fails | error with data present | Last good data plus a subtle notice | Next focus refetch |
| List is not an array | `parseHorses` throws | As a load error | Retry |
| Item missing `profile`, `physical` or fields | zod `nullish` | Row with `-` cells | — |
| Item missing `id` | `safeParse` fails | Skipped, with a count notice | — |
| Save or add: `400` | `ApiError('http')` | Inline message from the normalised body ("Must provide a name") | Correct and resubmit, input preserved |
| Save or add: `5xx` | `ApiError('http')` | "Something went wrong. Your changes weren't saved." Dialog stays open. | Manual retry |
| Save or add: timeout or network (**ambiguous**) | `kind` timeout/network | "We couldn't confirm this was saved. Check the list before trying again." | List refetched, user decides |
| Edit: horse not found (`4xx`) | `status` | "This horse no longer exists." | Close dialog, refetch |
| Slow save | `isPending` | Spinner, submit disabled, dialog not dismissible | — |
| Render exception | Top-level error boundary | "Something went wrong" with reload | Reload |

Rules: input is never lost on failure; writes are never retried automatically; raw errors and stack traces are never shown.

---

## 9. UX and accessibility

- **Visual:** default MUI theme with minimal customisation, plain language, units in labels (`Height (cm)`, `Weight (kg)`).
- **Feedback:** success snackbars (`aria-live`), inline field errors, a form-level alert for server errors.
- **Keyboard and screen readers:** dialogs trap focus and return it to the trigger; the first field is focused on open; the Edit button has an accessible name ("Edit Thunderdash"); the row click handler is a mouse convenience only.
- **Responsive:** the table scrolls horizontally in its container and dialogs are full-screen on narrow viewports. Desktop is the primary target.
- **Formatting:** `Intl.NumberFormat('en-NZ')`.
- **Security:** React escapes output; no `dangerouslySetInnerHTML`; names and foods are plain text.

---

## 10. Testing strategy

Tests target the places where defects would be costly: data loss, duplicate records, wrong classification, non-happy API paths and compliance with "10 per page". They deliberately exclude MUI internals, styling, snapshots and exact copy.

The shared test setup fails on unexpected `console.error` and `console.warn` calls. Individual tests may explicitly allow a known console call, such as the render exception covered by the error-boundary test.

| # | Level | Behaviour | Protects against |
|---|---|---|---|
| 1 | Unit | `classify`: 147.99 and 148 → pony; 148.01 → horse; `undefined`, `null`, `0`, `NaN` → unknown | Wrong classification |
| 2 | Unit | `toPayload`: strips `id`; keeps unknown keys at every level; blank fields omitted; name trimmed | Data loss on a replace-style PUT |
| 3 | Unit | `parseHorses`: drops items without id and counts them; `null` normalised; extras preserved; non-array throws | Incomplete data |
| 4 | Unit | `buildFoodOptions`: case-insensitive de-duplication, whitespace collapse, first-seen spelling | Spelling variants |
| 5 | Unit | Error normalisation: `problem+json` with an `errors` map, `text/plain`, empty body | Inconsistent error formats |
| 6 | Integration | List: 10 rows per page, 25 horses → 3 pages, no page-size selector, `-` for blanks, Type column | Specification compliance |
| 7 | Integration | List `500` → error with working Retry; payload with `profile: null` renders without crashing | API failure, incomplete data |
| 8 | Integration | Add: empty name blocks and sends nothing; success appends the row and moves to its page; body has no `id` | Task 5 |
| 9 | Integration | Add: a double-click sends exactly one request | Duplicate records |
| 10 | Integration | Edit: success updates the row; a `500` keeps the dialog open with values preserved | Task 4, input loss |
| 11 | Integration | Food "Add option" creates a new derived option that is offered again | Derived option discovery |
| 12 | Integration | A delayed list shows loading skeletons, then appears | Slow response |
| 13 | Integration | Short list timeout shows an error and Retry recovers; a slow save reports an ambiguous outcome | Timeout and resilience |
| 14 | Integration | Edit receives `404`, closes the dialog and refetches | Stale horse handling |
| 15 | Integration | Cancelled edit values do not leak into another horse | Form remounting |
| 16 | Integration | The top-level boundary renders its reload fallback; expected boundary console output is explicitly allowed | Render failures |

End-to-end tests against the real container are a recommended later addition.

---

## 11. Implementation sequence

| Step | Content | Approx. time |
|---|---|---|
| 0 | Scaffold, dependencies, configuration, README, documentation | 0:30 |
| 1 | API layer and list (Tasks 1–2), with loading, error, empty and incomplete-data states | 1:00 |
| 2 | Shared form and edit (Task 4) | 0:50 |
| 3 | Add (Task 5) | 0:30 |
| 4 | Classification (Task 3) | 0:20 |
| 5 | Hardening: remaining tests, accessibility pass, documentation | 0:30 |

**Total ≈ 3.8 hours.** Each step is committed separately, with its tests in the same commit, using conventional commit messages (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).

---

## 12. Out of scope and future work

| Item | Notes |
|---|---|
| Task 6, comparison | Designed in §5 |
| Sorting and filtering (including filter by type) | With the core table a `useMemo` filter before pagination is small. Beyond that, adopt DataGrid. |
| Separate read-only detail dialog | Revisit if more properties are added (Task 2) |
| Delete, with undo | Not offered by the API |
| Server-side pagination and sorting | Needed if the list outgrows a single request |
| Optimistic updates | Unnecessary at this latency |
| Concurrency control | Requires an ETag or version field from the API |
| URL-synchronised page and filters | Deep links, back-button behaviour |
| Persisted food options | A backend resource would make options shared and durable |
| Duplicate-name warning | Non-blocking hint |
| Unsaved-changes confirmation on close | |
| Error reporting service | Hook into the error boundary |
| End-to-end tests | Playwright against the container |
| Authentication and audit trail | |
| Same-origin deployment or enabling CORS properly | The dev proxy covers development only |

---

## Appendix — References

- Pony and horse height definitions: <https://en.wikipedia.org/wiki/Pony> · <https://www.countryfile.com/animals/pony-vs-horse-whats-the-difference> · <https://britishcarriagedriving.co.uk/reference/horse_height_converter.htm>
- Material UI v9 release and upgrade guide: <https://mui.com/versions/> · <https://mui.com/material-ui/migration/upgrade-to-v9/>
- Vite 8: <https://vite.dev/blog/announcing-vite8>
- TanStack Query releases: <https://github.com/TanStack/query/releases>
- `@hookform/resolvers` releases: <https://github.com/react-hook-form/resolvers/releases>
- React testing toolchain overview (2026): <https://scrimba.com/articles/how-to-test-react-apps-2026/>
