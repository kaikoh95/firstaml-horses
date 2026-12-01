# Assumptions and decisions

**This is an AI-assisted draft for Kai to review.** These are the draft's decisions, not a claim that Kai has already made or approved each one. The supplied brief asks the candidate to design and critique AI output. Kai should challenge this document, make real review changes and be ready to explain them before submitting.

## Scope and API gaps

- Implement the six stated flows. Avoid authentication, deletion, search, remote deployment and unrelated features. The intended assessment timebox is 3–5 hours; completeness is not a reason to skip review.
- `GET /horse` only documents a complete array. Use client pagination with at most 10 rendered records. Larger real datasets need a paginated API; this UI does not reduce the download size.
- Keep both horses and ponies in the existing collection. The classification rule changes how records are described, not whether they disappear from the list. Derive the label from weight; do not persist a second potentially inconsistent field.
- Missing weight is unknown (`-`), not a pony. Preserve numeric zero. The form accepts finite non-negative decimal values; confirm real-world measurement rules with product rather than inventing maximums. Height units are unspecified and are not labelled as centimetres or hands.
- Require a trimmed name when creating or editing. A name missing in an existing record is displayed as `-` and must be repaired before that record can be saved.
- The live API accepts name-only creation and returns `profile: null`. It also accepts nested null values; editing clears blank optional fields with explicit nulls.
- Creation uses **PUT**, as documented, and returns a **JSON string UUID**. Updating uses `PUT /horse/{id}` and returns the full updated record. Do not replace the supplied contract with conventional POST semantics.
- Show additional returned properties read-only and preserve them in update payloads. The supplied server may discard fields it does not recognise; client preservation cannot guarantee server storage.

## State, failure handling and UX

- Keep page, selected ID and comparison IDs in `App`; keep input drafts in the form. A small read-lifecycle hook is justified by list, detail and comparison reads. No global store or server-state framework is necessary for this scope.
- Cancel obsolete reads and guard their results by generation. A slow response for animal A must not replace animal B after the user switches.
- Keep last usable data visible during refresh failures and label it accordingly. Show slow-request feedback after 2 seconds and timeout after 10 seconds. Read retries are explicit.
- Do not automatically retry mutations. Without server idempotency keys, a lost response can mean a create succeeded. Retain the draft and warn the user to check the list. Once a create ID is received, retry only the follow-up read, never the create.
- Keep writes pessimistic so success and error states match server confirmation. Disable navigation that would abandon an in-flight save. Warn before discarding dirty drafts or reloading the page; drafts are not persisted across reloads.
- New records are appended in collection order, their page is opened and the new record is selected. Exactly two comparison selections are kept across pages; comparison is an overlay, so opening it does not discard a form.
- Use native controls, visible focus, semantic tables, labelled fields, error focus, live status text and a keyboard-dismissable comparison dialog. Use a compact responsive layout and system fonts; no UI kit or external font service is needed.

## Actual AI review corrections in this working session

1. **Comparison navigation:** an initial handler asked whether to discard a draft but then only opened an overlay. That was misleading. The overlay now preserves the draft and does not ask to discard it.
2. **Repeated Add action:** an initial handler could clear the dirty flag while reusing the same new-record form. The top-level Add action is disabled while that form is already open.
3. **Runtime portability:** the API error class initially used TypeScript parameter properties. It now uses explicit fields, so Node's native erasable-TypeScript test execution needs no transform tool.
4. **Unnecessary CSS request:** an empty generated CSS import was removed. The app uses local CSS and system fonts only.
5. **Readability review:** the first working version compressed JSX and CSS into very long lines. Review feedback correctly identified that as poor material for a discussion-focused take-home. Source, tests and configuration are now conventionally formatted, with a pinned formatter and a check command.
6. **Inconsistent malformed-field reporting:** review reproduced `favouriteFood: 123` becoming a dash without the incomplete-data warning that malformed numeric fields received. The adapter now flags invalid non-null food types consistently. A regression checks numeric, boolean, object and array values, while keeping missing/null/blank optional values valid.
7. **Editing after a failed read:** a confirmed-create snapshot remains visible if the follow-up read fails, but it may not contain server-added fields. Editing is now disabled until a successful detail read, so an update cannot be built from that unhydrated snapshot. The browser check covers this recovery path.

These are actual implementation corrections, not a fabricated record of human review. The API adapter and failure tests also verify the draft's planned safeguards. Subsequent changes by Kai should be added here with their reason and evidence.

## Deliberate testing

- Unit tests cover threshold equality, null versus zero, malformed input, optional field validation and preservation of unknown nested fields.
- HTTP-client tests cover documented request methods, JSON-string creation IDs, failed/malformed responses, timeouts and cancellation, with no automatic write retries.
- Browser checks exercise the user flows and the consequential failure windows: reordered detail reads, saved creation followed by a failed read, uncertain creation, retained drafts, API refresh failure and narrow layouts.
- A separate contract check uses a disposable copy of the real supplied Docker API. Acceptance tests do not mutate an existing user API.

## Remaining production questions

- What are height units, realistic input bounds, permissions and auditing requirements?
- Should names be unique? The brief does not state that, so this UI does not enforce it.
- Can the backend support pagination, idempotency keys and version/ETag checks? Without versions, concurrent editors can overwrite each other's known fields. Without idempotency, an ambiguous create cannot be resolved perfectly by the client.
- How should unknown/new API fields become editable? This draft displays and preserves them but only edits the four fields in the supplied schema.
- Automated accessibility checks do not replace manual keyboard and screen-reader testing. Broader device/browser coverage remains a review task.

No claims are made about a security audit, complete production readiness or a candidate review that has not occurred.
