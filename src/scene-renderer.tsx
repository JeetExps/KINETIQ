import { useId } from 'react';
import type { AnimationSpec } from './specifications';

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
export function SceneRenderer({ spec, progress }: { spec: AnimationSpec; progress: number }) {
  const id = useId().replace(/:/g, '');
  const [w, h] = sceneSize(spec.aspectRatio);
  const [background, accent, light] = spec.colors;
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
  const titleSize = Math.min(unit * .13, (w * .84) / Math.max(1, spec.title.length * .62));
  const titleY = spec.category === 'Typography' ? h * .53 : h * .81;
  const ref = (name: string) => `url(#${id}-${name})`;
  return <svg className="artwork" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={spec.title + ' generated animation'}>
    <defs>
      <radialGradient id={id+'-bg'}><stop stopColor={accent} stopOpacity=".65"/><stop offset="1" stopColor={background}/></radialGradient>
      <linearGradient id={id+'-metal'} x1="0" y1="0" x2="1" y2="1"><stop stopColor={accent}/><stop offset=".3" stopColor={light}/><stop offset=".52" stopColor={accent}/><stop offset=".78" stopColor={light}/><stop offset="1" stopColor={accent}/></linearGradient>
      <pattern id={id+'-grid'} width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke={light} strokeOpacity=".13"/></pattern>
      <clipPath id={id+'-reveal'}><rect width={spec.motion === 'reveal' ? w * enter : w} height={h}/></clipPath>
    </defs>
    <rect width={w} height={h} fill={background}/>
    <rect width={w} height={h} fill={ref('bg')}/>
    <rect width={w} height={h} fill={ref('grid')}/>
    <g clipPath={ref('reveal')} opacity={opacity}>
      <g transform={`translate(${w/2+x} ${h/2}) rotate(${rotation}) scale(${scale})`}>
        {spec.category === 'Typography' && <>
          <ellipse rx={unit*.38} ry={unit*.13} fill="none" stroke={accent} strokeWidth="2" transform="rotate(-18)"/>
          <path d={`M ${-unit*.34} ${unit*.19} Q 0 ${-unit*.3} ${unit*.34} ${-unit*.18}`} stroke={light} strokeOpacity=".5" fill="none" strokeWidth="2"/>
        </>}
        {spec.category === 'Logo reveals' && <g transform={`translate(0 ${-h*.07}) scale(${unit/450})`}>
          <path d="M0 -130 112 -65 112 65 0 130 -112 65 -112 -65Z" fill={ref('metal')}/>
          <path d="M0 -87 75 -43 0 2 -75 -43Z M0 2 75 -43 75 44 0 87Z" fill={background}/>
        </g>}
        {spec.category === 'HUD interfaces' && <g transform={`translate(0 ${-h*.07}) scale(${unit/450})`} stroke={light} fill="none">
          {[48, 72, 105, 135].map((r,i) => <circle key={r} r={r} strokeWidth={i===2 ? 4 : 1.5} strokeDasharray={i%2 ? '22 9 3 9' : '3 5'}/>)}
          {Array.from({length: 36}, (_,i) => <path key={i} d="M0 -112V-124" transform={`rotate(${i*10})`} strokeWidth={i%3 ? 1 : 3}/>)}
        </g>}
        {spec.category === 'Particles' && <g transform={`translate(0 ${-h*.07}) scale(${unit/450})`}>
          {Array.from({length: 240}, (_,i) => {
            const px = ((i*137+17)%340)-170;
            const py = Math.sin(px/55+i*.17+p*4)*(20+i%85);
            return <circle key={i} cx={px} cy={py} r={1+(i%4)*.55} fill={i%3 ? accent : light} opacity={.4+(i%6)/10}/>;
          })}
        </g>}
      </g>
      <text x={w/2+x} y={titleY} transform={`translate(${w/2+x} ${titleY}) rotate(${rotation}) scale(${scale}) translate(${-w/2-x} ${-titleY})`} fill={light} textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize={titleSize} letterSpacing="-1">{spec.title}</text>
    </g>
    <g fill={light} opacity=".65" fontFamily="monospace" fontSize="10" letterSpacing="2">
      <text x="20" y="27">KINETIQ / SCENE</text>
      <path d={`M20 ${h-22}h24 M${w-44} ${h-22}h24`} stroke={light}/>
    </g>
  </svg>;
}
