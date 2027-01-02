import { randomInt } from 'node:crypto';
import type { AnimationSpec } from '../src/specifications';

type Node = { class_type: string; inputs: Record<string, unknown> };
type Workflow = Record<string, Node>;

export function artworkConfigured() {
  return !!process.env.COMFYUI_URL && !!process.env.COMFYUI_CHECKPOINT;
}

// Standard ComfyUI nodes. The checkpoint must already be installed on the server.
export function artworkWorkflow(prompt: string, checkpoint: string, width: number, height: number, seed: number): Workflow {
  return {
    '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: checkpoint } },
    '2': { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['1', 1] } },
    '3': { class_type: 'CLIPTextEncode', inputs: { text: '', clip: ['1', 1] } },
    '4': { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } },
    '5': { class_type: 'KSampler', inputs: { seed, steps: 25, cfg: 7, sampler_name: 'euler',
      scheduler: 'normal', denoise: 1, model: ['1', 0], positive: ['2', 0], negative: ['3', 0], latent_image: ['4', 0] } },
    '6': { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } },
    '7': { class_type: 'SaveImage', inputs: { images: ['6', 0], filename_prefix: 'KINETIQ' } },
  };
}

export async function generateArtwork(prompt: string, signal?: AbortSignal): Promise<AnimationSpec> {
  const base = process.env.COMFYUI_URL?.replace(/\/$/, '');
  const checkpoint = process.env.COMFYUI_CHECKPOINT;
  if (!base || !checkpoint) throw new Error('Configure ComfyUI and its installed checkpoint first.');
  const aspectRatio = /\b9\s*:\s*16\b/.test(prompt) ? '9:16' : /\b1\s*:\s*1\b/.test(prompt) ? '1:1' : '16:9';
  const [width, height] = aspectRatio === '9:16' ? [576, 1024] : aspectRatio === '1:1' ? [768, 768] : [1024, 576];
  const timeout = AbortSignal.timeout(600000);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const request = (path: string, init?: RequestInit) => fetch(base + path, { ...init, signal: combined });
  const queued = await request('/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: artworkWorkflow(prompt, checkpoint, width, height, randomInt(0, 2147483647)) }) });
  if (!queued.ok) throw new Error('ComfyUI rejected the workflow. Check the checkpoint name and server logs.');
  const { prompt_id: id } = await queued.json() as { prompt_id?: string };
  if (!id || !/^[\w-]+$/.test(id)) throw new Error('ComfyUI did not return a valid job ID.');
  while (true) {
    combined.throwIfAborted();
    const historyResponse = await request('/history/' + id);
    if (!historyResponse.ok) throw new Error('Could not read ComfyUI job history.');
    const history = await historyResponse.json() as Record<string, {
      status?: { status_str?: string }; outputs?: Record<string, { images?: { filename: string; subfolder: string; type: string }[] }>;
    }>;
    const job = history[id];
    if (job?.status?.status_str === 'error') throw new Error('ComfyUI failed to generate the artwork. Check its logs.');
    const image = job?.outputs?.['7']?.images?.[0];
    if (image) {
      const query = new URLSearchParams({ filename: image.filename, subfolder: image.subfolder, type: image.type });
      const response = await request('/view?' + query);
      if (!response.ok) throw new Error('Could not retrieve the generated image.');
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 8500000 || !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
        throw new Error('ComfyUI must return a PNG smaller than 8.5 MB.');
      const duration = prompt.match(/\b(\d+(?:\.\d+)?)\s*(?:seconds?|secs?)\b/i);
      return { version: 1, category: 'Artwork', title: prompt.slice(0, 80).trim(),
        description: prompt.slice(0, 400), colors: ['#101020', '#9977FF', '#FFFFFF'],
        duration: duration ? Math.max(2, Math.min(10, Number(duration[1]))) : 5,
        aspectRatio, motion: 'drift', easing: 'ease-in-out', artwork: 'data:image/png;base64,' + bytes.toString('base64') };
    }
    await new Promise<void>((resolve, reject) => {
      const abort = () => { clearTimeout(timer); reject(combined.reason); };
      const timer = setTimeout(() => { combined.removeEventListener('abort', abort); resolve(); }, 1000);
      combined.addEventListener('abort', abort, { once: true });
    });
  }
}
