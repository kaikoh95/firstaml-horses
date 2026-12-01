# Working on this assessment

- Read the original brief in `docs/` and the README before changing scope.
- Keep horse business rules under `src/features/horses`; share UI or hooks when behaviour is repeated. Keep comments for non-obvious constraints.
- Preserve the supplied API contract, including PUT creation and JSON-string IDs. The supplied backend is in-memory; do not imply durable storage or silently add another source of truth.
- Update `DECISIONS.md` for choices/trade-offs, `ASSUMPTIONS.md` for unknowns/constraints and `AI_TRACE.md` for prompts, steering, corrections and actual check results. Do not invent candidate ownership, review or measurements.
- Record acted-on implementation requests and their changes; leave discussion-only questions out of the steering/AI trace.
- Use focused commits. Keep credentials, generated output and unrelated Prep Station material out of this repository.
- Run `npm run lint`, `npm test`, `npm run test:stories`, `npm run test:e2e` and `npm run format:check` for relevant changes. E2E includes the production build/type-check. Use `npm run test:api` for API-contract changes; it owns a disposable container and must not write to an existing API.
- Keep the first six E2E cases mapped to Tasks 1–6. Prefer granular unit checks, then Storybook component interactions, then full-app journeys for integration risks.
- Report failures and limitations honestly. Publishing a repository does not authorise sending a submission or inviting collaborators.
