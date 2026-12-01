# Horse register

A React + TypeScript implementation of First AML's frontend activity: list, inspect, classify, edit, add and compare animal records.

The [original supplied activity brief](docs/FE_Technical_Activity_-_November_2026.pdf) is included for reference. It defines the six flows, API contract, 3–5 hour timebox and review criteria; later review refinements are recorded in [DECISIONS.md](DECISIONS.md) and [AI_TRACE.md](AI_TRACE.md).

| Review document                  | Contents                                                                 |
| -------------------------------- | ------------------------------------------------------------------------ |
| [ASSUMPTIONS.md](ASSUMPTIONS.md) | API constraints, ambiguous requirements, scope and unresolved questions. |
| [DECISIONS.md](DECISIONS.md)     | Architecture, UX and test choices, with rationale and trade-offs.        |
| [AI_TRACE.md](AI_TRACE.md)       | Kai's prompts/steering, AI actions, actual corrections and verification. |

Agent instructions live in [AGENTS.md](AGENTS.md); they keep future changes aligned with the brief and these records.

**Review status:** this is an AI-assisted draft prepared for Kai to review. The brief asks the candidate to direct and critique AI, so it should not be submitted without that review. See [ASSUMPTIONS.md](ASSUMPTIONS.md) for decisions, limitations and actual corrections.

## Run

Requires a current browser, Node **22.18+** (or Node 24+) and Docker for the supplied API. Verified locally with Node 25.8.2 and the Apple Silicon API image.

```sh
# Apple Silicon; use firstaml/horse-test:latest on an Intel machine.
docker pull firstaml/horse-test:arm64
docker run --rm --name firstaml-horse-api -p 127.0.0.1:3016:3016 firstaml/horse-test:arm64
```

In another terminal, from this directory:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5194**. If the API is already running on port 3016, reuse it instead of starting a second container.

Vite proxies `/api` to the local API; no browser CORS workaround is needed. `HORSE_API_TARGET` can change the proxy target. `VITE_API_BASE_URL` is an optional alternative when connecting the frontend directly to an explicitly configured API; that server must permit the browser origin. See `.env.example`.

```sh
npm run build
npm run preview
```

The API is unauthenticated. Keep it loopback-bound for this exercise. The frontend contains no secrets and requires no cloud services.

**Persistence:** the supplied API stores records in memory (`InMemoryHorsePersistence`), without a database or mounted data volume. Saved records can be lost when the API process restarts. Reloading the browser reads the running API again; unsaved drafts are not persisted. Adding durable backend storage is outside this frontend activity's scope.

## Behaviour

- The register shows **at most 10 names per page**. New records appear on their page and are selected immediately.
- Details display all known fields plus additional returned properties. Missing values use `-`.
- Classification is derived: **horse ≥ 400 kg**, **pony < 400 kg**; missing/unusable weight remains unclassified.
- Only the name is required. Optional numbers can be blank or finite, non-negative numbers. Blank optional values clear those fields when editing.
- Add and Edit open responsive modal dialogs, keeping the register and selected details in place. Escape, Cancel and Close protect unsaved changes and return focus to the trigger; a pending save cannot be dismissed.
- Select exactly two records, including across pages, to compare them in a keyboard-dismissible dialog. Background actions are inert while a dialog is open.
- Loading, slow requests, unavailable APIs and incomplete records have explicit states. Failed saves retain the draft. A confirmed create followed by a failed read can retry the read without creating another record.

## Design

```text
src/
  app/App.tsx                   Page composition and component wiring
  components/                   Shared Dialog, ReadStatus and BrandMark
  hooks/useResource.ts          Read lifecycle, cancellation and stale-response guard
  features/horses/
    components/                 List, Details, Form, Comparison, Classification
    useHorseRegister.ts         Feature state, transitions and confirmed writes
    api.ts                      HTTP contract and response validation
    domain.ts                   Types, classification, validation and payload mapping
    presentation.ts             Shared detail rows and name formatting
    *.test.ts                   Colocated unit and HTTP tests
  main.tsx                      React entry point
  styles.css                    Responsive styling and shared visual tokens
```

Components receive data and callbacks; the feature hook coordinates them. Input drafts stay in `HorseForm`, so keystrokes do not update the whole register. Selection, page, form mode and comparison choices live in `useHorseRegister`; fetched data lives in `useResource`. No Context or global state library is needed for one register. The API is injectable into the feature hook for focused tests without adding a provider/factory layer.

Shared components are extracted for actual repeated behaviour: modal focus/scroll management, read status and classification. Page-specific headings and footer stay in `App`; introducing generic table/form builders or a design-system package would add indirection without a second use case. A future animal feature can sit alongside `features/horses` without mixing its business rules into shared components.

Writes remain explicit and pessimistic. The API returns the whole collection, so pagination bounds rendered rows rather than pretending to bound network payloads. The view model is flat, but original nested data is retained for update payloads.

| Endpoint          | Use                                                |
| ----------------- | -------------------------------------------------- |
| `GET /horse`      | Read the collection.                               |
| `GET /horse/{id}` | Read current details and comparison records.       |
| `PUT /horse`      | Create; the supplied API returns a JSON string ID. |
| `PUT /horse/{id}` | Update; returns the updated record.                |

## Checks and component workshop

```sh
npm test               # Granular domain and HTTP-client tests.
npm run test:stories  # Storybook interaction/state tests in real Chromium.
npm run test:e2e      # Type-check/build, then full-app user stories.
npm run test:all      # All three layers above.
npm run lint          # Type-aware TypeScript, React Hooks and JS checks; no warnings.
npm run lint:fix      # Apply available ESLint fixes, then check remaining findings.
npm run format:check
npm run test:api      # Contract check against a disposable supplied Docker API.

npm run storybook        # Component workshop at http://127.0.0.1:6006.
npm run build-storybook  # Build the standalone component workshop.
```

The browser suites use installed Google Chrome on macOS, `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, or Playwright Chromium. If needed, run `npx playwright install chromium` (`--with-deps chromium` on a fresh Linux CI host). Storybook and E2E use controlled fixtures; neither requires Docker. E2E starts its own production preview and temporary API stub, independent of the development server. Failure screenshots and traces go to ignored `test-results/`. CI runs linting and formatting before the three test layers and the Storybook build. ESLint handles correctness checks; Prettier handles formatting.

The real API check starts **its own disposable container**, writes only to that copy and removes it. Pull the supplied image first. On Intel, run `HORSE_API_IMAGE=firstaml/horse-test:latest npm run test:api`.

| Layer             | Why this belongs here                                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit / functional | Cheap, precise boundaries: 399.99/400 kg, null versus zero, validation, unknown nested-field preservation, HTTP methods, timeouts and response decoding. |
| Storybook         | Review loading/slow/empty/error/incomplete states independently; interact with form validation, saving controls, selection limits and dialog focus.      |
| E2E               | Verify the assembled app against user stories: navigation, real event/focus behaviour, request ordering, save recovery and mobile layouts.               |
| Live API contract | Confirm assumptions about the supplied Docker image rather than relying only on our stub.                                                                |

The first six cases in [horses.spec.mjs](tests/e2e/horses.spec.mjs) match the PDF directly, on desktop and phone:

| Task | User outcome                                                      |
| ---- | ----------------------------------------------------------------- |
| 1    | List at most ten names and navigate pages.                        |
| 2    | Select a horse, see all details and dashes for absent values.     |
| 3    | Classify below 400 kg as pony and at least 400 kg as horse.       |
| 4    | Validate and save edits while preserving unrelated nested fields. |
| 5    | Add a name-only record, find it in the list and select it.        |
| 6    | Select exactly two animals across pages and compare side by side. |

Additional journeys cover stable Add/Cancel layout, dirty-draft dismissal, failed saves, slow/reordered reads, malformed data, retained data after a failed refresh, confirmed-create/failed-read recovery, lost create responses, narrow/landscape screens, initial-list loading before writes and pending-save dismissal/duplicate submission. Boundary permutations stay in unit tests rather than multiply expensive E2E cases.

## Review criteria

| Brief criterion                    | Evidence                                                                                                                                                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gaps, scope and pushback           | ASSUMPTIONS distinguishes unknown weight from zero, unspecified units/uniqueness, client pagination from network pagination, and missing backend durability/idempotency. DECISIONS explains omitted scope. |
| Architecture and trade-offs        | Feature/state boundaries above; DECISIONS records alternatives and accepted costs.                                                                                                                         |
| AI direction and corrections       | AI_TRACE records Kai's prompts, review feedback, actual fixes and verification; it does not fabricate independent candidate review.                                                                        |
| Reliability and deliberate testing | Three layers above plus a disposable live-API contract check.                                                                                                                                              |
| UX, styling and extraction         | Native modal forms preserve list context; responsive CSS, visible focus and loading/error states. Shared behaviour is extracted; one-off page framing stays inline.                                        |
| Code progression                   | Focused commits retain the draft, review fixes, dialog refinement, source brief, feature extraction and test layers.                                                                                       |

## Before submission

Review the design and assumptions, run the checks independently, and record any subsequent corrections honestly. This directory is self-contained; share **only this application** in a clean Git repository. It does not need any parent repository files. No submission has been sent.
