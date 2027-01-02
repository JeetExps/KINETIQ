import type { Plugin } from 'vite';
import { artworkConfigured, generateArtwork } from './artwork';

export function artworkApi(): Plugin {
  return {
    name: 'kinetiq-artwork',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0];
        if (path !== '/api/artwork-status' && path !== '/api/artwork') return next();
        const send = (status: number, body: unknown) => {
          if (res.destroyed) return;
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(body));
        };
        if (path === '/api/artwork-status' && req.method === 'GET')
          return send(200, { configured: artworkConfigured() });
        if (path !== '/api/artwork' || req.method !== 'POST') return send(405, { error: 'Method not allowed.' });
        const controller = new AbortController();
        res.once('close', () => controller.abort());
        try {
          let body = '';
          for await (const chunk of req) {
            body += String(chunk);
            if (body.length > 10000) return send(413, { error: 'Brief is too large.' });
          }
          const { prompt } = JSON.parse(body) as { prompt?: unknown };
          if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 2000)
            return send(400, { error: 'Enter a brief of up to 2000 characters.' });
          return send(200, { spec: await generateArtwork(prompt.trim(), controller.signal) });
        } catch (error) {
          return send(503, { error: error instanceof Error ? error.message : 'Artwork generation failed.' });
        }
      });
    },
  };
}
