import { useEffect, useState } from 'react';
import type { AnimationSpec } from './specifications';
import { exportFormats, type ExportFormat } from './export-formats';

type ExportStatus = { state: 'rendering' | 'ready' | 'failed'; completed: number; total: number; error?: string };

export function VideoExport({spec}: {spec: AnimationSpec}) {
  const [id, setId] = useState<string | null>(null);
  const [status, setStatus] = useState<ExportStatus | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [exportedSpec, setExportedSpec] = useState('');
  const [format, setFormat] = useState<ExportFormat>('mp4');
  useEffect(() => {
    if (!id) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch(`/api/exports/${id}`);
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Export status unavailable.');
        if (!active) return;
        setStatus(result);
        if (result.state === 'rendering') timer = setTimeout(poll, 1000);
        if (result.state === 'failed') setError(result.error || 'Export failed.');
      } catch (e) {
        if (active) { setError(e instanceof Error ? e.message : 'Export status unavailable.'); setStatus(null); }
      }
    }
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [id]);
  async function start(nextFormat: ExportFormat) {
    setStarting(true); setError(''); setStatus(null); setId(null);
    setFormat(nextFormat);
    const snapshot = JSON.stringify(spec);
    try {
      const response = await fetch('/api/exports', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({spec, format: nextFormat}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not start export.');
      setExportedSpec(snapshot);
      setId(result.id); setStatus({state: 'rendering', completed: 0, total: Math.ceil(spec.duration*exportFormats[nextFormat].fps)});
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not start export.'); }
    finally { setStarting(false); }
  }
  async function cancel() {
    if (!id) return;
    try {
      const response = await fetch(`/api/exports/${id}`, {method: 'DELETE'});
      if (!response.ok) throw new Error('Could not cancel export.');
      setId(null); setStatus(null); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not cancel export.'); }
  }
  const percent = status ? Math.round(status.completed / Math.max(1, status.total) * 100) : 0;
  return <section className="video-export">
    <h3>Export scene</h3>
    <p>MP4 at 1080p, looping GIF at 720p, or transparent ProRes 4444 MOV at 1080p.</p>
    {status?.state === 'rendering' ? <div className="export-progress">
      <progress value={status.completed} max={status.total}/><span>{percent}%</span>
      <button className="secondary" onClick={cancel}>Cancel</button>
    </div> : <div className="export-actions">
      <button className="primary" onClick={() => void start('mp4')} disabled={starting}>{starting ? 'Starting…' : 'Export MP4'}</button>
      <button className="secondary" onClick={() => void start('gif')} disabled={starting}>Export GIF</button>
      <button className="secondary" onClick={() => void start('mov')} disabled={starting || spec.category === 'Artwork'}>Export transparent MOV</button>
      {status?.state === 'ready' && id && <a className="secondary" href={`/api/exports/${id}/file`} download={`kinetiq-scene.${format}`}>
        {exportedSpec === JSON.stringify(spec) ? `Download ${format.toUpperCase()}` : `Download previous ${format.toUpperCase()}`}
      </a>}
    </div>}
    {spec.category === 'Artwork' && <p>Artwork fills the frame, so transparent MOV is unavailable.</p>}
    {error && <p className="interpret-error" role="alert">{error}</p>}
  </section>;
}
