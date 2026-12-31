import type { SelectionBounds as Box } from './types';
export type Point = { x: number; y: number };
export function polygon(points: Point[], w: number, h: number): Box | null {
  const mask = new Uint8Array(w * h);
  let left = w,
    right = -1,
    top = h,
    bottom = -1;
  // Scan each row through pixel centers, using even/odd winding.
  for (let y = 0; y < h; y++) {
    const hits: number[] = [];
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      if (a.y > y !== b.y > y) hits.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    });
    hits.sort((a, b) => a - b);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const x = Math.max(0, Math.ceil(hits[k])),
        end = Math.min(w - 1, Math.floor(hits[k + 1]));
      if (end < x) continue;
      mask.fill(1, y * w + x, y * w + end + 1);
      left = Math.min(left, x);
      right = Math.max(right, end);
      top = Math.min(y, top);
      bottom = y;
    }
  }
  return right < 0 ? null : { mask, x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}
export function outline(ctx: CanvasRenderingContext2D, b: Box, w: number, z: number, ox: number, oy: number) {
  ctx.beginPath();
  if (!b.mask) ctx.rect(ox + b.x * z, oy + b.y * z, b.w * z, b.h * z);
  else
    for (let y = b.y; y < b.y + b.h; y++)
      for (let x = b.x; x < b.x + b.w; x++) {
        const i = y * w + x,
          m = b.mask;
        if (!m[i]) continue;
        const a = ox + x * z,
          c = oy + y * z;
        if (!x || !m[i - 1]) {
          ctx.moveTo(a, c);
          ctx.lineTo(a, c + z);
        }
        if (x === w - 1 || !m[i + 1]) {
          ctx.moveTo(a + z, c);
          ctx.lineTo(a + z, c + z);
        }
        if (!m[i - w]) {
          ctx.moveTo(a, c);
          ctx.lineTo(a + z, c);
        }
        if (!m[i + w]) {
          ctx.moveTo(a, c + z);
          ctx.lineTo(a + z, c + z);
        }
      }
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'white';
  ctx.stroke();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#242329';
  ctx.stroke();
  ctx.restore();
}
export type Pose = { x: number; y: number; width: number; height: number; angle: number };
export function warp(src: Uint8ClampedArray, w: number, h: number, b: Box, p: Pose) {
  const out = src.slice(),
    c = Math.cos(p.angle),
    s = Math.sin(p.angle);
  function inside(x: number, y: number) {
    return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h && (!b.mask || b.mask[y * w + x]);
  }
  for (let y = b.y; y < b.y + b.h; y++)
    for (let x = b.x; x < b.x + b.w; x++) {
      if (inside(x, y)) out.fill(0, (y * w + x) * 4, (y * w + x + 1) * 4);
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - p.x,
        dy = y + 0.5 - p.y;
      const u = Math.floor(b.x + b.w * (0.5 + (dx * c + dy * s) / p.width));
      const v = Math.floor(b.y + b.h * (0.5 + (dy * c - dx * s) / p.height));
      if (!inside(u, v)) continue;
      const i = (v * w + u) * 4;
      if (src[i + 3]) out.set(src.subarray(i, i + 4), (y * w + x) * 4);
    }
  return out;
}
