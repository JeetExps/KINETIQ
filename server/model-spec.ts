import {
  aspectRatios, easings, isAnimationSpec, isSceneLabel, isVectorLayer,
  layerMotions, motionStyles, sceneCategories,
} from '../src/specifications';

function canonical(value: unknown, options: readonly string[]) {
  if (typeof value !== 'string') return value;
  return options.find(option => option.toLowerCase() === value.trim().toLowerCase()) ?? value.trim();
}

function color(value: unknown) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (trimmed.toLowerCase() === 'none') return 'none';
  const hex = trimmed.replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) return '#' + [...hex].map(c => c + c).join('');
  if (/^[0-9a-f]{6}$/i.test(hex)) return '#' + hex;
  return trimmed;
}

function number(value: unknown) {
  return typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : value;
}

// Repair representation differences only. Missing geometry remains an error.
export function normalizeModelSpec(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const s: Record<string, unknown> = { ...value };
  s.category = canonical(s.category, sceneCategories.filter(c => c !== 'Artwork'));
  s.motion = canonical(s.motion, motionStyles);
  s.easing = canonical(s.easing, easings);
  s.aspectRatio = canonical(s.aspectRatio, aspectRatios);
  s.duration = number(s.duration);
  s.version = number(s.version);
  if (Array.isArray(s.colors)) s.colors = s.colors.map(color);
  for (const key of ['title', 'description']) if (typeof s[key] === 'string') s[key] = s[key].trim();
  if (Array.isArray(s.layers)) {
    s.layers = s.layers.map(layer => {
      if (!layer || typeof layer !== 'object' || Array.isArray(layer)) return layer;
      const l: Record<string, unknown> = { ...layer };
      l.fill = color(l.fill);
      l.stroke = color(l.stroke);
      l.strokeWidth = number(l.strokeWidth);
      l.motion = canonical(l.motion, layerMotions);
      if (typeof l.name === 'string') l.name = l.name.trim();
      if (typeof l.path === 'string') l.path = l.path.trim();
      if (l.pivot == null) delete l.pivot;
      if (l.motion === 'swing' && !l.pivot) l.motion = 'sway';
      return l;
    });
  }
  if (Array.isArray(s.labels)) {
    s.labels = s.labels.map(label => {
      if (!label || typeof label !== 'object' || Array.isArray(label)) return label;
      const l: Record<string, unknown> = { ...label };
      l.fill = color(l.fill);
      for (const key of ['x', 'y', 'size']) l[key] = number(l[key]);
      return l;
    });
  }
  if (s.layers == null || (Array.isArray(s.layers) && !s.layers.length)) delete s.layers;
  if (s.labels == null || (Array.isArray(s.labels) && !s.labels.length)) delete s.labels;
  return s;
}

export function modelSpecProblem(value: unknown): string | undefined {
  if (isAnimationSpec(value)) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'scene object';
  const s = value as Record<string, unknown>;
  if (s.category === 'Illustration') {
    if (!Array.isArray(s.layers) || s.layers.length < 3 || s.layers.length > 40) return 'illustration layer count';
    const invalid = s.layers.findIndex(l => !isVectorLayer(l));
    if (invalid >= 0) return 'illustration layer ' + (invalid + 1);
    if (s.labels !== undefined && (!Array.isArray(s.labels) || !s.labels.every(isSceneLabel))) return 'scene labels';
  } else if (s.layers !== undefined || s.labels !== undefined) return 'unexpected illustration layers or labels';
  for (const key of ['version', 'category', 'title', 'description', 'colors', 'duration', 'aspectRatio', 'motion', 'easing']) {
    if (s[key] === undefined) return key;
  }
  return 'scene settings or palette';
}
