export const sceneCategories = ['Typography', 'Logo reveals', 'HUD interfaces', 'Particles', 'Illustration', 'Artwork'] as const;
export const motionStyles = ['reveal', 'slide', 'rotate', 'drift', 'pulse'] as const;
export const easings = ['linear', 'ease-in', 'ease-out', 'ease-in-out'] as const;
export const aspectRatios = ['16:9', '9:16', '1:1'] as const;
export const layerMotions = ['still', 'bob', 'sway', 'rise', 'pulse', 'swing'] as const;

export type VectorLayer = {
  name: string;
  path: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  motion: typeof layerMotions[number];
  pivot?: { x: number; y: number };
};

export type SceneLabel = { text: string; x: number; y: number; size: number; fill: string };

export type AnimationSpec = {
  version: 1;
  category: typeof sceneCategories[number];
  title: string;
  description: string;
  colors: [string, string, string];
  duration: number;
  aspectRatio: typeof aspectRatios[number];
  motion: typeof motionStyles[number];
  easing: typeof easings[number];
  layers?: VectorLayer[];
  labels?: SceneLabel[];
  artwork?: string;
};

const colorSchema = { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$' };
const layerSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 60 },
    path: { type: 'string', minLength: 4, maxLength: 2000 },
    fill: { type: 'string', pattern: '^(#[0-9A-Fa-f]{6}|none)$' },
    stroke: { type: 'string', pattern: '^(#[0-9A-Fa-f]{6}|none)$' },
    strokeWidth: { type: 'number', minimum: 0, maximum: 12 },
    motion: { type: 'string', enum: layerMotions },
    pivot: {
      type: 'object',
      properties: { x: { type: 'number', minimum: 0, maximum: 800 }, y: { type: 'number', minimum: 0, maximum: 450 } },
      required: ['x', 'y'], additionalProperties: false,
    },
  },
  required: ['name', 'path', 'fill', 'stroke', 'strokeWidth', 'motion'],
  additionalProperties: false,
};
const labelSchema = {
  type: 'object',
  properties: {
    text: { type: 'string', minLength: 1, maxLength: 60 },
    x: { type: 'number', minimum: 0, maximum: 800 },
    y: { type: 'number', minimum: 0, maximum: 450 },
    size: { type: 'number', minimum: 8, maximum: 72 },
    fill: colorSchema,
  },
  required: ['text', 'x', 'y', 'size', 'fill'],
  additionalProperties: false,
};

export const animationSchema = {
  type: 'object',
  properties: {
    version: { type: 'integer', enum: [1] },
    category: { type: 'string', enum: sceneCategories.filter(c => c !== 'Artwork') },
    title: { type: 'string', minLength: 1, maxLength: 80 },
    description: { type: 'string', minLength: 1, maxLength: 400 },
    colors: { type: 'array', items: { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$' }, minItems: 3, maxItems: 3 },
    duration: { type: 'number', minimum: 2, maximum: 10 },
    aspectRatio: { type: 'string', enum: aspectRatios },
    motion: { type: 'string', enum: motionStyles },
    easing: { type: 'string', enum: easings },
    layers: { type: 'array', items: layerSchema, minItems: 3, maxItems: 40 },
    labels: { type: 'array', items: labelSchema, maxItems: 12 },
  },
  required: ['version', 'category', 'title', 'description', 'colors', 'duration', 'aspectRatio', 'motion', 'easing'],
  additionalProperties: false,
};

// Accept SVG drawing commands and bounded numeric coordinates only.
export function isVectorPath(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2000 || !/^[Mm]/.test(value.trim())) return false;
  const tokens = value.match(/[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g);
  if (!tokens || tokens.join('').length !== value.replace(/[\s,]/g, '').length) return false;
  const arity: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  let i = 0;
  while (i < tokens.length) {
    const command = tokens[i++].toUpperCase();
    if (!(command in arity)) return false;
    const count = arity[command];
    if (!count) continue;
    let n = 0;
    while (i < tokens.length && !/^[A-Za-z]$/.test(tokens[i])) {
      const number = Number(tokens[i++]);
      if (!Number.isFinite(number) || Math.abs(number) > 2000) return false;
      n++;
    }
    if (!n || n % count !== 0) return false;
  }
  return true;
}

export function isVectorLayer(value: unknown): value is VectorLayer {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const l = value as Record<string, unknown>;
  const paint = (v: unknown) => typeof v === 'string' && /^(#[0-9a-f]{6}|none)$/i.test(v);
  const pivot = l.pivot as { x?: unknown; y?: unknown } | undefined;
  const validPivot = !!pivot && typeof pivot === 'object' && !Array.isArray(pivot) &&
    Object.keys(pivot).every(k => k === 'x' || k === 'y') &&
    typeof pivot.x === 'number' && pivot.x >= 0 && pivot.x <= 800 &&
    typeof pivot.y === 'number' && pivot.y >= 0 && pivot.y <= 450;
  return Object.keys(l).every(k => k in layerSchema.properties) &&
    typeof l.name === 'string' && !!l.name.trim() && l.name.length <= 60 && isVectorPath(l.path) &&
    paint(l.fill) && paint(l.stroke) && typeof l.strokeWidth === 'number' &&
    Number.isFinite(l.strokeWidth) && l.strokeWidth >= 0 && l.strokeWidth <= 12 &&
    layerMotions.includes(l.motion as VectorLayer['motion']) &&
    (l.pivot === undefined ? l.motion !== 'swing' : validPivot);
}

export function isSceneLabel(value: unknown): value is SceneLabel {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const l = value as Record<string, unknown>;
  return Object.keys(l).every(k => labelSchema.required.includes(k)) &&
    typeof l.text === 'string' && !!l.text.trim() && l.text.length <= 60 &&
    typeof l.x === 'number' && l.x >= 0 && l.x <= 800 &&
    typeof l.y === 'number' && l.y >= 0 && l.y <= 450 &&
    typeof l.size === 'number' && l.size >= 8 && l.size <= 72 &&
    typeof l.fill === 'string' && /^#[0-9a-f]{6}$/i.test(l.fill);
}

export function isAnimationSpec(value: unknown): value is AnimationSpec {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const s = value as Record<string, unknown>;
  const inList = (list: readonly unknown[], item: unknown) => list.includes(item);
  return s.version === 1 && inList(sceneCategories, s.category) &&
    typeof s.title === 'string' && s.title.trim().length > 0 && s.title.length <= 80 &&
    typeof s.description === 'string' && s.description.trim().length > 0 && s.description.length <= 400 &&
    Array.isArray(s.colors) && s.colors.length === 3 && s.colors.every(c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) &&
    typeof s.duration === 'number' && Number.isFinite(s.duration) && s.duration >= 2 && s.duration <= 10 &&
    inList(aspectRatios, s.aspectRatio) && inList(motionStyles, s.motion) && inList(easings, s.easing) &&
    Object.keys(s).every(k => k === 'artwork' || k in animationSchema.properties) &&
    (s.category === 'Artwork'
      ? typeof s.artwork === 'string' && s.artwork.length <= 12000000 &&
        /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(s.artwork) &&
        (s.motion === 'drift' || s.motion === 'pulse') &&
        s.layers === undefined && s.labels === undefined
      : s.artwork === undefined && (s.category === 'Illustration'
      ? Array.isArray(s.layers) && s.layers.length >= 3 && s.layers.length <= 40 && s.layers.every(isVectorLayer) &&
        (s.labels === undefined || (Array.isArray(s.labels) && s.labels.length <= 12 && s.labels.every(isSceneLabel)))
      : s.layers === undefined && s.labels === undefined));
}
