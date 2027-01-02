import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { Resvg } from '@resvg/resvg-js';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
const originalFetch = globalThis.fetch;
const previousUrl = process.env.COMFYUI_URL;
const previousCheckpoint = process.env.COMFYUI_CHECKPOINT;
try {
  const { artworkWorkflow, generateArtwork, artworkConfigured } = await server.ssrLoadModule('/server/artwork.ts');
  const { isAnimationSpec } = await server.ssrLoadModule('/src/specifications.ts');
  const { SceneRenderer } = await server.ssrLoadModule('/src/scene-renderer.tsx');
  process.env.COMFYUI_URL = 'http://comfy.test';
  process.env.COMFYUI_CHECKPOINT = 'test.safetensors';
  assert.ok(artworkConfigured());
  const workflow = artworkWorkflow('underwater', 'test.safetensors', 1024, 576, 42);
  assert.equal(workflow['2'].inputs.text, 'underwater');
  assert.equal(workflow['5'].inputs.seed, 42);
  const png = new Resvg('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="#ff0000"/></svg>').render().asPng();
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/prompt')) {
      const body = JSON.parse(options.body);
      assert.equal(body.prompt['4'].inputs.width, 576);
      return Response.json({ prompt_id: 'job-1' });
    }
    if (url.endsWith('/history/job-1')) return Response.json({
      'job-1': { outputs: { '7': { images: [{ filename: 'scene.png', subfolder: '', type: 'output' }] } } },
    });
    if (url.includes('/view?')) return new Response(png);
    throw new Error('Unexpected request');
  };
  const spec = await generateArtwork('A submarine in 9:16 for 8 seconds');
  assert.ok(isAnimationSpec(spec));
  assert.equal(spec.duration, 8);
  assert.equal(spec.aspectRatio, '9:16');
  const svg = renderToStaticMarkup(React.createElement(SceneRenderer, { spec, progress: .5 }))
    .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  assert.ok(svg.includes('data:image/png;base64,'));
  const frame = new Resvg(svg).render();
  assert.equal(frame.width, 450);
  const center = (400 * frame.width + 225) * 4;
  assert.deepEqual([...frame.pixels.subarray(center, center + 3)], [255, 0, 0]);
  assert.equal(isAnimationSpec({ ...spec, artwork: 'https://example.com/image.png' }), false);
  globalThis.fetch = async () => new Response('', { status: 400 });
  await assert.rejects(() => generateArtwork('A scene'), /rejected/);
  console.log('Artwork workflow and raster rendering tests passed.');
} finally {
  globalThis.fetch = originalFetch;
  if (previousUrl === undefined) delete process.env.COMFYUI_URL; else process.env.COMFYUI_URL = previousUrl;
  if (previousCheckpoint === undefined) delete process.env.COMFYUI_CHECKPOINT; else process.env.COMFYUI_CHECKPOINT = previousCheckpoint;
  await server.close();
}
