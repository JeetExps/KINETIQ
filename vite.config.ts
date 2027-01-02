import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { interpretBrief, modelStatus } from './server/interpreter';
import { exportApi } from './server/export-api';
import { artworkApi } from './server/artwork-api';

function interpretationApi(): Plugin {
  return {
    name: 'kinetiq-interpretation',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0];
        if (path !== '/api/model-status' && path !== '/api/interpret') return next();
        res.setHeader('Content-Type', 'application/json');
        const send = (status: number, body: unknown) => { res.statusCode = status; res.end(JSON.stringify(body)); };
        if (path === '/api/model-status' && req.method === 'GET') {
          try { return send(200, await modelStatus()); }
          catch { return send(200, { ready: false, model: process.env.OLLAMA_MODEL || 'qwen3:4b' }); }
        }
        if (path !== '/api/interpret' || req.method !== 'POST') return send(405, { error: 'Method not allowed.' });
        let body = '';
        try {
          for await (const chunk of req) {
            body += String(chunk);
            if (body.length > 10000) return send(413, { error: 'Brief is too large.' });
          }
          const parsed = JSON.parse(body) as { prompt?: unknown };
          if (typeof parsed.prompt !== 'string' || !parsed.prompt.trim() || parsed.prompt.length > 2000)
            return send(400, { error: 'Enter a brief of up to 2000 characters.' });
          return send(200, { spec: await interpretBrief(parsed.prompt.trim()) });
        } catch (error) {
          const message = error instanceof Error && !/fetch failed|ECONNREFUSED/i.test(error.message)
            ? error.message : 'Cannot reach Ollama. Start the local Ollama service and try again.';
          return send(503, { error: message });
        }
      });
    },
  };
}
export default defineConfig({ plugins: [react(), interpretationApi(), artworkApi(), exportApi()] });
