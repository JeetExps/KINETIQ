import type { AnimationSpec } from './specifications';

function mix(hex: string, target: number, amount: number) {
  const channels = [1, 3, 5].map(i => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target - value) * amount).toString(16).padStart(2, '0');
  });
  return '#' + channels.join('');
}

export function scenePalette(colors: AnimationSpec['colors']) {
  const [background, accent, light] = colors;
  return {
    background, accent, light,
    shadow: mix(background, 0, .72),
    deep: mix(accent, 0, .68),
    mid: mix(accent, 0, .3),
    shine: mix(light, 255, .68),
  };
}
type Palette = ReturnType<typeof scenePalette>;
type ArtProps = { id: string; palette: Palette };
const url = (id: string, name: string) => `url(#${id}-${name})`;

export function SceneDefinitions({id, palette: c}: ArtProps) {
  return <defs>
    <radialGradient id={id+'-atmosphere'} cx="50%" cy="38%" r="72%">
      <stop stopColor={c.accent} stopOpacity=".62"/><stop offset=".42" stopColor={c.mid} stopOpacity=".32"/><stop offset="1" stopColor={c.shadow} stopOpacity=".2"/>
    </radialGradient>
    <linearGradient id={id+'-chrome'} x1="0" y1="0" x2=".82" y2="1">
      <stop stopColor={c.deep}/><stop offset=".12" stopColor={c.accent}/>
      <stop offset=".21" stopColor={c.shine}/><stop offset=".28" stopColor={c.light}/>
      <stop offset=".36" stopColor={c.mid}/><stop offset=".48" stopColor={c.shadow}/>
      <stop offset=".55" stopColor={c.deep}/><stop offset=".66" stopColor={c.accent}/>
      <stop offset=".75" stopColor={c.shine}/><stop offset=".81" stopColor={c.light}/>
      <stop offset=".9" stopColor={c.mid}/><stop offset="1" stopColor={c.deep}/>
    </linearGradient>
    <linearGradient id={id+'-side'} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={c.accent}/><stop offset=".38" stopColor={c.deep}/><stop offset=".7" stopColor={c.shadow}/><stop offset="1" stopColor={c.mid}/>
    </linearGradient>
    <linearGradient id={id+'-floor'} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={c.accent} stopOpacity=".2"/><stop offset="1" stopColor={c.shadow} stopOpacity=".85"/>
    </linearGradient>
    <radialGradient id={id+'-halo'}>
      <stop stopColor={c.light} stopOpacity=".42"/><stop offset=".35" stopColor={c.accent} stopOpacity=".23"/><stop offset="1" stopColor={c.accent} stopOpacity="0"/>
    </radialGradient>
    <pattern id={id+'-grid'} width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M36 0H0V36" fill="none" stroke={c.light} strokeOpacity=".045"/>
    </pattern>
  </defs>;
}

export function SceneBackdrop({id, palette: c, width: w, height: h}: ArtProps & {width: number; height: number}) {
  const horizon = h * .68;
  return <g aria-hidden="true">
    <rect width={w} height={h} fill={c.background}/>
    <rect width={w} height={h} fill={url(id,'atmosphere')}/>
    <rect width={w} height={h} fill={url(id,'grid')}/>
    <ellipse cx={w*.5} cy={h*.43} rx={w*.48} ry={h*.29} fill={url(id,'halo')}/>
    <path d={`M0 ${horizon} H${w} V${h} H0Z`} fill={url(id,'floor')}/>
    <g stroke={c.light} strokeOpacity=".065" strokeWidth="1">
      {Array.from({length: 17}, (_,i) => <path key={i} d={`M${w*.5} ${horizon-12} L${w/2+(i-8)*w/6} ${h}`}/>)}
      {Array.from({length: 7}, (_,i) => {
        const y = horizon + ((i+1)/7)**2*(h-horizon);
        return <path key={i} d={`M0 ${y}H${w}`}/>;
      })}
    </g>
    <path d={`M0 ${horizon}H${w}`} stroke={c.light} strokeOpacity=".18"/>
    {Array.from({length: 54}, (_,i) => <circle key={i} cx={(i*137.51+19)%w} cy={(i*83.17+13)%(h*.65)} r={i%5===0 ? 1.5 : .75} fill={c.light} opacity={.13+(i%4)*.07}/>)}
  </g>;
}

export function SceneMotif({id, palette: c, category, unit, height, progress}: ArtProps & {
  category: AnimationSpec['category']; unit: number; height: number; progress: number;
}) {
  const s = unit / 450;
  if (category === 'Typography') return <g transform={`scale(${s}) translate(0 -22)`}>
    <ellipse cx="0" cy="105" rx="180" ry="18" fill={url(id,'halo')}/>
    <path d="M-182 44 C-112 83 -54 65 6 4 L94 -85 C130 -123 173 -110 187 -78 C201 -45 180 -13 146 8 L48 67 C9 91 -23 72 -37 44 L-57 6 C-77 -30 -108 -32 -140 -7 L-177 22 C-193 34 -195 39 -182 44Z" fill={url(id,'chrome')} stroke={c.light} strokeOpacity=".65" strokeWidth="1.5"/>
    <path d="M-182 40 C-116 72 -55 56 3 -4 L92 -94 C130 -130 169 -115 183 -82" fill="none" stroke={c.shine} strokeOpacity=".8" strokeWidth="2"/>
    <path d="M-38 43 C-10 66 14 64 47 45 L147 -15 C172 -30 185 -48 184 -69 C201 -39 180 -13 146 8 L48 67 C9 91 -23 72 -38 43Z" fill={url(id,'side')} stroke={c.accent} strokeWidth="1.4"/>
  </g>;
  if (category === 'Logo reveals') return <g transform={`translate(0 ${-height*.09}) scale(${s})`}>
    <ellipse cy="128" rx="120" ry="15" fill={url(id,'halo')}/>
    <path d="M0 -134 112 -70 122 72 10 137 -103 73 -113 -69Z" fill={url(id,'side')} stroke={c.mid} strokeWidth="2"/>
    <path d="M-10 -142 112 -72 112 68 -10 138 -132 68 -132 -72Z" fill={url(id,'chrome')} stroke={c.shine} strokeOpacity=".7" strokeWidth="2"/>
    <path d="M-10 -96 72 -49 -10 1 -92 -49Z" fill={url(id,'chrome')} stroke={c.light} strokeWidth="1"/>
    <path d="M-10 1 72 -49 72 45 -10 93Z" fill={url(id,'side')}/>
    <path d="M-10 1 -92 -49 -92 45 -10 93Z" fill={c.shadow}/>
  </g>;
  if (category === 'HUD interfaces') return <g transform={`translate(0 ${-height*.08}) scale(${s})`} fill="none" stroke={c.light}>
    <circle r="145" stroke={c.accent} strokeWidth="1" opacity=".6"/>
    {[46,70,102,130].map((r,i) => <circle key={r} r={r} strokeWidth={i===2 ? 3 : 1} strokeDasharray={i%2 ? '24 9 3 9' : '2 5'} transform={`rotate(${progress*120*(i%2 ? 1 : -1)})`}/>)}
    {Array.from({length: 60}, (_,i) => <path key={i} d={i%5 ? 'M0 -112V-117' : 'M0 -110V-122'} transform={`rotate(${i*6})`} strokeWidth={i%5 ? 1 : 2.5}/>)}
    <path d="M-23 0H23 M0 -23V23" strokeWidth="1.5"/>
  </g>;
  return <g transform={`translate(0 ${-height*.08}) scale(${s})`}>
    {Array.from({length: 320}, (_,i) => {
      const x = ((i*137+17)%370)-185;
      const depth = (i%11)/10;
      const y = Math.sin(x/58+i*.17+progress*4)*(24+depth*85);
      return <circle key={i} cx={x} cy={y} r={.7+depth*2.1} fill={i%4 ? c.accent : c.shine} opacity={.2+depth*.75}/>;
    })}
  </g>;
}

export function SceneTitle({palette: c, title, x, y, size, rotation, scale}: {palette: Palette;
  title: string; x: number; y: number; size: number; rotation: number; scale: number;
}) {
  const textProps = {x, y, textAnchor: 'middle' as const, fontFamily: 'Arial, sans-serif', fontWeight: 800, fontSize: size, letterSpacing: -size*.035};
  return <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale}) translate(${-x} ${-y})`}>
    {Array.from({length: 5}, (_,i) => <text key={i} {...textProps} y={y+(5-i)*size*.022} fill={i<2 ? c.shadow : c.deep} aria-hidden="true">{title}</text>)}
    <text {...textProps} fill={c.shadow} stroke={c.shadow} strokeWidth={size*.018} aria-hidden="true">{title}</text>
    <text {...textProps} fill={c.shine}>{title}</text>
  </g>;
}
