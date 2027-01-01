import {
  applyHsbClient,
  base64ToBytes,
  bytesToBase64,
  celKey,
  hexToRgba,
  hsvToRgb,
  resolveCelClient,
  rgbToHsv,
  rgbaToHex,
} from './pixelCore';
import type { SelectionBounds as Box, SpriteProject as Project } from './types';
export type Brush = { name: string; points: { dx: number; dy: number }[] };
export type Library = {
  brushes: Brush[];
  palettes: { name: string; colors: string[] }[];
  keys: Record<string, string>;
};
export const libraryKey = 'studio51';
export function readLibrary(): Library {
  try {
    return JSON.parse(localStorage.getItem(libraryKey) || '');
  } catch {
    return { brushes: [], palettes: [], keys: {} };
  }
}
export function contains(b: Box | null, x: number, y: number, w: number) {
  return !!b && x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h && (!b.mask || !!b.mask[y * w + x]);
}
export function region(w: number, h: number, test: (x: number, y: number) => boolean): Box | null {
  const mask = new Uint8Array(w * h);
  let x = w,
    y = h,
    r = -1,
    d = -1;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      if (test(i, j)) {
        mask[j * w + i] = 1;
        x = Math.min(x, i);
        y = Math.min(y, j);
        r = Math.max(r, i);
        d = j;
      }
  return r < 0 ? null : { x, y, w: r - x + 1, h: d - y + 1, mask };
}
export function combine(a: Box | null, b: Box | null, mode: string, w: number, h: number) {
  if (mode === 'replace' || !a) return b;
  return region(w, h, (x, y) =>
    mode === 'add'
      ? contains(a, x, y, w) || contains(b, x, y, w)
      : contains(a, x, y, w) && !contains(b, x, y, w),
  );
}
export function maskFrom(b: Box, w: number, h: number) {
  const bytes = new Uint8ClampedArray(w * h);
  for (let i = 0; i < bytes.length; i++) if (contains(b, i % w, Math.floor(i / w), w)) bytes[i] = 255;
  return bytesToBase64(bytes);
}
export function brushFrom(b: Box, w: number, src: Uint8ClampedArray) {
  const points: Brush['points'] = [];
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (contains(b, b.x + x, b.y + y, w) && src[((b.y + y) * w + x + b.x) * 4 + 3])
        points.push({ dx: x - Math.floor(b.w / 2), dy: y - Math.floor(b.h / 2) });
    }
  return points;
}
export function shifted(hex: string, amount: number) {
  const { r, g, b } = hexToRgba(hex),
    { h, s, v } = rgbToHsv(r, g, b);
  return rgbaToHex({ ...hsvToRgb((h + amount + 360) % 360, s, v), a: 255 });
}
export function variant(p: Project, angle: number): Project {
  const editable = new Set(p.layers.filter((l) => !l.locked).map((l) => l.id));
  const cels = { ...p.cels };
  const cache = new Map<string, string>();
  for (const [key, c] of Object.entries(cels)) {
    if (!editable.has(c.layerId) || c.linkedFrameId || !c.pixelsBase64) continue;
    const pixels =
      cache.get(c.pixelsBase64) ||
      bytesToBase64(applyHsbClient(base64ToBytes(c.pixelsBase64, p.width, p.height), angle, 0, 0));
    cache.set(c.pixelsBase64, pixels);
    cels[key] = { ...c, pixelsBase64: pixels };
  }
  return {
    ...p,
    cels,
    palette: p.palette.map((c) => shifted(c, angle)),
    ramps: p.ramps.map((r) => ({ ...r, colors: r.colors.map((c) => shifted(c, angle)) })),
  };
}
export function removeFrame(p: Project, index: number) {
  const id = p.frames[index]?.id;
  if (!id || p.frames.length === 1) return p;
  const cels = { ...p.cels };
  for (const [k, c] of Object.entries(cels)) {
    if (c.frameId === id) delete cels[k];
    else if (c.linkedFrameId === id) {
      const src = resolveCelClient(p, c.layerId, c.frameId);
      cels[k] = { ...c, linkedFrameId: null, pixelsBase64: src?.pixelsBase64 || '' };
    }
  }
  const tags = p.tags
    .filter((t) => t.fromFrame !== index || t.toFrame !== index)
    .map((t) => ({
      ...t,
      fromFrame: t.fromFrame - Number(t.fromFrame > index),
      toFrame: t.toFrame - Number(t.toFrame >= index),
    }));
  return { ...p, cels, tags, frames: p.frames.filter((f) => f.id !== id) };
}
export function recording(p: Project, images: string[], ms: number): Project {
  const layer = {
    ...p.layers[0],
    id: 'film',
    visible: true,
    opacity: 255,
    mask: undefined,
    blendMode: 'normal' as const,
  };
  const frames = images.map((_, i) => ({ id: 'f' + i, durationMs: ms }));
  const cels: Project['cels'] = {};
  frames.forEach(({ id }, i) => {
    cels[celKey(layer.id, id)] = {
      id: 'c' + i,
      layerId: layer.id,
      frameId: id,
      offsetX: 0,
      offsetY: 0,
      opacity: 255,
      pixelsBase64: images[i],
    };
  });
  return {
    ...p,
    name: p.name + '-proceso',
    backgroundColor: 'transparent',
    frames,
    cels,
    layers: [layer],
    tags: [],
    slices: [],
  };
}
export type Dot = { x: number; y: number };
export function bezier([a, b, c, d]: Dot[]) {
  const n = Math.ceil(
    Math.max(
      1,
      Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(d.x - c.x, d.y - c.y) + Math.hypot(b.x - d.x, b.y - d.y),
    ) * 3,
  );
  const out: Dot[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = 1 - t;
    const at = (k: keyof Dot) =>
      Math.round(u * u * u * a[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t * t * t * b[k]);
    const x = at('x'),
      y = at('y');
    if (out.at(-1)?.x !== x || out.at(-1)?.y !== y) out.push({ x, y });
  }
  return out;
}
