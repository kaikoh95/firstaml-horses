# Horse register

A React + TypeScript implementation of First AML's frontend activity: list, inspect, classify, edit, add and compare animal records.

The [original supplied activity brief](docs/FE_Technical_Activity_-_November_2026.pdf) is included for reference. It defines the six flows, API contract, 3–5 hour timebox and review criteria; later review refinements are recorded in [Decisions and trade-offs](docs/ASSUMPTIONS.md#decisions-and-trade-offs) and [AI_TRACE.md](docs/AI_TRACE.md).

| Review document                       | Contents                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------- |
| [ASSUMPTIONS.md](docs/ASSUMPTIONS.md) | Constraints, architecture/UX decisions, trade-offs, deferred work and deployment. |
| [AI_TRACE.md](docs/AI_TRACE.md)       | Acted-on prompts, implementation corrections and verification.                    |

Agent instructions live in [AGENTS.md](AGENTS.md); they keep future changes aligned with the brief and these records.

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
  app/                          Page composition and app layout styles
  components/<Component>/       Shared semantic controls, CSS Modules and stories
  hooks/                        Generic read lifecycle and media-query subscriptions
  lib/json.ts                   Narrow JSON-record validation
  features/horses/
    api/                        HTTP client, response/payload mapping and tests
    model/                      Animal rules, form validation and tests
    hooks/                      Register state and confirmed writes
    ui/<Component>/             Feature components, CSS Modules and stories
    ui/horsePresentation.ts     Detail-row formatting
    testing/                    Shared Storybook fixtures
  styles/                       Global resets/tokens and shared visual primitives
scripts/test-unit.mjs            Discovers colocated unit tests
tests/e2e/                     Browser user journeys and isolated fixtures
.agents/skills/                 Repo-local recording workflow
```

Components receive data and callbacks; the feature hook coordinates them. Input drafts stay in `HorseForm`, so keystrokes do not update the whole register. Selection, page, form mode and comparison choices live in `useHorseRegister`; fetched data lives in `useResource`. No Context or global state library is needed for one register. Desktop shows details beside the list; mobile opens them in a dialog and restores list focus/position on close. The API is injectable into the feature hook for focused tests without adding a provider/factory layer.

Shared components centralise repeated controls, table semantics, status feedback and modal focus/scroll management. Page-specific headings and footer stay in `App`; introducing generic table/form builders or a design-system package would add indirection without a second use case. A future animal feature can sit alongside `features/horses` without mixing its business rules into shared components.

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

The task-labelled cases in [horses.spec.mjs](tests/e2e/horses.spec.mjs) cover the original PDF on desktop and phone; coverage can grow with the app:

| Task | User outcome                                                      |
| ---- | ----------------------------------------------------------------- |
| 1    | List at most ten names and navigate pages.                        |
| 2    | Select a horse, see all details and dashes for absent values.     |
| 3    | Classify below 400 kg as pony and at least 400 kg as horse.       |
| 4    | Validate and save edits while preserving unrelated nested fields. |
| 5    | Add a name-only record, find it in the list and select it.        |
| 6    | Select exactly two animals across pages and compare side by side. |

Additional journeys cover stable Add/Cancel layout, dirty-draft dismissal, failed saves, slow/reordered reads, malformed data, retained data after a failed refresh, confirmed-create/failed-read recovery, lost create responses, narrow/landscape screens, initial-list loading before writes, pending-save dismissal/duplicate submission, mobile details without losing list position and resizing during a pending save. Automated accessibility checks also scan the register and dialogs. Boundary permutations stay in unit tests rather than multiply expensive E2E cases.

## Review criteria

| Brief criterion                    | Evidence                                                                                                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gaps, scope and pushback           | ASSUMPTIONS distinguishes unknown weight from zero, unspecified units/uniqueness, client pagination from network pagination, and missing backend durability/idempotency. The same document explains omitted scope. |
| Architecture and trade-offs        | Feature/state boundaries above; ASSUMPTIONS records alternatives and accepted costs.                                                                                                                               |
| AI direction and corrections       | AI_TRACE records Kai's prompts, review feedback, actual fixes and verification; it does not fabricate independent candidate review.                                                                                |
| Reliability and deliberate testing | Three layers above plus a disposable live-API contract check.                                                                                                                                                      |
| UX, styling and extraction         | Native modal forms preserve list context; responsive CSS, visible focus and loading/error states. Shared behaviour is extracted; one-off page framing stays inline.                                                |
| Code progression                   | Focused commits retain the draft, review fixes, dialog refinement, source brief, feature extraction and test layers.                                                                                               |

## Recording user journeys

Open the [current walkthrough summary](recordings/user-journeys/summary.md) for per-journey desktop/mobile MP4 links and outcomes.

Use [$record-user-journeys](.agents/skills/record-user-journeys/SKILL.md) for Playwright CLI walkthrough videos of current `@journey` E2E flows on desktop and mobile. It reuses the local Playwright development dependency and installs a local CLI only if unavailable. Unit/functional/component checks are excluded.

The skill clears `recordings/user-journeys/` once at the start of each batch, then records every current journey on desktop and mobile through Playwright CLI. It converts the captures to H.264 MP4s, validates playback and writes an observed-outcomes `summary.md`. The complete recordings folder is committed; a fresh run replaces the current files, while Git history retains prior versions. Temporary browser/config/replay files stay in ignored `.playwright-cli/journey-work/`. Preparation can be run with:

```sh
node .agents/skills/record-user-journeys/scripts/prepare.mjs
```

MP4 conversion requires `ffmpeg` and `ffprobe` with the `libx264` encoder. Preparation discovers journeys and creates a manifest; it does not itself record videos or declare them passed. The skill defines the CLI capture and reporting steps.

## Repository scope

This application is self-contained and requires no parent repository files. The supplied activity brief, assumptions and AI workflow record are included; current MP4 walkthroughs are included under `recordings/user-journeys/`, while temporary browser files stay local.
