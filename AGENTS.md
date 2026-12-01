# Working on this app

- Read the README and relevant requirements before changing scope.
- Group domain-specific logic by feature. Share components and helpers when behaviour repeats; keep component styles nearby. Keep comments for non-obvious constraints.
- Preserve documented API behaviour and make storage, failure and access-control limitations explicit.
- Record assumptions, decisions and trade-offs in `docs/ASSUMPTIONS.md`; record acted-on prompts, changes and verification in `docs/AI_TRACE.md`. Keep discussion-only questions out of the trace.
- Update and test your changes as you work. Prefer granular unit checks, then Storybook component interactions, then full-app journeys for integration risks. Keep coverage aligned with current requirements and use disposable fixtures for write tests.
- When user journeys change, update their coverage and use the repository recording skill to refresh walkthroughs. Keep run-specific counts, filenames and outcomes in the generated manifest and summary.
- Use focused commits. Keep credentials, temporary build/browser output and unrelated material out of the repository.
- Report failures and limitations accurately. Publishing a repository does not authorise sending a submission or inviting collaborators.
