---
name: record-user-journeys
description: Record this app's browser user journeys with Playwright CLI on desktop and mobile, replace previous local captures, save H.264 MP4s and report observed outcomes. Use for walkthrough videos, not unit or component tests.
---

# Record user journeys

Work from the repository root. Record actual browser interactions through Playwright CLI. Read the current E2E journeys and relevant requirements; do not record unit/functional tests or Storybook component checks.

## Prepare

1. Check `npx --no-install playwright cli --help`. This repo already has a CLI-capable Playwright development dependency. If unavailable, check `npx --no-install playwright-cli --help`; if neither works, install `npm install --save-dev --save-exact @playwright/cli` and use `npx --no-install playwright-cli` below. Use local dependencies, not a global install. Install the matching Chromium binary if needed. Video capture requires `npx --no-install playwright install ffmpeg`. MP4 conversion also needs system `ffmpeg` and `ffprobe` with the `libx264` encoder (or `FFMPEG_PATH`/`FFPROBE_PATH`). Check these before clearing old captures; report missing prerequisites instead of claiming success.
2. Close only this skill's `journey-desktop` and `journey-mobile` CLI sessions. Do not use `close-all`, `kill-all`, or attach to the user's browser.
3. Run `node .agents/skills/record-user-journeys/scripts/prepare.mjs` once per batch. It clears only `recordings/user-journeys/`, including previous videos and summary, then creates the current manifest and initial `summary.md`. Temporary device configurations and replay files belong in ignored `.playwright-cli/journey-work/`. It refuses symlinked output directories. Do not clear between individual journeys or devices.
4. Read `recordings/user-journeys/manifest.json`. It discovers current E2E cases tagged `@journey`; it does not execute them. Record every discovered journey on both devices in a full run. A two-device sample only validates tooling; it does not complete this skill. Complete the full manifest even if one capture fails, and report the failure. If a new user journey lacks the tag, update its classification before preparing; keep automated-only checks untagged or separately tagged.
5. Start the local app using the README. Prefer controlled API fixtures modelled on `tests/e2e/fixture.mjs`; use CLI `run-code`/`page.route` to establish fixtures before navigation. Scope interception to the target origin's `/api/` URL; a broad `**/api/**` also matches Vite source imports under feature API folders. Do not mutate an existing user API to manufacture test data. If a required scenario cannot be established, report it as blocked.

## Record each journey and device

Use the generated device config: desktop is 1440×1000; mobile is 390×844 with touch/mobile emulation. These are browser emulations, not physical-device coverage. Use one fresh named session per journey so state does not leak across captures.

```sh
npx --no-install playwright cli -s=journey-desktop open about:blank --config=.playwright-cli/journey-work/desktop.config.json
npx --no-install playwright cli -s=journey-desktop video-start recordings/user-journeys/<manifest-filename>.webm --size=1440x1000 --cursor
npx --no-install playwright cli -s=journey-desktop goto http://127.0.0.1:5194
npx --no-install playwright cli -s=journey-desktop snapshot
```

Navigate first, pause briefly so the initial screen is readable, and keep a visible cursor/click indicator. Use natural typing where useful and pause at important results; avoid an unreadable test-speed video.

Drive the real UI using `click`, `fill`, `press`, `check` and `run-code`. Read fresh snapshots before using element references. `run-code --filename=<file>` can replay a complete journey with controlled request fixtures and observable UI assertions. Keep generated replay files in ignored `.playwright-cli/journey-work/`. Do not change app DOM/state to fake a successful interaction. Capture the trigger, action, relevant loading/error feedback and final visible outcome. For native browser confirmation prompts, use separate CLI `dialog-accept`/`dialog-dismiss` commands; a `run-code` call can return while waiting for the prompt. If the triggering key/click command waits for the native prompt, issue the response command while that trigger is pending, then await both. Confirm the resulting page state before proceeding. Brief recording chapters can identify a native choice that the page screencast cannot show.

The CLI capture filename must use `rawVideo`, not the final `video` MP4 name. Always call `video-stop`, including after a failure, then close that named session. Mark success only after the observed journey and MP4 conversion/validation both pass. Use `journey-mobile` with its config and `--size=390x844` for the mobile capture. Capture to the manifest `rawVideo` WebM filename. Then run `node .agents/skills/record-user-journeys/scripts/finalize.mjs <rawVideo-filename>` to create the matching H.264 MP4 with `yuv420p` and fast-start metadata. Playwright CLI captures WebM natively; changing its extension alone does not produce an MP4. The helper probes and decodes the MP4 before removing the intermediate WebM. Final names are `<journey>-<device>-<UTC-datetimestamp>.mp4`; keep the timestamp as the filename suffix. Use a new batch timestamp on the next recording run.

```sh
npx --no-install playwright cli -s=journey-desktop video-stop
npx --no-install playwright cli -s=journey-desktop close
node .agents/skills/record-user-journeys/scripts/finalize.mjs <manifest-rawVideo-filename>.webm
```

## Report

Update `recordings/user-journeys/summary.md` even when some captures fail or are blocked. Include:

- Timestamp, target URL, source revision, working-tree status and browser/device settings.
- One row per journey/device: PASS, FAIL, BLOCKED or NOT RUN; relative video link; expected versus observed outcome; useful error details.
- Totals, unresolved issues and any retries. PASS requires both observed success and a validated, playable MP4; do not infer it from an earlier test run.

Inspect representative opening, action and result frames on both devices, and open an MP4 locally to check playback. Link MP4s in the summary.

Commit the completed MP4s, manifest and `summary.md` in `recordings/user-journeys/`, together with relevant skill/decision updates. Fresh runs replace the current tracked captures; Git history retains older versions. Remove intermediate WebMs after successful conversion. Keep browser logs, configs and replay scripts outside the recording folder in ignored `.playwright-cli/journey-work/`. No files inside `recordings/user-journeys/` are Git-ignored. Do not upload scratch files as CI artifacts.
