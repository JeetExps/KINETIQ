import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Resvg } from '@resvg/resvg-js';
import { SceneRenderer, sceneSize } from '../src/scene-renderer';
import type { AnimationSpec } from '../src/specifications';
import { exportFormats, type ExportFormat } from '../src/export-formats';

const require = createRequire(import.meta.url);
const { path: ffmpegPath } = require('@ffmpeg-installer/ffmpeg') as { path: string };

type RenderOptions = {
  format?: ExportFormat;
  shortEdge?: number;
  fps?: number;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number) => void;
};

// resvg returns premultiplied RGBA. ProRes expects straight alpha.
export function unpremultiply(pixels: Buffer) {
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];
    if (alpha > 0 && alpha < 255) {
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.min(255, Math.round(pixels[i + c] * 255 / alpha));
    }
  }
  return pixels;
}

// Frames are streamed to FFmpeg so a full video never needs to fit in memory.
export async function renderVideo(spec: AnimationSpec, output: string, options: RenderOptions = {}) {
  const format = options.format ?? 'mp4';
  const shortEdge = options.shortEdge ?? exportFormats[format].shortEdge;
  const fps = options.fps ?? exportFormats[format].fps;
  const [sceneWidth, sceneHeight] = sceneSize(spec.aspectRatio);
  const factor = shortEdge / Math.min(sceneWidth, sceneHeight);
  const width = Math.round(sceneWidth * factor / 2) * 2;
  const height = Math.round(sceneHeight * factor / 2) * 2;
  const total = Math.ceil(spec.duration * fps);
  const encoding = format === 'mp4' ? [
    '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast', '-crf', '20',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  ] : format === 'mov' ? [
    '-c:v', 'prores_ks', '-threads', '2', '-profile:v', '4',
    '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16',
  ] : [
    '-filter_complex_threads', '1',
    '-filter_complex', '[0:v]split[a][b];[a]palettegen=stats_mode=single[p];[b][p]paletteuse=new=1:dither=bayer',
    '-loop', '0',
  ];
  const child = spawn(ffmpegPath, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${width}x${height}`,
    '-framerate', String(fps), '-i', 'pipe:0', '-an',
    ...encoding, output,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let errorText = '';
  child.stderr.on('data', chunk => { errorText = (errorText + String(chunk)).slice(-4000); });
  let spawnError: Error | undefined;
  child.on('error', error => { spawnError = error; });
  const closed = new Promise<number | null>(resolve => child.on('close', resolve));
  const abort = () => child.kill();
  options.signal?.addEventListener('abort', abort, { once: true });
  if (options.signal?.aborted) abort();
  async function* frames() {
    for (let i = 0; i < total; i++) {
      options.signal?.throwIfAborted();
      const svg = renderToStaticMarkup(createElement(SceneRenderer, { spec, progress: i / total, transparent: format === 'mov' }))
        .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      const image = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render();
      if (image.width !== width || image.height !== height) throw new Error('Unexpected frame dimensions.');
      const pixels = Buffer.from(image.pixels);
      yield format === 'mov' ? unpremultiply(pixels) : pixels;
      options.onProgress?.(i + 1, total);
    }
  }
  try {
    await pipeline(Readable.from(frames()), child.stdin, { signal: options.signal });
    const code = await closed;
    if (spawnError || code !== 0) throw new Error(spawnError?.message || errorText || 'FFmpeg could not encode the video.');
  } catch (error) {
    child.kill();
    await closed;
    throw error;
  } finally {
    options.signal?.removeEventListener('abort', abort);
  }
}
