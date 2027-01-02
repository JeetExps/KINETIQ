import { useEffect, useState } from 'react';
import { aspectRatios, easings, layerMotions, motionStyles, sceneCategories, type AnimationSpec } from './specifications';

export const previewSpeeds = [0.5, 1, 1.5, 2] as const;
export type PreviewSpeed = typeof previewSpeeds[number];

export function updateColor(spec: AnimationSpec, index: 0 | 1 | 2, value: string): AnimationSpec {
  if (!/^#[0-9a-f]{6}$/i.test(value)) return spec;
  const colors: AnimationSpec['colors'] = [...spec.colors];
  colors[index] = value;
  return {...spec, colors};
}

export function SceneEditor({spec, onChange, speed, onSpeedChange}: {
  spec: AnimationSpec; onChange: (spec: AnimationSpec) => void;
  speed: PreviewSpeed; onSpeedChange: (speed: PreviewSpeed) => void;
}) {
  const [title, setTitle] = useState(spec.title);
  useEffect(() => setTitle(spec.title), [spec.title]);
  return <div className="scene-editor">
    <div className="editor-fields">
      <label className="editor-wide">Title
        <input value={title} maxLength={80} onChange={e => {
          const value = e.target.value;
          setTitle(value);
          if (value.trim()) onChange({...spec, title: value});
        }} onBlur={() => { if (!title.trim()) setTitle(spec.title); }}/>
      </label>
      <label>Category
        <select value={spec.category} disabled={spec.category === 'Artwork'} onChange={e => {
          const {layers: _layers, labels: _labels, ...base} = spec;
          onChange({...base, category: e.target.value as AnimationSpec['category']});
        }}>
          {sceneCategories.map(v => <option key={v} disabled={(v === 'Illustration' || v === 'Artwork') && spec.category !== v}>{v}</option>)}
        </select>
      </label>
      <label>Aspect ratio
        <select value={spec.aspectRatio} onChange={e => onChange({...spec, aspectRatio: e.target.value as AnimationSpec['aspectRatio']})}>
          {aspectRatios.map(v => <option key={v}>{v}</option>)}
        </select>
      </label>
      <label>Motion
        <select value={spec.motion} onChange={e => onChange({...spec, motion: e.target.value as AnimationSpec['motion']})}>
          {(spec.category === 'Artwork' ? ['drift', 'pulse'] : motionStyles).map(v => <option key={v}>{v}</option>)}
        </select>
      </label>
      <label>Easing
        <select value={spec.easing} onChange={e => onChange({...spec, easing: e.target.value as AnimationSpec['easing']})}>
          {easings.map(v => <option key={v}>{v}</option>)}
        </select>
      </label>
      <label>Duration · {spec.duration}s
        <input type="range" min="2" max="10" step=".1" value={spec.duration}
          onChange={e => onChange({...spec, duration: Number(e.target.value)})}/>
      </label>
      <label>Preview speed
        <select value={speed} onChange={e => onSpeedChange(Number(e.target.value) as PreviewSpeed)}>
          {previewSpeeds.map(v => <option key={v} value={v}>{v}×</option>)}
        </select>
      </label>
    </div>
    {spec.category !== 'Artwork' && <fieldset className="color-fields"><legend>Scene palette</legend>
      {(['Background', 'Accent', 'Light'] as const).map((label, i) => <label key={label}>
        <input type="color" value={spec.colors[i]} onChange={e => onChange(updateColor(spec, i as 0 | 1 | 2, e.target.value))}/>
        <span>{label}<small>{spec.colors[i].toUpperCase()}</small></span>
      </label>)}
    </fieldset>}
    {spec.category === 'Illustration' && spec.layers && <details className="layer-editor">
      <summary>Illustration layers · {spec.layers.length}</summary>
      {spec.layers.map((layer, i) => <div className="layer-control" key={i}><label>
        <span>{layer.name}</span>
        <select value={layer.motion} onChange={e => {
          const layers = spec.layers!.map((item, index) => index === i
            ? {...item, motion: e.target.value as typeof layer.motion,
              ...(e.target.value === 'swing' ? {pivot: item.pivot ?? {x: 400, y: 225}} : {})} : item);
          onChange({...spec, layers});
        }}>
          {layerMotions.map(v => <option key={v}>{v}</option>)}
        </select>
      </label>
      {layer.motion === 'swing' && (['x', 'y'] as const).map(axis => <label key={axis}>
        Pivot {axis}
        <input type="number" min={0} max={axis === 'x' ? 800 : 450} value={layer.pivot?.[axis] ?? 0}
          onChange={e => {
            const value = Math.max(0, Math.min(axis === 'x' ? 800 : 450, Number(e.target.value)));
            onChange({...spec, layers: spec.layers!.map((item, index) => index === i
              ? {...item, pivot: {...(item.pivot ?? {x: 400, y: 225}), [axis]: value}} : item)});
          }}/>
      </label>)}
      </div>)}
    </details>}
  </div>;
}
