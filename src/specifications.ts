export const sceneCategories = ['Typography', 'Logo reveals', 'HUD interfaces', 'Particles'] as const;
export const motionStyles = ['reveal', 'slide', 'rotate', 'drift', 'pulse'] as const;
export const easings = ['linear', 'ease-in', 'ease-out', 'ease-in-out'] as const;
export const aspectRatios = ['16:9', '9:16', '1:1'] as const;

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
};

export const animationSchema = {
  type: 'object',
  properties: {
    version: { type: 'integer', enum: [1] },
    category: { type: 'string', enum: sceneCategories },
    title: { type: 'string', minLength: 1, maxLength: 80 },
    description: { type: 'string', minLength: 1, maxLength: 400 },
    colors: { type: 'array', items: { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$' }, minItems: 3, maxItems: 3 },
    duration: { type: 'number', minimum: 2, maximum: 10 },
    aspectRatio: { type: 'string', enum: aspectRatios },
    motion: { type: 'string', enum: motionStyles },
    easing: { type: 'string', enum: easings },
  },
  required: ['version', 'category', 'title', 'description', 'colors', 'duration', 'aspectRatio', 'motion', 'easing'],
  additionalProperties: false,
};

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
    Object.keys(s).every(k => animationSchema.required.includes(k));
}
