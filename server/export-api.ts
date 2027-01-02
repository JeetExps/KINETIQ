import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { isAnimationSpec } from '../src/specifications';
import { renderVideo } from './video-export';
import { exportFormats, isExportFormat, type ExportFormat } from '../src/export-formats';

type Job = {
  state: 'rendering' | 'ready' | 'failed';
  completed: number; total: number; directory: string; file: string;
  controller: AbortController; format: ExportFormat; error?: string;
};

export function exportApi(): Plugin {
  const jobs = new Map<string, Job>();
  async function clean(id: string) {
    const job = jobs.get(id);
    if (!job) return;
    jobs.delete(id);
    job.controller.abort();
    if (job.state !== 'rendering') await rm(job.directory, { recursive: true, force: true });
  }
  return {
    name: 'kinetiq-video-export',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0] || '';
        if (path !== '/api/exports' && !path.startsWith('/api/exports/')) return next();
        const send = (status: number, body: unknown) => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(body));
        };
        if (path === '/api/exports' && req.method === 'POST') {
          if ([...jobs.values()].some(job => job.state === 'rendering'))
            return send(409, { error: 'An export is already running.' });
          let body = '';
          try {
            for await (const chunk of req) {
              body += String(chunk);
              if (body.length > 12010000) return send(413, { error: 'Scene is too large.' });
            }
            const payload = JSON.parse(body) as { spec?: unknown; format?: unknown };
            if (!isExportFormat(payload.format)) return send(400, { error: 'Unsupported export format.' });
            const format = payload.format;
            const spec = payload.spec;
            if (!isAnimationSpec(spec)) return send(400, { error: 'Invalid scene specification.' });
            if (spec.category === 'Artwork' && format === 'mov') return send(400, { error: 'Artwork does not have a transparent background.' });
            const directory = await mkdtemp(join(tmpdir(), 'kinetiq-export-'));
            const id = randomUUID();
            const job: Job = { state: 'rendering', completed: 0, total: Math.ceil(spec.duration * exportFormats[format].fps),
              directory, file: join(directory, 'scene.' + format), format, controller: new AbortController() };
            jobs.set(id, job);
            void renderVideo(spec, job.file, {
              format,
              signal: job.controller.signal,
              onProgress: (completed, total) => { job.completed = completed; job.total = total; },
            }).then(() => { job.state = 'ready'; }).catch(error => {
              job.state = 'failed'; job.error = error instanceof Error ? error.message : 'Export failed.';
            }).finally(() => {
              if (!jobs.has(id)) void rm(directory, { recursive: true, force: true });
            });
            const expiry = setTimeout(() => { void clean(id); }, 15 * 60 * 1000);
            expiry.unref();
            return send(202, { id });
          } catch { return send(400, { error: 'Could not start the export.' }); }
        }
        const match = /^\/api\/exports\/([\w-]+)(\/file)?$/.exec(path);
        const job = match && jobs.get(match[1]);
        if (!match || !job) return send(404, { error: 'Export not found.' });
        if (req.method === 'DELETE') { await clean(match[1]); return send(200, { cancelled: true }); }
        if (req.method !== 'GET') return send(405, { error: 'Method not allowed.' });
        if (match[2]) {
          if (job.state !== 'ready') return send(409, { error: 'Export is not ready.' });
          res.writeHead(200, {
            'Content-Type': exportFormats[job.format].mime,
            'Content-Disposition': `attachment; filename="kinetiq-scene.${job.format}"`,
          });
          const stream = createReadStream(job.file);
          stream.on('error', () => res.destroy());
          stream.pipe(res);
          return;
        }
        return send(200, { state: job.state, completed: job.completed, total: job.total, error: job.error });
      });
      server.httpServer?.once('close', () => { for (const id of jobs.keys()) void clean(id); });
    },
  };
}
