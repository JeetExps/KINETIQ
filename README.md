# KINETIQ Studio

KINETIQ provides a local creative workspace with four animated preset studies, a brief editor, sample prompts and locally saved drafts. Phase 2A adds real prompt interpretation through Ollama.

## Run on Windows

Install Node.js 20 or newer, then open PowerShell in this folder.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Use the category cards to switch studies, pause or scrub the preview, and save a brief. Open Projects to restore a saved draft.

For interpretation, run Ollama locally with `qwen3:4b` installed. Enter a brief and select **Interpret brief** to inspect the validated animation specification. The default endpoint is `http://127.0.0.1:11434`. Set `OLLAMA_HOST` and `OLLAMA_MODEL` before starting Vite to use another local endpoint or installed model.

KINETIQ requests immediate model unloading after each interpretation to free memory. The next interpretation may take longer while the model reloads.

## Verify

```powershell
npm test
npm run build
```

## Scope

The preview uses deterministic SVG studies in `src/artwork.tsx`. The studio and local draft management live in `src/main.tsx`, with responsive styling in `src/style.css`. Interpretation is served by Vite middleware in development. The generated specification is inspectable and will drive rendering in a later checkpoint. Export is planned for a later checkpoint. Saved drafts live in the browser's local storage.
