# Working on this app

- Read the README and relevant requirements before changing scope.
- Group domain-specific logic by feature. Share components and helpers when behaviour repeats; keep component styles nearby. Keep comments for non-obvious constraints.
- Preserve documented API behaviour and make storage, failure and access-control limitations explicit.
- Record assumptions, decisions and trade-offs in `docs/ASSUMPTIONS.md`; record acted-on prompts, changes and verification in `docs/AI_TRACE.md`. Keep discussion-only questions out of the trace.
- Update and test your changes as you work. Prefer granular unit checks, then Storybook component interactions, then full-app journeys for integration risks. Keep coverage aligned with current requirements and use disposable fixtures for write tests.
- Tag user-facing E2E journeys for the recording skill. Commit the current MP4 recordings, manifest and summary; keep temporary browser/replay files ignored. Fresh runs replace the current recordings.
- Use focused commits. Keep credentials, generated output and unrelated material out of the repository.
- Report failures and limitations accurately. Publishing a repository does not authorise sending a submission or inviting collaborators.
