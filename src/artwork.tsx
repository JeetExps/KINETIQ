import { useId } from 'react';

export type Category = 'Typography' | 'Logo reveals' | 'HUD interfaces' | 'Particles';
export const categories: { name: Category; description: string; prompt: string }[] = [
  { name: 'Typography', description: 'Kinetic type & titles', prompt: 'Create a cinematic kinetic title with polished chrome lettering, violet light and smooth movement.' },
  { name: 'Logo reveals', description: 'Brand intros & marks', prompt: 'Reveal a minimal geometric brand mark with a soft blue glow and elegant easing.' },
  { name: 'HUD interfaces', description: 'Futuristic displays', prompt: 'Design a futuristic circular HUD with fine cyan indicators and rotating interface rings.' },
  { name: 'Particles', description: 'Atmosphere & fields', prompt: 'Create a flowing field of luminous violet particles against a deep midnight background.' },
];

// Deterministic artwork keeps the preset preview and its thumbnail consistent.
export function Artwork({ category, progress = 0, thumbnail = false }: { category: Category; progress?: number; thumbnail?: boolean }) {
  const id = useId().replace(/:/g, '');
  const ref = (name: string) => `url(#${id}-${name})`;
  const wave = Math.sin(progress * Math.PI * 2);
  return <svg className="artwork" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label={category + ' preset artwork'}>
    <defs>
      <radialGradient id={id+'-bg'} cx="52%" cy="48%" r="72%"><stop stopColor={category === 'HUD interfaces' ? '#103b49' : '#29204c'}/><stop offset=".55" stopColor="#14152d"/><stop offset="1" stopColor="#080b18"/></radialGradient>
      <linearGradient id={id+'-metal'} x1="0" y1="0" x2=".85" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#221050"/><stop offset=".13" stopColor="#7d5cff"/><stop offset=".24" stopColor="#e6ddff"/><stop offset=".3" stopColor="#ffffff"/><stop offset=".37" stopColor="#9b8cf9"/><stop offset=".49" stopColor="#30256d"/><stop offset=".59" stopColor="#110e31"/><stop offset=".68" stopColor="#7560dd"/><stop offset=".77" stopColor="#d9d1ff"/><stop offset=".83" stopColor="#ffffff"/><stop offset=".91" stopColor="#7c5bfa"/><stop offset="1" stopColor="#25134e"/>
      </linearGradient>
      <linearGradient id={id+'-edge'}><stop stopColor="#6744e6"/><stop offset=".5" stopColor="#f2eaff"/><stop offset="1" stopColor="#5d45cf"/></linearGradient>
      <radialGradient id={id+'-glow'}><stop stopColor="#7951ff" stopOpacity=".46"/><stop offset="1" stopColor="#7951ff" stopOpacity="0"/></radialGradient>
      <pattern id={id+'-grid'} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#a69cfa" strokeOpacity=".11" strokeWidth="1"/></pattern>
    </defs>
    <rect width="800" height="450" fill={ref('bg')}/>
    <rect width="800" height="450" fill={ref('grid')}/>
    <ellipse cx="400" cy="232" rx="300" ry="175" fill={ref('glow')}/>
    {category === 'Typography' && <g transform={`translate(0 ${wave * 7})`}>
      <path d="M135 307 C213 350 281 345 346 280 L510 111 C556 64 626 78 657 113 C692 151 667 209 619 238 L492 314 C444 342 391 326 369 286 L338 226 C312 181 268 170 227 198 L159 248 C119 276 103 294 135 307Z" fill={ref('metal')} stroke={ref('edge')} strokeWidth="2"/>
      <path d="M139 301 C212 338 278 327 337 268 L507 100 C551 57 623 75 652 109" fill="none" stroke="#eee6ff" strokeOpacity=".8" strokeWidth="2"/>
      <path d="M368 281 C401 306 443 302 483 278 L614 200 C650 178 664 147 653 119 C681 160 655 205 613 230 L488 305 C439 334 392 316 368 281Z" fill={ref('metal')} stroke="#ae97ff" strokeWidth="1.5"/>
      <path d="M145 290 L224 216 C264 180 310 191 335 226" fill="none" stroke="#c9b8ff" strokeWidth="2" opacity=".8"/>
    </g>}
    {category === 'Logo reveals' && <g transform={`rotate(${wave * 4} 400 225)`}>
      <path d="M400 67 550 153 550 297 400 383 250 297 250 153Z" fill={ref('metal')} stroke="#cfc0ff" strokeWidth="2"/>
      <path d="M400 111 506 172 506 275 400 336 294 275 294 172Z" fill="#16152c"/>
      <path d="M400 111 506 172 400 236 294 172Z" fill={ref('metal')}/><path d="M400 236 506 172 506 275 400 336Z" fill={ref('metal')}/>
    </g>}
    {category === 'HUD interfaces' && <g transform={`translate(400 225) rotate(${progress * 90})`} fill="none" stroke="#54e5fa">
      {[55,75,112,145,165].map((r,i) => <circle key={r} r={r} strokeWidth={i === 3 ? 5 : 1.5} strokeDasharray={i % 2 ? '36 12 5 12' : '3 6'} opacity={.9}/>)}
      {Array.from({length: 48}, (_,i) => <path key={i} d="M0 -120 V-133" transform={`rotate(${i*7.5})`} strokeWidth={i%4 === 0 ? 3 : 1}/>)}
      <path d="M-25 0H25 M0 -25V25" strokeWidth="2"/>
    </g>}
    {category === 'Particles' && <g>{Array.from({length: 400}, (_,i) => {
      const x = ((i * 173 + 31) % 790) + 5;
      const y = 225 + Math.sin(x/100 + i*0.13 + progress*2) * (30 + i%110) + (i%17-8)*4;
      return <circle key={i} cx={x} cy={y} r={1+(i%5)*.55} fill={i%4 ? '#a794ff' : '#f0dfff'} opacity={.3+(i%7)/10}/>;
    })}</g>}
    {!thumbnail && <g fill="#e0d9ff" fontFamily="monospace" fontSize="10" letterSpacing="2" opacity=".75">
      <text x="28" y="32">KINETIQ / STUDIES</text><text x="28" y="425">{category.toUpperCase()} STUDY</text>
      <path d="M28 48h24 M28 400h24 M748 48h24 M748 400h24" stroke="#b4a4ff"/>
    </g>}
    {!thumbnail && category === 'Typography' && <text x="28" y="382" fill="#f3efff" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="42" letterSpacing="-2">FORM / 01</text>}
  </svg>;
}
