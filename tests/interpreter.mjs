import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const originalFetch = globalThis.fetch;
try {
  const { isAnimationSpec } = await server.ssrLoadModule('/src/specifications.ts');
  const { interpretBrief } = await server.ssrLoadModule('/server/interpreter.ts');
  const valid = {
    version: 1, category: 'Typography', title: 'Launch',
    description: 'A violet title slides into view.', colors: ['#101020', '#9977FF', '#FFFFFF'],
    duration: 5, aspectRatio: '16:9', motion: 'slide', easing: 'ease-in-out',
  };
  assert.ok(isAnimationSpec(valid));
  for (const invalid of [null, { ...valid, colors: ['red'] }, { ...valid, duration: 100 },
    { ...valid, category: 'Unknown' }, { ...valid, extra: true }]) assert.equal(isAnimationSpec(invalid), false);
  globalThis.fetch = async (_url, options) => {
    assert.equal(JSON.parse(options.body).keep_alive, 0);
    return { ok: true, json: async () => ({ message: { content: JSON.stringify(valid) } }) };
  };
  assert.deepEqual(await interpretBrief('A violet title'), valid);
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ message: { content: '{}' } }) });
  await assert.rejects(() => interpretBrief('A violet title'), /invalid specification/);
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
