import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowLeft, Box, CircleDot, Clapperboard, FolderOpen, Grid2X2, Layers3, Pause, Play, Plus, RotateCcw, Sparkles, Type, ScanLine, Shapes, Save, PanelLeft } from 'lucide-react';
import { Artwork, categories, type Category } from './artwork';
import { isAnimationSpec, type AnimationSpec } from './specifications';
import { SceneRenderer } from './scene-renderer';
import { SceneEditor, previewSpeeds, type PreviewSpeed } from './scene-editor';
import { VideoExport } from './video-export';
import './style.css';

type Page = 'Studio' | 'Presets' | 'Projects';
type Draft = { id: string; prompt: string; category: Category; updated: string; spec?: AnimationSpec; speed?: PreviewSpeed };
const storageKey = 'motionai-drafts-v1';
const icons = { Typography: Type, 'Logo reveals': Shapes, 'HUD interfaces': ScanLine, Particles: CircleDot };
function readDrafts(): Draft[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(data) ? data.filter((d): d is Draft => d && typeof d.id === 'string' && typeof d.prompt === 'string' && typeof d.updated === 'string' && categories.some(c => c.name === d.category)) : [];
  } catch { return []; }
}
function App() {
  const [page, setPage] = useState<Page>('Studio');
  const [category, setCategory] = useState<Category>('Typography');
  const [prompt, setPrompt] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>(readDrafts);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(0);
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState(false);
  const [spec, setSpec] = useState<AnimationSpec | null>(null);
  const [generated, setGenerated] = useState(false);
  const [speed, setSpeed] = useState<PreviewSpeed>(1);
  const activeSpec = generated ? spec : null;
  const duration = activeSpec?.duration ?? 5;
  const [interpreting, setInterpreting] = useState(false);
  const [interpretError, setInterpretError] = useState('');
  const [model, setModel] = useState<{ ready: boolean; model: string } | null>(null);
  const [artworkEnabled, setArtworkEnabled] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    fetch('/api/model-status').then(r => r.json()).then(setModel).catch(() => setModel({ ready: false, model: 'Ollama' }));
    fetch('/api/artwork-status').then(r => r.json()).then(s => setArtworkEnabled(s.configured === true)).catch(() => {});
  }, []);
  useEffect(() => () => request.current?.abort(), []);
  function updatePrompt(value: string) {
    request.current?.abort(); request.current = null; setInterpreting(false);
    setSpec(null); setGenerated(false); setInterpretError(''); setTime(0); setPrompt(value);
  }
  async function interpret(mode: 'brief' | 'artwork' = 'brief') {
    if (!prompt.trim() || interpreting) return;
    const controller = new AbortController();
    request.current = controller;
    setInterpreting(true); setInterpretError(''); setSpec(null);
    try {
      const response = await fetch(mode === 'artwork' ? '/api/artwork' : '/api/interpret', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }), signal: controller.signal,
      });
      const result = await response.json() as { spec?: unknown; error?: string };
      if (!response.ok) throw new Error(result.error || 'Interpretation failed.');
      if (!isAnimationSpec(result.spec)) throw new Error('The returned specification is invalid.');
      if (!controller.signal.aborted) {
        setSpec(result.spec); setGenerated(true); setSpeed(1); setTime(0); setPlaying(true);
      }
    } catch (error) {
      if (!controller.signal.aborted) setInterpretError(error instanceof Error ? error.message : 'Could not interpret the brief.');
    } finally { if (request.current === controller) { request.current = null; setInterpreting(false); } }
  }
  useEffect(() => {
    if (!playing || page !== 'Studio') return;
    let frame = 0, last = 0;
    const tick = (now: number) => {
      if (!last) last = now;
      const delta = Math.min((now - last) / 1000, .1);
      last = now;
      setTime(t => (t + delta * speed) % duration);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, page, duration, speed]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  function navigate(next: Page) { setPage(next); setMenu(false); }
  function selectCategory(next: Category) { setCategory(next); setGenerated(false); setTime(0); setPlaying(true); }
  function usePreset(next: Category) {
    selectCategory(next);
    updatePrompt(categories.find(c => c.name === next)!.prompt);
    navigate('Studio');
  }
  function newDraft() { updatePrompt(''); setDraftId(null); setSpeed(1); selectCategory('Typography'); navigate('Studio'); }
  function editSpec(next: AnimationSpec) {
    if (!isAnimationSpec(next)) return;
    if (next.duration !== spec?.duration) setTime(0);
    setSpec(next); setGenerated(true);
  }
  function saveDraft() {
    if (!prompt.trim()) { setNotice('Enter a prompt before saving a draft.'); return; }
    const id = draftId || crypto.randomUUID();
    const draft: Draft = { id, prompt: prompt.trim(), category, updated: new Date().toISOString(), ...(spec ? {spec, speed} : {}) };
    const next = [draft, ...drafts.filter(d => d.id !== id)];
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { setNotice('Could not save to local storage.'); return; }
    setDrafts(next); setDraftId(id); setNotice('Draft saved locally.');
  }
  function openDraft(draft: Draft) {
    setDraftId(draft.id); updatePrompt(draft.prompt); selectCategory(draft.category);
    setSpeed(draft.speed && previewSpeeds.includes(draft.speed) ? draft.speed : 1);
    if (isAnimationSpec(draft.spec)) { setSpec(draft.spec); setGenerated(true); }
    navigate('Studio');
  }
  const nav = [{ name: 'Studio' as const, icon: Clapperboard }, { name: 'Presets' as const, icon: Grid2X2 }, { name: 'Projects' as const, icon: FolderOpen }];
  return <div className="app">
    <aside className={'sidebar ' + (menu ? 'open' : '')}>
      <div className="brand"><div className="brandmark"><Layers3 size={23} strokeWidth={2.2}/></div><span>Kine<span className="brand-ai">tiq</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(({name, icon: Icon}) => <button key={name} className={'nav-item ' + (page === name ? 'active' : '')} onClick={() => navigate(name)}><Icon size={19}/><span>{name}</span>{page === name && <span className="active-dot"/>}</button>)}</nav>
      <div className="side-bottom"><div className="local-card"><div className="local-icon"><Box size={18}/></div><div><strong>Local workspace</strong><small><i/> Stored on this device</small></div></div><div className="version">KINETIQ STUDIO <span>v0.1</span></div></div>
    </aside>
    <main>
      <header className="topbar"><button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenu(!menu)}><PanelLeft size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div><div className="status"><i/> Local mode</div></header>
      <div className="content">
      {page === 'Studio' ? <>
        <div className="page-heading"><div><div className="eyebrow"><span className="eyeline"/> CREATIVE WORKSPACE</div><h1>Motion Studio</h1><p>Explore motion studies and shape your next graphic.</p></div><button className="secondary new-button" onClick={newDraft}><Plus size={17}/> New draft</button></div>
        <div className="studio-grid">
          <section className="panel prompt-panel">
            <div className="section-title"><div className="section-icon"><Sparkles size={18}/></div><div><h2>Creative brief</h2><p>Describe your motion concept</p></div></div>
            <label htmlFor="prompt">Prompt</label>
            <textarea id="prompt" value={prompt} maxLength={2000} disabled={interpreting} onChange={e => updatePrompt(e.target.value)} placeholder="Describe the style, colors, movement and mood you have in mind…"/>
            <div className="prompt-meta"><span>Natural language</span><span>{prompt.length}/2000</span></div>
            <div className="suggestion-label">Try a sample brief</div>
            <div className="chips">{categories.slice(0,3).map(c => <button key={c.name} disabled={interpreting} onClick={() => {updatePrompt(c.prompt); selectCategory(c.name);}}><Sparkles size={13}/>{c.name}</button>)}</div>
            <div className="brief-actions"><button className="primary" disabled={!prompt.trim() || interpreting} onClick={() => void interpret(artworkEnabled ? 'artwork' : 'brief')}><Sparkles size={17}/> {interpreting ? 'Generating…' : artworkEnabled ? 'Generate scene' : 'Interpret brief'}</button>
              {artworkEnabled && <button className="secondary" disabled={!prompt.trim() || interpreting} onClick={() => void interpret('brief')}>Vector brief</button>}
              <button className="secondary" onClick={saveDraft} disabled={interpreting}><Save size={16}/> Save draft</button></div>
            {artworkEnabled && <div className="helper">ComfyUI artwork adds camera motion to a generated still image.</div>}
            <div className="helper">{model ? (model.ready ? `Local model · ${model.model}` : `Ollama or ${model.model} unavailable · check local service`) : 'Checking local model…'}</div>
            {interpretError && <p className="interpret-error" role="alert">{interpretError}</p>}
          </section>
          <section className="panel preview-panel">
            <div className="preview-header"><div className="section-title"><div className="section-icon muted"><Clapperboard size={18}/></div><div><h2>Motion preview</h2><p>{activeSpec ? 'Generated scene' : 'Animated preset study'}</p></div></div><span className="ratio">{activeSpec?.aspectRatio ?? '16:9'}</span></div>
            <div className={'preview-art ' + (activeSpec ? 'generated ratio-' + activeSpec.aspectRatio.replace(':','-') : '')}>
              {activeSpec ? <SceneRenderer spec={activeSpec} progress={time / duration}/> : <Artwork category={category} progress={time/5}/>}
              <div className="art-tag"><span/> {activeSpec ? 'GENERATED' : 'PRESET'}</div>
            </div>
            <div className="player"><button className="play-button" aria-label={playing ? 'Pause preview' : 'Play preview'} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={16} fill="currentColor"/> : <Play size={16} fill="currentColor"/>}</button><input aria-label="Preview timeline" type="range" min="0" max={duration} step=".01" value={time} onChange={e => setTime(Math.min(Number(e.target.value), duration))} style={{'--progress': (time/duration*100)+'%'} as React.CSSProperties}/><span className="timestamp">0:{String(Math.floor(time)).padStart(2,'0')} / {duration}s</span><button className="icon-button" aria-label="Restart preview" onClick={() => setTime(0)}><RotateCcw size={16}/></button></div>
          </section>
        </div>
        {spec && <section className="panel spec-panel">
          <div className="section-title"><div className="section-icon"><Sparkles size={18}/></div><div><h2>Scene editor</h2><p>Changes appear in the preview immediately</p></div></div>
          <SceneEditor spec={spec} onChange={editSpec} speed={speed} onSpeedChange={setSpeed}/>
          <p className="spec-description">{spec.description}</p>
          <details><summary>View JSON</summary><pre>{JSON.stringify(spec, null, 2)}</pre></details>
          {!activeSpec && <button className="secondary show-generated" onClick={() => {setGenerated(true); setTime(0); setPlaying(true);}}>Show generated preview</button>}
          <VideoExport spec={spec}/>
        </section>}
        <div className="library-heading"><div><div className="eyebrow"><span className="eyeline"/> EXPLORE</div><h2>Motion categories</h2><p>Choose a study to preview its motion.</p></div><button className="text-button" onClick={() => navigate('Presets')}>View presets <ArrowDownRight size={16}/></button></div>
        <div className="category-grid">{categories.map(c => <CategoryCard key={c.name} name={c.name} selected={category === c.name} onClick={() => selectCategory(c.name)}/>)}</div>
      </> : page === 'Presets' ? <>
        <div className="page-heading"><div><div className="eyebrow"><span className="eyeline"/> LIBRARY</div><h1>Motion presets</h1><p>Choose a study to open its sample brief in the studio.</p></div></div>
        <div className="category-grid library-grid">{categories.map(c => <CategoryCard key={c.name} name={c.name} onClick={() => usePreset(c.name)}/>)}</div>
      </> : <>
        <div className="page-heading"><div><div className="eyebrow"><span className="eyeline"/> LOCAL LIBRARY</div><h1>Projects</h1><p>Your saved creative briefs on this device.</p></div><button className="secondary" onClick={newDraft}><Plus size={17}/> New draft</button></div>
        {drafts.length ? <div className="draft-list">{drafts.map(d => <button className="draft-row" key={d.id} onClick={() => openDraft(d)}><div className="draft-thumb"><Artwork category={d.category} thumbnail/></div><div><strong>{d.category} draft</strong><p>{d.prompt}</p><small>{new Date(d.updated).toLocaleString()}</small></div><ArrowLeft className="open-arrow" size={18}/></button>)}</div> : <div className="empty panel"><FolderOpen size={30}/><h2>No saved drafts yet</h2><p>Save a creative brief in the studio to see it here.</p><button className="primary" onClick={() => navigate('Studio')}>Open studio</button></div>}
      </>}
      </div>
    </main>
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>;
}
function CategoryCard({name, selected = false, onClick}: {name: Category; selected?: boolean; onClick: () => void}) {
  const item = categories.find(c => c.name === name)!;
  const Icon = icons[name];
  return <button className={'category-card ' + (selected ? 'selected' : '')} onClick={onClick} aria-pressed={selected}>
    <div className="card-art"><Artwork category={name} thumbnail/>{selected && <span className="selected-badge">Selected</span>}</div>
    <div className="card-info"><div className="card-icon"><Icon size={17}/></div><div><strong>{name}</strong><small>{item.description}</small></div></div>
  </button>;
}
createRoot(document.getElementById('root')!).render(<App/>);
