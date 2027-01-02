export const exportFormats = {
  mp4: { shortEdge: 1080, fps: 24, mime: 'video/mp4' },
  gif: { shortEdge: 720, fps: 15, mime: 'image/gif' },
  mov: { shortEdge: 1080, fps: 24, mime: 'video/quicktime' },
} as const;

export type ExportFormat = keyof typeof exportFormats;

export function isExportFormat(value: unknown): value is ExportFormat {
  return value === 'mp4' || value === 'gif' || value === 'mov';
}
