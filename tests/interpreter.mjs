import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const originalFetch = globalThis.fetch;
try {
  const { isAnimationSpec, isVectorPath } = await server.ssrLoadModule('/src/specifications.ts');
  const { interpretBrief } = await server.ssrLoadModule('/server/interpreter.ts');
  const { normalizeModelSpec, modelSpecProblem } = await server.ssrLoadModule('/server/model-spec.ts');
  const valid = {
    version: 1, category: 'Typography', title: 'Launch',
    description: 'A violet title slides into view.', colors: ['#101020', '#9977FF', '#FFFFFF'],
    duration: 5, aspectRatio: '16:9', motion: 'slide', easing: 'ease-in-out',
  };
  assert.ok(isAnimationSpec(valid));
  const layer = { name: 'Hill', path: 'M 0 400 Q 200 200 400 400 L 800 450 L 0 450 Z',
    fill: '#448855', stroke: 'none', strokeWidth: 0, motion: 'sway' };
  const illustrated = { ...valid, category: 'Illustration',
    layers: Array.from({ length: 12 }, (_, i) => ({ ...layer, name: 'Layer ' + i, motion: i ? 'bob' : 'sway' })),
    labels: [{ text: 'Hello', x: 30, y: 50, size: 24, fill: '#FFFFFF' }] };
  assert.ok(isVectorPath('M10 20 C30 40 50 60 70 80 Z'));
  assert.ok(isVectorPath('M 1e2 20 L 200 30 Z'));
  for (const path of ['M0 0 L10', 'M0 0 <script>', 'M0 0 L9000 1', 'L0 0'])
    assert.equal(isVectorPath(path), false);
  assert.ok(isAnimationSpec(illustrated));
  assert.ok(isAnimationSpec({ ...illustrated, layers: illustrated.layers.slice(0, 3) }));
  const normalized = normalizeModelSpec({ ...valid, category: ' typography ', duration: '5',
    colors: ['101020', '#97f', '#ffffff'], layers: [], labels: [] });
  assert.ok(isAnimationSpec(normalized));
  assert.equal(normalized.colors[1], '#9977ff');
  const normalizedLayer = normalizeModelSpec({ ...illustrated, layers: illustrated.layers.map(l => ({
    ...l, motion: 'SWING', pivot: null, stroke: 'NONE', strokeWidth: '0',
  })) });
  assert.ok(isAnimationSpec(normalizedLayer));
  assert.equal(normalizedLayer.layers[0].motion, 'sway');
  assert.equal(modelSpecProblem({ ...illustrated, layers: [layer] }), 'illustration layer count');
  assert.equal(modelSpecProblem({ ...illustrated, layers: illustrated.layers.map((l, i) =>
    i === 2 ? { ...l, path: 'invalid' } : l) }), 'illustration layer 3');
  assert.equal(isAnimationSpec({ ...illustrated, layers: [] }), false);
  assert.equal(isAnimationSpec({ ...illustrated, layers: [{ ...layer, fill: 'url(x)' }] }), false);
  assert.equal(isAnimationSpec({ ...valid, layers: illustrated.layers }), false);
  const { SceneRenderer, sceneSize, ease } = await server.ssrLoadModule('/src/scene-renderer.tsx');
  const { SceneEditor, updateColor, previewSpeeds } = await server.ssrLoadModule('/src/scene-editor.tsx');
  const recolored = updateColor(valid, 1, '#123456');
  assert.equal(recolored.colors[1], '#123456');
  assert.equal(valid.colors[1], '#9977FF');
  assert.equal(updateColor(valid, 1, 'invalid'), valid);
  assert.ok(isAnimationSpec(recolored));
  const editor = renderToStaticMarkup(React.createElement(SceneEditor, {
    spec: valid, speed: 1, onChange() {}, onSpeedChange() {},
  }));
  for (const label of ['Title', 'Category', 'Aspect ratio', 'Motion', 'Easing', 'Duration', 'Preview speed', 'Scene palette'])
    assert.ok(editor.includes(label), label + ' control missing');
  assert.deepEqual(previewSpeeds, [.5, 1, 1.5, 2]);
  assert.deepEqual(sceneSize('9:16'), [450, 800]);
  assert.deepEqual(sceneSize('1:1'), [600, 600]);
  assert.equal(ease(.5, 'ease-in-out'), .5);
  const vectorFrame = p => renderToStaticMarkup(React.createElement(SceneRenderer, { spec: illustrated, progress: p }));
  assert.ok(vectorFrame(.4).includes(layer.path));
  assert.ok(vectorFrame(.4).includes('Hello'));
  assert.notEqual(vectorFrame(.1), vectorFrame(.7));
  assert.equal(vectorFrame(.4), vectorFrame(.4));
  assert.ok(ease(.5, 'ease-in') < .5);
  for (const category of ['Typography', 'Logo reveals', 'HUD interfaces', 'Particles']) {
    for (const motion of ['reveal', 'slide', 'rotate', 'drift', 'pulse']) {
      const scene = { ...valid, category, motion, aspectRatio: '9:16' };
      const frame = (progress) => renderToStaticMarkup(React.createElement(SceneRenderer, { spec: scene, progress }));
      assert.ok(frame(.4).includes('viewBox="0 0 450 800"'));
      assert.ok(frame(.4).includes('Launch'));
      assert.notEqual(frame(.1), frame(.7));
      assert.equal(frame(.4), frame(.4));
    }
  }
  for (const invalid of [null, { ...valid, colors: ['red'] }, { ...valid, duration: 100 },
    { ...valid, category: 'Unknown' }, { ...valid, extra: true }]) assert.equal(isAnimationSpec(invalid), false);
  globalThis.fetch = async (_url, options) => {
    assert.equal(JSON.parse(options.body).keep_alive, 0);
    assert.equal(JSON.parse(options.body).stream, true);
    const content = JSON.stringify(valid);
    return new Response([JSON.stringify({ message: { content: content.slice(0, 20) } }),
      JSON.stringify({ message: { content: content.slice(20) }, done: true })].join('\n'));
  };
  assert.deepEqual(await interpretBrief('A violet title'), valid);
  globalThis.fetch = async () => new Response(JSON.stringify({ message: { content: '{}' }, done: true }));
  await assert.rejects(() => interpretBrief('A violet title'), /invalid specification/);
  globalThis.fetch = async () => new Response(JSON.stringify({ message: { content: '{' } }));
  await assert.rejects(() => interpretBrief('A violet title'), /before completing/);
  globalThis.fetch = async () => new Response(JSON.stringify({ message: { content: '{' }, done: true, done_reason: 'length' }));
  await assert.rejects(() => interpretBrief('A violet title'), /output limit/);
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Model unavailable' }));
  await assert.rejects(() => interpretBrief('A violet title'), /Model unavailable/);
  globalThis.fetch = originalFetch;
  if (process.env.OLLAMA_LIVE_TEST === '1') {
    const result = await interpretBrief('A 5-second cinematic title reading Launch, with violet and white colors, sliding in.');
    assert.ok(isAnimationSpec(result));
    console.log('Live Ollama result:', JSON.stringify(result));
  }
  console.log('Specification and interpreter tests passed.');
} finally {
  globalThis.fetch = originalFetch;
  await server.close();
}
