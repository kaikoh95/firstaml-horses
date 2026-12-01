import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../../../../', import.meta.url)));
const parent = path.join(root, 'recordings');
const output = path.join(parent, 'user-journeys');
const workParent = path.join(root, '.playwright-cli');
const work = path.join(workParent, 'journey-work');
const timestamp = new Date().toISOString();
const suffix = timestamp.replace(/[:.]/g, '-');
const playwright = path.join(root, 'node_modules/playwright/cli.js');

for (const executable of [
  process.env.FFMPEG_PATH || 'ffmpeg',
  process.env.FFPROBE_PATH || 'ffprobe',
]) {
  execFileSync(executable, ['-version'], { stdio: 'ignore' });
}

const report = JSON.parse(
  execFileSync(process.execPath, [playwright, 'test', '--list', '--reporter=json'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }),
);
const journeys = new Map();

function collect(suite) {
  for (const spec of suite.specs || []) {
    if (!spec.tags?.some((tag) => tag.replace(/^@/, '') === 'journey')) continue;
    journeys.set(spec.id, { title: spec.title, file: spec.file, line: spec.line });
  }
  for (const child of suite.suites || []) collect(child);
}

for (const suite of report.suites || []) collect(suite);
if (!journeys.size) throw new Error('No @journey cases found; no recordings were removed.');

for (const directory of [parent, output, workParent, work]) {
  if (!existsSync(directory)) continue;
  const stat = lstatSync(directory);
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error('Recording output must be a real directory inside this repository.');
  }
}

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
mkdirSync(work, { recursive: true });

const devices = {
  desktop: { viewport: { width: 1440, height: 1000 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};
const launchOptions = { headless: true };
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) {
  launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
} else if (existsSync(macChrome)) {
  launchOptions.executablePath = macChrome;
}

for (const [device, contextOptions] of Object.entries(devices)) {
  writeFileSync(
    path.join(work, `${device}.config.json`),
    JSON.stringify(
      {
        browser: { browserName: 'chromium', isolated: true, launchOptions, contextOptions },
        outputDir: work,
        outputMode: 'stdout',
      },
      null,
      2,
    ) + '\n',
  );
}

const captures = [...journeys.values()].flatMap((journey, index) => {
  const slug = journey.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 76);
  return Object.keys(devices).map((device) => ({
    ...journey,
    device,
    video: `${String(index + 1).padStart(2, '0')}-${slug}-${device}-${suffix}.mp4`,
    rawVideo: `${String(index + 1).padStart(2, '0')}-${slug}-${device}-${suffix}.webm`,
    status: 'NOT RUN',
  }));
});
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const dirty = Boolean(
  execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim(),
);
const manifest = {
  timestamp,
  revision,
  dirty,
  baseUrl: process.env.JOURNEY_BASE_URL || 'http://127.0.0.1:5194',
  devices,
  workDir: '.playwright-cli/journey-work',
  captures,
};
writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const rows = captures.map(
  (capture) =>
    `| ${capture.title.replaceAll('|', '\\|')} | ${capture.device} | NOT RUN | [Video](${capture.video}) | Awaiting capture. |`,
);
writeFileSync(
  path.join(output, 'summary.md'),
  [
    '# User journey recordings',
    '',
    `Prepared: ${timestamp}. Target: ${manifest.baseUrl}.`,
    `Source: ${revision}. Working tree: ${dirty ? 'modified' : 'clean'}.`,
    'Browser: Chromium. Desktop: 1440×1000. Mobile: 390×844 with touch/mobile emulation.',
    'Deliverables: H.264 MP4 videos, yuv420p, with fast-start metadata for easy playback.',
    '',
    'Preparation only; no journeys have been recorded or verified yet.',
    '',
    '| Journey | Device | Outcome | Recording | Observation |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
    '',
    `Totals: 0 passed; 0 failed; 0 blocked; ${captures.length} not run.`,
    '',
  ].join('\n'),
);
console.log(
  JSON.stringify(
    {
      output,
      timestamp,
      journeys: journeys.size,
      captures: captures.length,
      summary: path.join(output, 'summary.md'),
    },
    null,
    2,
  ),
);
