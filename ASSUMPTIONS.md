# Assumptions and open questions

This is an AI-assisted assessment for Kai to review. [DECISIONS.md](DECISIONS.md) records implementation choices, actual AI corrections and Kai's prompts/steering. The [original brief](docs/FE_Technical_Activity_-_November_2026.pdf) is the source of requirements.

## Supplied API constraints

- **No durable persistence.** The supplied Docker API uses `InMemoryHorsePersistence`, with no database dependency or mounted data volume in the current setup. Saves reach the running backend, but records can be lost when that process restarts. Reloading the browser re-fetches the running API. Unsaved drafts exist only in React memory. A volume alone cannot persist an in-memory collection.
- `GET /horse` returns the entire collection. Client pagination limits rendered rows to 10; it does not reduce the download size.
- Creation is `PUT /horse` and returns a JSON string UUID. Updating is `PUT /horse/{id}` and returns the updated record. Follow the supplied contract rather than substitute POST.
- Only name is required. The live API accepts name-only creation with `profile: null`, and accepts explicit nulls to clear optional fields.
- The API has no authentication, version/ETag checks or documented idempotency keys. The UI cannot prevent concurrent-edit overwrites or perfectly resolve an ambiguous create after a lost response.
- Unknown API fields are displayed read-only and preserved in update payloads. The supplied server may still discard unsupported fields.

## Ambiguities and chosen interpretation

- Keep both horses and ponies in the list. Classification describes an animal; it does not remove animals below 400 kg.
- Weight at least 400 kg means horse; less means pony. Missing or invalid weight remains unknown, rather than being treated as zero. Preserve actual numeric zero.
- Require a trimmed name for Add and Edit. Existing missing names display `-` until repaired.
- Optional numbers must be finite and non-negative. Height units, realistic upper bounds and name uniqueness are unspecified; do not invent those rules.
- “All details” includes additional returned properties, shown read-only. Only the four documented fields are editable.
- Exactly two comparison selections may span pages. New records appear on their collection page and become selected.

## Scope and limitations

- Use the supplied backend. Adding a database, authentication, deletion, search and remote deployment is outside this frontend activity.
- Do not automatically retry writes. A lost response may follow a successful create. Keep the draft, explain uncertainty and let the user check the list. Once an ID is confirmed, retry only the subsequent read.
- Show slow feedback after 2 seconds; stop waiting after 10 seconds. Reads can be retried explicitly. Retain last usable data on a failed refresh.
- Keep writes pessimistic. Add/Edit require a usable, settled collection so a save cannot replace an as-yet-unknown list with a partial snapshot. Prevent dismissal during a save. Confirm abandoning dirty drafts. Drafts do not survive browser reloads.
- Production needs durable backend storage, permissions/auditing, agreed measurement rules, server pagination and write-concurrency/idempotency support.
- Browser automation is not a substitute for manual screen-reader testing or comprehensive device coverage.
- The original timebox is 3–5 hours. Later requested refinements are identified in the decision log; no unmeasured claim is made about total elapsed implementation time.

## Deployment if required

The current exercise runs locally against the supplied Docker API. A hosted browser's `localhost` points to the visitor's device; uploading `dist/` alone would not make that API available.

- **Frontend:** build with `npm run build` and serve `dist/` from an HTTPS static host/CDN. The Vite development/preview proxy is not production infrastructure. Route same-origin `/api` requests through an ingress or backend-for-frontend to the hosted API. A separate API origin would need an explicit base URL, CORS and credential configuration.
- **Backend:** deploy a maintained API with durable database storage, migrations and backups, preserving or deliberately versioning the current contract. Do not publicly expose the supplied unauthenticated, in-memory test container as the production backend.
- **Authentication:** integrate an existing identity provider using OIDC, with server-managed sessions. Prefer `HttpOnly`, `Secure` cookies with an appropriate `SameSite` policy for a same-origin web app; add CSRF protection for state-changing requests and handle expired sessions in the UI. These flows are not implemented in this exercise.
- **Authorization:** the backend must enforce user/tenant access to each record and operation, validate requests and audit changes. Hiding UI controls or configuring CORS does not enforce access permissions.
- **Release/operations:** verify against staging, run CI checks before deployment, monitor API errors/latency and support rollback. Keep database credentials, client secrets and signing keys server-side; `VITE_*` values are exposed in the browser bundle.

References: [Vite deployment](https://vite.dev/guide/static-deploy.html), [Vite environment variables](https://vite.dev/guide/env-and-mode), [OWASP sessions](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
