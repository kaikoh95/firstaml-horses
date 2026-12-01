# AI prompting and review trace

Record of supplied instructions, AI actions and review corrections for this assessment. Prompt excerpts retain the relevant wording; unrelated chat is omitted. This is an AI-assisted implementation for Kai to review, not a claim that Kai independently wrote or reviewed every line. [ASSUMPTIONS.md](ASSUMPTIONS.md) records the current constraints, choices and trade-offs.

**Active review started:** 2 December 2026. **Verified:** 2 December 2026.

This session began from an existing AI scaffold. Submission commit dates reflect today's import/review session, not elapsed implementation time.

## AI scaffold baseline

### A01 — Build from the brief

**Kai:** “go ahead build it to the brief spec and so on.” Supplied the original PDF and recruiter email: 3–5 hours, AI encouraged, Git repository submission and ASSUMPTIONS.md required.

**Action:** Read the brief, build its six horse-register flows against the supplied Docker API, and document gaps/failure handling. Use unit, browser and disposable live-API checks. Commit the working draft, then review corrections. No submission sent. Total implementation time was not measured; do not claim the timebox was met.

### A02 — Actual AI implementation corrections

The following were identified during implementation/review; they are not attributed to Kai unless a later entry says so.

| Issue                                                                   | Correction / evidence                                                                                                                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Comparison prompted for draft discard but only opened an overlay.       | Preserve the draft without a misleading prompt. Later modal forms make background comparison actions inert.                                      |
| Repeated Add could reset dirty state.                                   | Initially disable repeated Add; later use modal background inertness.                                                                            |
| TypeScript parameter properties needed a transform.                     | Use explicit fields so native Node TypeScript tests run.                                                                                         |
| Empty generated CSS import and compressed source.                       | Remove the empty import and apply the pinned formatter.                                                                                          |
| `favouriteFood: 123` silently became `-`.                               | Flag invalid non-null types as incomplete; regression covers number, boolean, object and array. Missing/null/blank remain valid optional values. |
| Failed detail read after creation left an incomplete snapshot editable. | Disable Edit until hydration succeeds; add browser recovery coverage.                                                                            |

## Kai's review and refinement — 2 December 2026

### A03 — Stable dialogs and mobile layout

**Kai:** “i dont like how the page layout shifts when we click add button and close it, maybe have add button open a popup? also make whole app mobile responsive.” Asked how local state, database and Docker were involved.

**Action:** Replace inline Add/Edit with a shared native dialog, retain selected details, reserve scrollbar space and refine phone/landscape layouts. Check unchanged layout bounds, focus restoration, dirty dismissal and responsive forms/comparison. The existing 13 tests, build and browser suite passed after this change.

### A04 — Verify storage rather than assume a database

**Action in response to A03:** Inspect the running supplied container. Its assembly names `InMemoryHorsePersistence`; no database dependency or mounted volume was found. Explain React state → HTTP proxy → Docker API, with no direct browser/database connection.

### A05 — Document temporary persistence

**Kai:** “include in assumptions too that we dont have proper persistency for now because of this.”

**Action:** Record that saved records are only in the running API's memory and can be lost on restart; unsaved form drafts are React state only. Do not add a separate database or browser-storage source of truth.

### A06 — Refactor before publication

**Kai:** “have we created the repo and pushed yet? if not push all we have so far. however before that, let's look at the components and folder architecture… split to reusable components and modularise for future easy extensions.”

**Action:** Explain that the draft was pushed to Prep Station, with no assessment-only remote yet. Split page composition, feature state, horse components, domain/API and shared UI. Preserve the earlier history for export. The existing unit, build and browser checks passed after extraction.

### A07 — Three test layers

**Kai:** “for tests, have functional/unit tests for granular stuff, then have the component storybook tests, then finally also e2e tests testing the user stories.”

**Action:** Retain granular unit/HTTP tests; add isolated Storybook interaction tests and named full-app E2E journeys. Verification is recorded below after execution.

### A08 — Include source requirements

**Kai:** “refer back to the orignal pdf brief i gave you too, include that pdf in the repo too.”

**Action:** Re-read the original and copy it unchanged to `docs/FE_Technical_Activity_-_November_2026.pdf`; link it from README in its own commit.

### A09 — Review criteria, commit progression and loading states

**Kai:** Supplied the PDF's review criteria again and asked for “no large commits but chunkable sensible ones” and “error handling and loading placeholders too”.

**Action:** Keep separate commits for UX, brief inclusion, component extraction, loading states and test layers. Add initial-load skeletons without replacing last usable data during refresh; retain slow/error/retry and incomplete-data handling. README maps the review criteria to evidence.

### A10 — Concise code and a separate decision record

**Kai:** “minimise code comments… only add them if really necessary” and “record… assumptions and decisions… separate it out from assumptions… steering input… from the start… till we finish.”

**Action:** Remove explanatory narration from ordinary code. Keep short comments for non-obvious timing/data-loss safeguards. Separate API constraints from actual decisions and preserve the initial corrections honestly.

### A11 — E2E mapping to the six tasks

**Kai:** “our e2e tests should initially reflect the 6 major tasks… then also any other sensible user journeys that's not already covered”.

**Action:** Make Tasks 1–6 the first named E2E cases; add separate failure, race, draft and responsive journeys.

### A12 — Include ongoing steering explicitly

**Kai:** “decisions should include the prompt updates or steering too… like the e2e tests one… just like this one too”.

**Action:** Record each substantive prompt, the implementation decision and its outcome. This entry records that instruction itself.

### A13 — Separate AI trace and README navigation

**Kai:** “add a tracing for ai work prompting etc… split ai tracing out from decisions… via readme to tell about the decisions, assumptions and the ai tracing”.

**Action:** Create this file for prompts/actions/corrections. At this stage, keep decisions and assumptions separate and link all three from README. They are later consolidated as requested in A24.

### A14 — Independent reviews and agent guidance

**Kai:** “once done, spin up code review and also an overall repo review. do we need an AGENTS.md too?”

**Action:** Add concise agent instructions; run separate read-only AI code and overall-repository reviews after the test layers pass. The repository review checked the original brief, self-contained setup, document honesty, ignored artifacts, dependency compatibility and scoped history. The code review exercised state/data-loss risks with intercepted requests and made no real API writes.

### A15 — Commit during implementation

**Kai:** “we also want to commit as we go yea?”

**Action:** Continue focused commits for each completed refinement/test layer rather than squash everything into one final commit. Lockfile changes accompany the Storybook tooling commit.

### A16 — Publish when complete

**Kai:** “once done push up repo and let me know”.

**Action:** Publish the reviewed assessment to a private repository, preserving relevant history; push the source changes to Prep Station too. Do not send a recruiter submission.

### A17 — Verification and independent review corrections

- Type-checking caught incorrect Testing Library role options in initial stories; remove Playwright-only `exact` options and type empty resource fixtures explicitly.
- Real-browser Storybook execution exposed test-server dependency re-optimisation during execution. Pre-optimise the JSX development runtime and deduplicate React; remove redundant annotation setup for this Storybook version. Check native Escape in E2E, while Storybook checks Cancel/focus restoration.
- Initial E2E teardown did not exit cleanly. Make fixture cleanup idempotent, bound child shutdown, and close the temporary HTTP listener before its connections. The rerun completed normally.
- npm audit flagged transitive development-only `glob`/`minimatch`. Override `glob` to 14.0.7 and verify the component build/interactions; npm audit then reported zero vulnerabilities.
- Independent code review reproduced a list/write race: Add during an unresolved initial GET could replace the list with just the created animal. Require a loaded, settled collection to open or save a form. Add an initial-load regression, a pending-save/dismissal journey and keyboard/background-focus checks.
- A later Storybook rerun caught a validation-focus assertion running before the scheduled animation frame. Wait for the actual focus condition rather than add sleeps or retries; all 20 stories then passed.
- Overall-repository review found no publication blocker beyond completing this verification/delivery record. It confirmed the bundled PDF matches the supplied content and scoped files/history contain no observed unrelated private artifacts.

### A18 — Session timeline and wording

**Kai:** “let's just say we started today and verified today… the initial start i didnt follow up until today. force push it” and remove the closing sentence in ASSUMPTIONS about submission, personal line-by-line review and production readiness.

**Action:** Date active review and verification to 2 December 2026, retain the existing-scaffold context and remove that sentence. Re-date the standalone submission's imported commits to this session, preserving their sequence and changes. Use a lease-protected force push for First AML only; keep Prep Station's existing history.

### A19 — Linting and deployment assumptions

**Kai:** “add linting and apply linting… ensure github actions reflect that check too” and briefly explain deployment from the local Docker setup, a hosted backend and authentication in assumptions.

**Action:** Add type-aware ESLint, React Hooks/Fast Refresh checks, `lint`/`lint:fix` commands and a zero-warning CI gate. Resolve findings with explicit promise handling, a typed Vite environment variable, precise display-value narrowing and an automatic E2E reset fixture. Document HTTPS static hosting, production API routing, durable storage, identity/session handling, server-side authorization and server-only secrets. Keep discussion-only architecture/helper questions out of the implementation trace; no folder or CSS refactor is included.

**Verification:** ESLint (zero warnings), formatting, 13 unit tests, 20 Storybook tests and 32 E2E checks passed after the lint fixes. `npm audit` reports zero vulnerabilities.

### A20 — Reusable browser recording skill

**Kai:** Add a Playwright CLI skill for desktop/mobile user-journey videos; clear old local recordings per batch, suffix filenames with timestamps and write a Git-ignored outcome summary.

**Action:** Add `.agents/skills/record-user-journeys/` with a preparation helper. Reuse the installed CLI-capable Playwright dev dependency, with local CLI installation instructions if absent. Discover `@journey` cases dynamically, exclude automated-only checks, clear only the owned recording directory and generate device configs/manifest/summary. Validate cleanup and record the pagination journey on both devices using controlled browser routes; verify valid WebM output and dimensions. These are skill smoke captures, not recordings of every journey.

### A21 — Initial commit title

**Kai:** Rename the initial setup commit to describe the app rather than the preceding AI setup workflow.

**Action:** Use “Set up initial horse register app” for the standalone repository's first commit, retaining granular progression and the implementation trace.

### A22 — Future-facing agent guidance

**Kai:** Replace fixed check commands/case counts in agent guidance with updating/testing changes as work proceeds, preferring granular checks, component interactions and then integration journeys.

**Action:** Generalise AGENTS.md and keep concrete commands in README/package scripts. Discover colocated unit tests and tagged browser journeys rather than encode a permanent case count.

### A23 — Feature boundaries, CSS Modules and implementation review

**Kai:** “go ahead all” for the discussed component/style restructuring, and review convoluted hooks/implementation for clarity.

**Action:** Separate API client/mappers, model/form rules, state hooks and UI presentation. Colocate components, CSS Modules, stories and tests. Give runtime readers descriptive names. Use a separate read-only code review to simplify duplicate request tracking and save-error state without losing request/draft recovery. Add a regression for a malformed successful PUT response: the client must retain uncertain-write guidance. Re-review found no actionable regression in those changes.

### A24 — Documentation consolidation and deferred features

**Kai:** Move the documentation into `docs/`, consolidate decisions into assumptions, add accessibility and document deferred translations/offline support.

**Action:** Keep one `docs/ASSUMPTIONS.md` for constraints/choices/trade-offs and a separate AI trace. Add keyboard/focus journeys and automated WCAG scans. Explicitly defer translations, offline persistence/queued writes and manual screen-reader/real-device verification.

### A25 — Common formatting rules

**Kai:** Use common linting/Prettier options, including semicolons and clear separation between functions.

**Action:** Keep recommended JS/TypeScript/Hook checks, make common Prettier settings explicit and add narrow statement-spacing rules. Apply lint fixes and formatting; keep both CI gates.

### A26 — Scale trade-offs

**Kai:** Document pagination/backend choices if the backend can be influenced, and consider caching where applicable.

**Action:** Keep the supplied API contract unchanged. Document offset versus opaque cursor trade-offs and the conditions for SWR/TanStack Query. Defer virtualization because the page already renders at most ten records; server pagination is the larger current scaling gap. No query-cache library or unrequested backend was added.

### A27 — Mobile details, shared controls and branding

**Kai:** Implement the recommended mobile details dialog and branding, and consolidate repeated shared controls with accessibility and local styles.

**Action:** Keep the desktop details panel; open details in-place on mobile, remove automatic page scrolling and return focus to the selected row on close. Centralise native Button, Heading, Panel, Notice and DataTable semantics/styles. Add shared-component stories and a list-position/focus regression. Add the existing brand mark as favicon/touch icon, descriptive page metadata and a PNG social preview. Document production-origin metadata configuration instead of inventing a hostname.

### A28 — Final simplification and regression review

**Kai:** Check for any further worthwhile optimisation or refactoring.

**Action:** Review remaining state and shared controls. The independent code review reproduced a viewport change during a pending save using the submission viewport instead of the current viewport. Read the current media match when the save completes and add a regression for both resize directions. Avoid further state abstractions or speculative rendering optimisations. Inspect current desktop, mobile list and mobile details screens.

### A29 — Final task checks and public submission access

**Kai:** Proceed with the final checks and make the assessment repository public.

**Action:** Re-run all six task-labelled production browser journeys on desktop and phone: 12 checks passed with isolated fixtures. Verify the setup instructions and current successful GitHub checks. Change only `kaikoh95/firstaml-horses` to public and confirm its page returns HTTP 200 without authentication. No reviewer invitations or recruiter messages are sent.

### A30 — Full MP4 walkthroughs and committed recording folder

**Kai:** Record every user journey through Playwright CLI on desktop and mobile, save MP4s, replace stale captures at each fresh run, commit the complete `user-journeys` folder and run the skill to check it.

**Action:** Require the full discovered journey/device manifest, add a WebM-to-H.264-MP4 helper with codec/duration/full-decode validation, and move browser/config/replay scratch files outside the recording folder. Remove the recording folder's Git ignore rule. Verify batch-start cleanup with a stale sentinel file, then execute current journey actions through CLI browser sessions with controlled API fixtures and visible cursor pacing. Limit fixture routes to the target API URL so Vite source imports are unaffected. Per-capture outcomes and retries are recorded in the committed manifest and summary.

### A31 — General workflow guidance and completed recording pass

**Kai:** Keep agent guidance generic, put procedural details in the skill, then finish and push everything.

**Action:** Make AGENTS.md refer to refreshing journey coverage/walkthroughs when journeys change; keep run-specific counts, filenames and outcomes in generated records. Complete the current skill pass: 18 journeys on two device profiles, 36 passing MP4s. Handle native confirmation prompts using explicit CLI dialog commands and verify the resulting UI. Re-capture request-ordering flows with a longer fixture delay so overlap is visible at cursor-paced speed. The summary records the recording-fixture corrections and retries. Probe and fully decode every MP4, inspect representative desktop/mobile action and result frames, and verify the folder contains exactly the MP4s, manifest and summary.

## Verification and delivery

Verified locally on 2 December 2026:

| Check                         | Result                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm run lint`                | Type-aware linting passed with zero warnings after applying fixes.                                                             |
| `npm test`                    | 14 domain/HTTP tests passed, including malformed successful-update recovery.                                                   |
| `npm run test:stories`        | 27 component/state/interaction checks passed in Chromium.                                                                      |
| `npm run test:e2e`            | Production type-check/build and 38 browser checks passed: current user journeys plus accessibility scans on desktop and phone. |
| `npm run test:api`            | Supplied Docker API contract passed in an owned disposable container, which was removed.                                       |
| `npm run build-storybook`     | Component workshop built successfully.                                                                                         |
| `npm run format:check`        | Passed; rechecked after final documentation edits.                                                                             |
| `npm audit`                   | Zero reported vulnerabilities, including development dependencies.                                                             |
| Recording skill pass          | 36 passing H.264 MP4 walkthroughs across current desktop/mobile journeys; stale-folder cleanup verified.                       |
| Separate AI code review       | Reproduced list/write and resize-during-save races corrected; regression checks passed.                                        |
| Separate AI repository review | No publication blocker; verification log and dependency-override rationale completed.                                          |

Public assessment repository: [kaikoh95/firstaml-horses](https://github.com/kaikoh95/firstaml-horses). Export only this directory with its relevant commit history. The original PDF is included; CVs and unrelated Prep Station notes are excluded. Repository publication is not recruiter submission. Manual screen-reader testing and candidate review of the implementation remain separate responsibilities.
