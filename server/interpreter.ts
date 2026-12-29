import { animationSchema, isAnimationSpec } from '../src/specifications';

export const ollamaHost = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
export const ollamaModel = process.env.OLLAMA_MODEL || 'qwen3:4b';
const instructions = `You are a motion graphics creative director. Convert the user's brief into one animation specification matching the supplied JSON schema. Preserve requested on-screen text in title. Choose a concise title if none is provided. Describe the visual composition in one short sentence. Use three hex colors, a duration in seconds between 2 and 10, and the closest supported motion and category. Default to 5 seconds, 16:9 and ease-in-out when unspecified. Return only the JSON object.`;

export async function interpretBrief(prompt: string) {
  const response = await fetch(ollamaHost + '/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: ollamaModel, stream: false, think: false, keep_alive: 0, format: animationSchema,
      options: { temperature: 0.2 },
      messages: [{ role: 'system', content: instructions }, { role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(180000),
  });
  if (!response.ok) throw new Error(`Ollama returned HTTP ${response.status}. Check that ${ollamaModel} is installed.`);
  const data = await response.json() as { message?: { content?: string } };
  let spec: unknown;
  try { spec = JSON.parse(data.message?.content || ''); }
  catch { throw new Error('The model returned invalid JSON. Try interpreting the brief again.'); }
  if (!isAnimationSpec(spec)) throw new Error('The model returned an invalid specification. Try again.');
  return spec;
}

export async function modelStatus() {
  const response = await fetch(ollamaHost + '/api/tags', { signal: AbortSignal.timeout(3000) });
  if (!response.ok) return { ready: false, model: ollamaModel };
  const data = await response.json() as { models?: { name: string }[] };
  return { ready: !!data.models?.some(m => m.name === ollamaModel), model: ollamaModel };
}
