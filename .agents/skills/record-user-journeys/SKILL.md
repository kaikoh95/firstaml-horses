---
name: record-user-journeys
description: Record this app's browser user journeys with Playwright CLI on desktop and mobile, replace previous local captures, and report observed outcomes. Use for walkthrough videos, not unit or component tests.
---

# Record user journeys

Work from the repository root. Record actual browser interactions through Playwright CLI. Read the current E2E journeys and relevant requirements; do not record unit/functional tests or Storybook component checks.

## Prepare

1. Check `npx --no-install playwright cli --help`. This repo already has a CLI-capable Playwright development dependency. If unavailable, check `npx --no-install playwright-cli --help`; if neither works, install `npm install --save-dev --save-exact @playwright/cli` and use `npx --no-install playwright-cli` below. Use local dependencies, not a global install. Install the matching Chromium binary if needed. Video also requires `npx --no-install playwright install ffmpeg`; this downloads Playwright's binary without changing system FFmpeg.
2. Close only this skill's `journey-desktop` and `journey-mobile` CLI sessions. Do not use `close-all`, `kill-all`, or attach to the user's browser.
3. Run `node .agents/skills/record-user-journeys/scripts/prepare.mjs` once per batch. It clears only `recordings/user-journeys/`, including previous videos and summary, then creates the current manifest, device configurations and initial `summary.md`. It refuses symlinked output directories. Do not clear between individual journeys or devices.
4. Read `recordings/user-journeys/manifest.json`. It discovers current E2E cases tagged `@journey`; it does not execute them. Include every discovered journey on both devices. If a new user journey lacks the tag, update its classification before preparing; keep automated-only checks untagged or separately tagged.
5. Start the local app using the README. Prefer controlled API fixtures modelled on `tests/e2e/fixture.mjs`; use CLI `run-code`/`page.route` to establish fixtures before navigation. Do not mutate an existing user API to manufacture test data. If a required scenario cannot be established, report it as blocked.

## Record each journey and device

Use the generated device config: desktop is 1440×1000; mobile is 390×844 with touch/mobile emulation. These are browser emulations, not physical-device coverage. Use one fresh named session per journey so state does not leak across captures.

```sh
npx --no-install playwright cli -s=journey-desktop open about:blank --config=recordings/user-journeys/desktop.config.json
npx --no-install playwright cli -s=journey-desktop video-start recordings/user-journeys/<manifest-filename>.webm --size=1440x1000 --cursor
npx --no-install playwright cli -s=journey-desktop goto http://127.0.0.1:5194
npx --no-install playwright cli -s=journey-desktop snapshot
```

Drive the real UI using `click`, `fill`, `press`, `check` and `run-code`. Read fresh snapshots before using element references. `run-code --filename=<file>` can replay a complete journey with controlled request fixtures and observable UI assertions. Keep generated replay files in the ignored output folder. Do not change app DOM/state to fake a successful interaction. Capture the trigger, action, relevant loading/error feedback and final visible outcome.

Always call `video-stop`, including after a failure, then close that named session. Verify the video exists and is non-empty before marking a capture successful. Use `journey-mobile` with its config and `--size=390x844` for the mobile capture. Follow manifest filenames: `<journey>-<device>-<UTC-datetimestamp>.webm`; the timestamp must remain the filename suffix. Use a new batch timestamp on the next recording run.

```sh
npx --no-install playwright cli -s=journey-desktop video-stop
npx --no-install playwright cli -s=journey-desktop close
```

## Report

Update `recordings/user-journeys/summary.md` even when some captures fail or are blocked. Include:

- Timestamp, target URL, source revision, working-tree status and browser/device settings.
- One row per journey/device: PASS, FAIL, BLOCKED or NOT RUN; relative video link; expected versus observed outcome; useful error details.
- Totals, unresolved issues and any retries. PASS requires both observed success and a valid saved video; do not infer it from an earlier test run.

Keep videos, manifests, generated configs/replays and `summary.md` local and Git-ignored. Commit only this skill, reusable helpers, dependency changes when needed and the relevant decision record. Do not upload recordings as CI artifacts.
