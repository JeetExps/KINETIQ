# KINETIQ Studio

KINETIQ provides a local creative workspace with four animated preset studies, a brief editor, sample prompts and locally saved drafts. Phase 2A adds real prompt interpretation through Ollama and a deterministic SVG scene preview.

## Run on Windows

Install Node.js 20 or newer, then open PowerShell in this folder.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Use the category cards to switch studies, pause or scrub the preview, and save a brief. Open Projects to restore a saved draft.

Interpret a brief to preview its generated scene. The timeline uses the specification's duration, easing and motion, and the preview adapts to its aspect ratio. Selecting a category shows its preset. Use **Show generated preview** to return to the generated scene. Saved drafts include the validated specification when available.

The scene editor lets you change the title, category, palette, duration, aspect ratio, motion and easing without calling Ollama again. Preview speed changes playback rate only. Duration changes the scene specification. Saved drafts retain both the specification and preview speed.

Select **Export MP4** in the scene editor to render a silent 1080p, 24 fps video using the bundled FFmpeg. Rendering runs locally and can take time. Download the finished file before leaving the studio or the temporary export expires.

Select **Export GIF** for a looping 720p, 15 fps animation. GIFs use a limited color palette and may show gradients differently from the preview.

Select **Export transparent MOV** for a 1080p, 24 fps ProRes 4444 file with alpha. The scene backdrop and studio labels are omitted. MOV files can be substantially larger than MP4 files.

For interpretation, run Ollama locally with `qwen3:4b` installed. Enter a brief and select **Interpret brief** to inspect the validated animation specification. The default endpoint is `http://127.0.0.1:11434`. Set `OLLAMA_HOST` and `OLLAMA_MODEL` before starting Vite to use another local endpoint or installed model.

KINETIQ requests immediate model unloading after each interpretation to free memory. The next interpretation may take longer while the model reloads.

## Verify

```powershell
npm test
npm run build
```

## Scope

Preset studies live in `src/artwork.tsx` and generated scenes in `src/scene-renderer.tsx`. The studio and local draft management live in `src/main.tsx`, with responsive styling in `src/style.css`. Interpretation and MP4 export are served by Vite middleware in development. Saved drafts live in the browser's local storage.

See [TODO.md](TODO.md) for future capabilities, including illustrated characters and classroom scenes.

Drafts are saved only when you select **Save draft**. The browser stores the prompt, category, and any generated specification and preview speed in local storage. KINETIQ does not currently save rendered video files or upload drafts to GitHub.
