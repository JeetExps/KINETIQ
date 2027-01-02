import { useId } from 'react';
import type { AnimationSpec } from './specifications';
import { scenePalette, SceneDefinitions, SceneBackdrop, SceneMotif, SceneTitle } from './scene-art';
import { VectorScene } from './vector-scene';

export function ease(t: number, easing: AnimationSpec['easing']) {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'ease-in': return x ** 3;
    case 'ease-out': return 1 - (1 - x) ** 3;
    case 'ease-in-out': return x * x * (3 - 2 * x);
    default: return x;
  }
}

export function sceneSize(ratio: AnimationSpec['aspectRatio']) {
  return ratio === '9:16' ? [450, 800] : ratio === '1:1' ? [600, 600] : [800, 450];
}

// The same specification and timestamp always produce the same SVG frame.
export function SceneRenderer({ spec, progress, transparent = false }: {
  spec: AnimationSpec; progress: number; transparent?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const [w, h] = sceneSize(spec.aspectRatio);
  const palette = scenePalette(spec.colors);
  const p = Math.max(0, Math.min(1, progress));
  const enter = ease(Math.min(1, p / .3), spec.easing);
  const exit = ease(Math.min(1, (1 - p) / .2), spec.easing);
  const cycle = Math.sin(p * Math.PI * 2);
  const opacity = Math.min(enter, exit);
  const x = spec.motion === 'slide' ? (enter - 1) * w * .35 :
    spec.motion === 'drift' ? cycle * w * .045 : 0;
  const rotation = spec.motion === 'rotate' ? ease(p, spec.easing) * 360 : 0;
  const scale = spec.motion === 'pulse' ? 1 + cycle * .09 : 1;
  const unit = Math.min(w, h);
  const typography = spec.category === 'Typography';
  const size = Math.min(unit * (typography ? .19 : .11), (w * .84) / Math.max(1, spec.title.length * .62));
  const titleY = typography ? h * .54 : h * .84;
  return <svg className="artwork" width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={spec.title + ' generated animation'}>
    <SceneDefinitions id={id} palette={palette}/>
    <defs><clipPath id={id+'-reveal'}><rect width={spec.motion === 'reveal' ? w * enter : w} height={h}/></clipPath></defs>
    {!transparent && (spec.category === 'Illustration' || spec.category === 'Artwork'
      ? <rect width={w} height={h} fill={palette.background}/>
      : <SceneBackdrop id={id} palette={palette} width={w} height={h}/>)}
    <g clipPath={`url(#${id}-reveal)`} opacity={opacity}>
      {spec.category === 'Artwork' ? <image href={spec.artwork} width={w} height={h}
        preserveAspectRatio="xMidYMid slice"
        transform={`translate(${w/2 + (spec.motion === 'drift' ? cycle * w * .025 : 0)} ${h/2}) scale(${1.06 + (spec.motion === 'pulse' ? (1 - Math.cos(p * Math.PI * 2)) * .025 : 0)}) translate(${-w/2} ${-h/2})`}/>
      : spec.category === 'Illustration' ? <g
        transform={`translate(${w/2+x} ${h/2}) rotate(${rotation}) scale(${scale}) translate(${-w/2} ${-h/2})`}>
        <VectorScene spec={spec} width={w} height={h} progress={p} transparent={transparent}/>
      </g> : <>
      <g transform={`translate(${w/2+x} ${h/2}) rotate(${rotation}) scale(${scale})`}>
        <SceneMotif id={id} palette={palette} category={spec.category} unit={unit} height={h} progress={p}/>
      </g>
      <SceneTitle palette={palette} title={spec.title} x={w/2+x} y={titleY} size={size}
        rotation={rotation} scale={scale}/>
      </>}
    </g>
    {!transparent && spec.category !== 'Illustration' && spec.category !== 'Artwork' && <g fill={palette.shine} opacity=".7" fontFamily="monospace" fontSize="10" letterSpacing="2">
      <text x="20" y="27">KINETIQ / SCENE</text>
      <path d={`M20 ${h-22}h24 M${w-44} ${h-22}h24`} stroke={palette.shine}/>
    </g>}
  </svg>;
}
