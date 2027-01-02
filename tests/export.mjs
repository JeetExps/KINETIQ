import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createServer } from 'vite';

const directory = await mkdtemp(join(tmpdir(), 'kinetiq-test-'));
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { renderVideo } = await server.ssrLoadModule('/server/video-export.ts');
  const spec = {
    version: 1, category: 'Typography', title: 'Launch',
    description: 'A violet title slides in.', colors: ['#101020', '#9977FF', '#FFFFFF'],
    duration: 2, aspectRatio: '16:9', motion: 'slide', easing: 'ease-out',
  };
  const file = join(directory, 'test.mp4');
  const progress = [];
  const full = process.env.EXPORT_FULL_TEST === '1';
  await renderVideo(spec, file, { ...(full ? {} : { shortEdge: 90, fps: 4 }), onProgress: n => progress.push(n) });
  const bytes = await readFile(file);
  assert.equal(bytes.toString('ascii', 4, 8), 'ftyp');
  assert.ok(bytes.length > 1000);
  const require = createRequire(import.meta.url);
  const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;
  const info = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' }).stderr;
  assert.match(info, /Video: h264/);
  assert.ok(info.includes(full ? '1920x1080' : '160x90'), info);
  assert.equal(progress.at(-1), full ? 48 : 8);
  console.log('MP4 export test passed.');
  const gif = join(directory, 'test.gif');
  const gifProgress = [];
  const fullGif = process.env.EXPORT_GIF_FULL_TEST === '1';
  await renderVideo(spec, gif, {
    format: 'gif', ...(fullGif ? {} : { shortEdge: 90, fps: 4 }),
    onProgress: n => gifProgress.push(n),
  });
  const gifBytes = await readFile(gif);
  assert.match(gifBytes.toString('ascii', 0, 6), /^GIF8[79]a$/);
  const gifInfo = spawnSync(ffmpeg, ['-hide_banner', '-i', gif], { encoding: 'utf8' }).stderr;
  assert.match(gifInfo, /Video: gif/);
  assert.ok(gifInfo.includes(fullGif ? '1280x720' : '160x90'), gifInfo);
  assert.equal(gifProgress.at(-1), fullGif ? 30 : 8);
  console.log('GIF export test passed.');
} finally {
  await server.close();
  await rm(directory, { recursive: true, force: true });
}
