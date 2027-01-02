import { animationSchema, isAnimationSpec } from '../src/specifications';
import { modelSpecProblem, normalizeModelSpec } from './model-spec';

export const ollamaHost = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
export const ollamaModel = process.env.OLLAMA_MODEL || 'qwen3:4b';
const instructions = `You are a motion graphics creative director. Convert the brief into a specification matching the JSON schema. Preserve requested on-screen text in title. Default to 5 seconds, 16:9 and ease-in-out.
Use Illustration for any described subject, environment, character, object, diagram or visual style. Use Typography, Logo reveals, HUD interfaces or Particles only when the user explicitly asks for that kind of abstract graphic.
For Illustration, draw the requested scene with at least 12 distinct layered SVG paths. Use an 800 by 450 coordinate canvas, back-to-front order, and multiple shapes per object. Describe the silhouette of each subject with curves, then add separate details, shading, outlines and highlights appropriate to the requested style. Use the entire composition and make the main subject recognizable. Each layer needs name, path, fill, stroke, strokeWidth and motion. Use valid SVG path commands M L C Q Z, hex colors or none for paint. Assign subtle bob, sway, rise or pulse to moving parts and still to others. Include labels only for requested visible text, with x and y at the text baseline. Background is colors[0], so avoid a full-canvas background path. Draw the actual subjects instead of generic symbols.
For parts that should move together, use the same motion. For a hinged gesture use swing with a pivot object containing x and y at the joint, and use the same pivot for all parts of that gesture. Omit pivot for other motions.
For curved subjects, use actual curved silhouettes. For example, a leaf can be drawn with M 100 160 Q 100 90 180 70 Q 170 150 100 160 Z, with a separate curved vein. This example illustrates path construction only. Choose geometry appropriate to the user's subject and style. Avoid replacing people, animals or objects with rectangles. Do not repeat identical paths or create zero-area shapes.
For other categories omit layers and labels. Use three hex palette colors, a duration between 2 and 10 seconds, and a concise description. Return only JSON.`;

export async function interpretBrief(prompt: string) {
  const response = await fetch(ollamaHost + '/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: ollamaModel, stream: true, think: false, keep_alive: 0, format: animationSchema,
      options: { temperature: 0.2, num_ctx: 8192, num_predict: 4096 },
      messages: [{ role: 'system', content: instructions }, { role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(600000),
  });
  if (!response.ok) throw new Error(`Ollama returned HTTP ${response.status}. Check that ${ollamaModel} is installed.`);
  if (!response.body) throw new Error('Ollama returned an empty response.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '', content = '', done = false, truncated = false;
  function consume(line: string) {
    if (!line.trim()) return;
    const part = JSON.parse(line) as { message?: { content?: string }; done?: boolean; done_reason?: string; error?: string };
    if (part.error) throw new Error(part.error);
    content += part.message?.content || '';
    done ||= part.done === true;
    truncated ||= part.done_reason === 'length';
    if (content.length > 150000) throw new Error('The model response exceeded the scene size limit.');
  }
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      pending += decoder.decode(chunk.value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() || '';
      for (const line of lines) consume(line);
      if (pending.length > 150000) throw new Error('The model response exceeded the scene size limit.');
    }
    consume(pending + decoder.decode());
  } finally { await reader.cancel().catch(() => {}); }
  if (!done) throw new Error('Ollama stopped before completing the scene.');
  if (truncated) throw new Error('The scene exceeded the model output limit. Try a simpler brief.');
  let spec: unknown;
  try { spec = JSON.parse(content); }
  catch { throw new Error('The model returned invalid JSON. Try interpreting the brief again.'); }
  spec = normalizeModelSpec(spec);
  if (!isAnimationSpec(spec)) throw new Error('The model returned an invalid specification (' + modelSpecProblem(spec) + '). Try again.');
  return spec;
}

export async function modelStatus() {
  const response = await fetch(ollamaHost + '/api/tags', { signal: AbortSignal.timeout(3000) });
  if (!response.ok) return { ready: false, model: ollamaModel };
  const data = await response.json() as { models?: { name: string }[] };
  return { ready: !!data.models?.some(m => m.name === ollamaModel), model: ollamaModel };
}
