import type { AnimationSpec, VectorLayer } from './specifications';

function layerTransform(layer: VectorLayer, progress: number) {
  const wave = Math.sin(progress * Math.PI * 2);
  switch (layer.motion) {
    case 'bob': return `translate(0 ${wave * 5})`;
    case 'sway': return `translate(${wave * 7} 0)`;
    case 'rise': return `translate(0 ${(1 - Math.cos(progress * Math.PI * 2)) * 3})`;
    case 'pulse': return `translate(400 225) scale(${1 + wave * .015}) translate(-400 -225)`;
    case 'swing': return `rotate(${wave * 12} ${layer.pivot?.x ?? 400} ${layer.pivot?.y ?? 225})`;
    default: return undefined;
  }
}

// Artwork is declarative SVG geometry. Each layer can move independently.
export function VectorScene({spec, width, height, progress, transparent}: {
  spec: AnimationSpec; width: number; height: number; progress: number; transparent: boolean;
}) {
  return <svg width={width} height={height} viewBox="0 0 800 450" preserveAspectRatio="xMidYMid meet">
    {spec.layers?.map((layer, i) => <path key={i} d={layer.path}
      fill={layer.fill} stroke={layer.stroke} strokeWidth={layer.strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" transform={layerTransform(layer, progress)}/>)}
    {spec.labels?.map((label, i) => <text key={i} x={label.x} y={label.y}
      fontFamily="Arial, sans-serif" fontWeight="600" fontSize={label.size} fill={label.fill}>{label.text}</text>)}
  </svg>;
}
