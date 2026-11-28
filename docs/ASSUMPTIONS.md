# Assumptions and decisions

Technical trade-offs, assumptions, and corrections to AI-generated code. Full rationale is in `DESIGN.md`.

## Product and brief interpretation

1. **Task 2 — the table is the details view.** Each row shows every field (`-` for blanks), so there is no separate details screen. Clicking a row opens the edit dialog. Benefits: one screen, and missing data is visible at a glance down a column. Trade-off: the brief's literal "click → details" is met by the table rather than a dialog. If more fields are added, I'd add a read-only dialog mode.
2. **Task 3 — classification (pushback).** The brief says weight ≥ 400 kg is a horse. I classify by **height** instead: pony if ≤ 148 cm (the FEI metric cut-off, ≈ 14.2hh), horse otherwise, unknown if height is missing. A weight rule would call light riding horses of roughly 380–399 kg ponies, and height is the standard convention. It is derived on the frontend and never persisted or sent to the API. The rule lives in one function (`domain/classify.ts`), so switching to the weight rule is a one-line change. In a real project I would confirm this with the stakeholder before shipping.
3. **Name is editable (Task 4).** The API has no delete operation, so a typo made when adding a horse could otherwise never be corrected. A horse is identified by `id`, so renaming has no side effects.
4. **Task 6 (compare) is not implemented.** It is a nice-to-have and I was working to a time limit, so I prioritised Tasks 1–5, tests and documentation. The intended design is in `DESIGN.md` §5, Task 6.
5. **Units.** Height is centimetres and weight is kilograms. The brief only states kg. Heights in the seed data (about 181–205) are consistent with cm.
6. **Validation bounds** (height 30–250 cm, weight 10–2000 kg, name ≤ 60 characters) are sanity limits I chose, not business rules. Decimals are allowed because the seed data contains them.
7. **Client-side pagination**, 10 per page, because the API has no pagination. API order is kept, so a new horse appears last and the table jumps to its page.
8. **Favourite-food options** are derived from existing horses because there is no endpoint. Matching is case-insensitive and the first-seen spelling wins. A newly added option persists only once a horse uses it.

## Technical trade-offs

9. **MUI v9 core `Table`, not DataGrid.** Less weight and a semantic table. DataGrid is the upgrade path for sorting and filtering.
10. **TanStack Query for server state, no global store.** UI state is local.
11. **Add updates the cache locally** (no list refetch), as the user suggested, because `PUT /horse` returns only an id. Refetch on window focus reconciles. Edit uses the server's returned horse.
12. **Writes are never retried automatically,** and submit is disabled while pending. `PUT /horse` creates records, so a retry could duplicate one.
13. **Every PUT sends the full record.** Verified: a name-only PUT set `profile` to `null`. Payloads are built from the cached horse plus form values, so properties added to the API later aren't erased.
14. **Last-write-wins** on concurrent edits. The API has no ETag or version field.
15. **Vite dev proxy** (`/api` → `localhost:3016`) to sidestep CORS. The preflight response lacked `Access-Control-Allow-Headers`, so JSON writes from a browser would probably be blocked.
16. **Tests use MSW** because the local API is too fast and reliable to exercise slow or failing paths.

## API behaviour observed

- `GET /horse` returns complete objects, the same shape as `GET /horse/{id}`, so the by-id endpoint is unused.
- Ids are GUIDs. A non-GUID id returns `400` as `application/problem+json`.
- `PUT /horse` returns a bare JSON string id. A missing or empty name returns `400` with plain text, `Must provide a name`.
- `PUT /horse/{id}` replaces the whole record. Omitted fields come back as `null`, and unknown properties are dropped.
- Twenty consecutive `GET /horse` calls: all `200`, 2–6 ms.
- **Not verified:** status for an unknown but well-formed GUID, whitespace-only names, duplicate names, maximum lengths, data reset on container restart.

## Not built

Task 6 (compare), sorting, filtering by type, delete, a separate read-only detail view, server-side pagination, end-to-end tests.

## Where I overrode or corrected AI-generated code

- **What the AI produced:** Made height and weight optional when adding a horse
- **Why it was wrong or risky:** drives classification and is a core characteristic of a horse.


## Weaknesses in my own solution

Known by design:
- Compare is missing.
- No sorting or filtering, so large lists are harder to navigate.
- Last-write-wins can overwrite a colleague's edit.
- Food options aren't persisted, so spelling variants can still creep in.
- Code quality isn't as good as I'd like. Not enough time to review everything closely.
- Pretty UI was a nice-to-have and rushed. Functionality was the main focus of this project. You will see inline styles here and there.

<!-- Add anything else I judge weak after building. -->
