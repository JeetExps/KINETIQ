# KINETIQ Studio

Phase 1A provides a local creative workspace with four animated preset studies, a brief editor, sample prompts and locally saved drafts.

## Run on Windows

Install Node.js 20 or newer, then open PowerShell in this folder.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Use the category cards to switch studies, pause or scrub the preview, and save a brief. Open Projects to restore a saved draft.

## Verify

```powershell
npm test
npm run build
```

## Scope

The preview uses deterministic SVG studies in `src/artwork.tsx`. The studio and local draft management live in `src/main.tsx`, with responsive styling in `src/style.css`. Prompt interpretation and export are planned for later checkpoints. Saved drafts live in the browser's local storage.
