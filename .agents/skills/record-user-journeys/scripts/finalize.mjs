import { execFileSync } from 'node:child_process';
import { lstatSync, realpathSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../../../../', import.meta.url)));
const output = path.join(root, 'recordings/user-journeys');
const filename = process.argv[2];
if (!filename || path.basename(filename) !== filename || !filename.endsWith('.webm')) {
  throw new Error('Pass one WebM filename from recordings/user-journeys.');
}

if (realpathSync(output) !== output) throw new Error('Recording directory must not be symlinked.');
const source = path.join(output, filename);
if (!lstatSync(source).isFile() || lstatSync(source).isSymbolicLink()) {
  throw new Error('Recording input must be a regular file.');
}

const target = source.replace(/\.webm$/, '.mp4');
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
execFileSync(
  ffmpeg,
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-n',
    '-i',
    source,
    '-an',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '22',
    '-vf',
    'pad=ceil(iw/2)*2:ceil(ih/2)*2',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    target,
  ],
  { stdio: 'inherit' },
);
const metadata = JSON.parse(
  execFileSync(
    process.env.FFPROBE_PATH || 'ffprobe',
    ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', target],
    { encoding: 'utf8' },
  ),
);
const video = metadata.streams.find((stream) => stream.codec_type === 'video');
if (
  video?.codec_name !== 'h264' ||
  video.pix_fmt !== 'yuv420p' ||
  !(Number(metadata.format.duration) > 0)
) {
  throw new Error('MP4 validation failed; keep the original WebM for inspection.');
}

execFileSync(ffmpeg, ['-v', 'error', '-i', target, '-f', 'null', '-'], { stdio: 'inherit' });
unlinkSync(source);
console.log(
  JSON.stringify({
    file: path.basename(target),
    codec: video.codec_name,
    pixelFormat: video.pix_fmt,
    width: video.width,
    height: video.height,
    duration: Number(metadata.format.duration),
  }),
);
