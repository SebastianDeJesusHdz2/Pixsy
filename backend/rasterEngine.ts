import {
  AnimationTag,
  BlendMode,
  DitherMode,
  PalettePreset,
  RgbaColor,
  ShadingRamp,
  SpriteCel,
  SpriteFrame,
  SpriteLayer,
  SpriteProject
} from './types';

export function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function hexToRgba(hex: string): RgbaColor {
  const clean = (hex || '#000000').replace(/^#/, '').trim();
  if (clean.toLowerCase() === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) || 0;
    const g = parseInt(clean[1] + clean[1], 16) || 0;
    const b = parseInt(clean[2] + clean[2], 16) || 0;
    return { r, g, b, a: 255 };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16) || 0;
    const g = parseInt(clean.slice(2, 4), 16) || 0;
    const b = parseInt(clean.slice(4, 6), 16) || 0;
    return { r, g, b, a: 255 };
  }
  if (clean.length === 8) {
    const r = parseInt(clean.slice(0, 2), 16) || 0;
    const g = parseInt(clean.slice(2, 4), 16) || 0;
    const b = parseInt(clean.slice(4, 6), 16) || 0;
    const a = parseInt(clean.slice(6, 8), 16);
    return { r, g, b, a: Number.isNaN(a) ? 255 : a };
  }
  return { r: 0, g: 0, b: 0, a: 255 };
}

export function rgbaToHex(c: RgbaColor, includeAlpha = false): string {
  const r = clampByte(c.r).toString(16).padStart(2, '0').toUpperCase();
  const g = clampByte(c.g).toString(16).padStart(2, '0').toUpperCase();
  const b = clampByte(c.b).toString(16).padStart(2, '0').toUpperCase();
  if (includeAlpha && clampByte(c.a) < 255) {
    const a = clampByte(c.a).toString(16).padStart(2, '0').toUpperCase();
    return `#${r}${g}${b}${a}`;
  }
  return `#${r}${g}${b}`;
}

export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, v: v * 100 };
}

export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 60;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const vn = Math.max(0, Math.min(100, v)) / 100;
  const i = Math.floor(hn);
  const f = hn - i;
  const p = vn * (1 - sn);
  const q = vn * (1 - sn * f);
  const t = vn * (1 - sn * (1 - f));
  let r = 0;
  let g = 0;
  let b = 0;
  switch (i % 6) {
    case 0:
      r = vn;
      g = t;
      b = p;
      break;
    case 1:
      r = q;
      g = vn;
      b = p;
      break;
    case 2:
      r = p;
      g = vn;
      b = t;
      break;
    case 3:
      r = p;
      g = q;
      b = vn;
      break;
    case 4:
      r = t;
      g = p;
      b = vn;
      break;
    case 5:
      r = vn;
      g = p;
      b = q;
      break;
  }
  return {
    r: clampByte(r * 255),
    g: clampByte(g * 255),
    b: clampByte(b * 255)
  };
}

/**
 * Generates an artistic pixel-art shading ramp with automatic hue-shifting
 * (shadows shift toward cool purple/blue 240°, highlights shift toward warm yellow 55°)
 */
export function generateShadingRamp(baseHex: string, steps = 7, hueShiftStrength = 18): string[] {
  const rgba = hexToRgba(baseHex);
  const baseHsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
  const mid = Math.floor(steps / 2);
  const result: string[] = [];

  for (let i = 0; i < steps; i++) {
    const offset = i - mid; // negative = darker, positive = lighter
    const norm = offset / Math.max(1, mid); // -1 .. +1
    let targetHue = baseHsv.h;
    if (norm < 0) {
      // Shift toward cool indigo (245 deg)
      const diff = ((245 - baseHsv.h + 540) % 360) - 180;
      targetHue = (baseHsv.h + Math.sign(diff || 1) * Math.abs(norm) * hueShiftStrength + 360) % 360;
    } else if (norm > 0) {
      // Shift toward warm sunlight (55 deg)
      const diff = ((55 - baseHsv.h + 540) % 360) - 180;
      targetHue = (baseHsv.h + Math.sign(diff || 1) * Math.abs(norm) * hueShiftStrength + 360) % 360;
    }

    const v = Math.max(10, Math.min(98, baseHsv.v + norm * 38));
    // Saturation increases slightly in mid-shadows and drops in bright highlights
    const s =
      norm < 0
        ? Math.min(96, baseHsv.s + Math.abs(norm) * 14)
        : Math.max(12, baseHsv.s - norm * 26);

    const rgb = hsvToRgb(targetHue, s, v);
    result.push(rgbaToHex({ ...rgb, a: 255 }));
  }

  return result;
}

export function createEmptyBuffer(width: number, height: number): Buffer {
  return Buffer.alloc(width * height * 4, 0);
}

export function bufferToBase64(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength).toString('base64');
}

export function base64ToBuffer(b64: string, width: number, height: number): Buffer {
  const expectedLength = width * height * 4;
  if (!b64) {
    return Buffer.alloc(expectedLength, 0);
  }
  const decoded = Buffer.from(b64, 'base64');
  if (decoded.length === expectedLength) {
    return decoded;
  }
  const out = Buffer.alloc(expectedLength, 0);
  decoded.copy(out, 0, 0, Math.min(decoded.length, expectedLength));
  return out;
}

export function getPixel(buf: Buffer | Uint8Array, width: number, height: number, x: number, y: number): RgbaColor {
  if (x < 0 || y < 0 || x >= width || y >= height) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const idx = (y * width + x) * 4;
  return {
    r: buf[idx],
    g: buf[idx + 1],
    b: buf[idx + 2],
    a: buf[idx + 3]
  };
}

export function setPixel(
  buf: Buffer | Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
  color: RgbaColor
): void {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const idx = (y * width + x) * 4;
  buf[idx] = clampByte(color.r);
  buf[idx + 1] = clampByte(color.g);
  buf[idx + 2] = clampByte(color.b);
  buf[idx + 3] = clampByte(color.a);
}

export function blendChannel(dst: number, src: number, mode: BlendMode): number {
  const d = dst / 255;
  const s = src / 255;
  let out = s;
  switch (mode) {
    case 'normal':
      out = s;
      break;
    case 'multiply':
      out = d * s;
      break;
    case 'screen':
      out = 1 - (1 - d) * (1 - s);
      break;
    case 'overlay':
      out = d < 0.5 ? 2 * d * s : 1 - 2 * (1 - d) * (1 - s);
      break;
    case 'darken':
      out = Math.min(d, s);
      break;
    case 'lighten':
      out = Math.max(d, s);
      break;
    case 'addition':
      out = Math.min(1, d + s);
      break;
    case 'subtract':
      out = Math.max(0, d - s);
      break;
    case 'difference':
      out = Math.abs(d - s);
      break;
  }
  return clampByte(out * 255);
}

export function blendRgba(dst: RgbaColor, src: RgbaColor, mode: BlendMode, opacityScale = 1): RgbaColor {
  const srcA = (src.a / 255) * Math.max(0, Math.min(1, opacityScale));
  if (srcA <= 0) return dst;
  const dstA = dst.a / 255;
  if (dstA <= 0) {
    return {
      r: src.r,
      g: src.g,
      b: src.b,
      a: clampByte(srcA * 255)
    };
  }

  const blendedR = blendChannel(dst.r, src.r, mode);
  const blendedG = blendChannel(dst.g, src.g, mode);
  const blendedB = blendChannel(dst.b, src.b, mode);

  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  const outR = (blendedR * srcA + dst.r * dstA * (1 - srcA)) / outA;
  const outG = (blendedG * srcA + dst.g * dstA * (1 - srcA)) / outA;
  const outB = (blendedB * srcA + dst.b * dstA * (1 - srcA)) / outA;

  return {
    r: clampByte(outR),
    g: clampByte(outG),
    b: clampByte(outB),
    a: clampByte(outA * 255)
  };
}

export function celKey(layerId: string, frameId: string): string {
  return `${layerId}::${frameId}`;
}

export function resolveCel(project: SpriteProject, layerId: string, frameId: string): SpriteCel | null {
  let currentFrameId: string | null | undefined = frameId;
  const visited = new Set<string>();
  while (currentFrameId && !visited.has(currentFrameId)) {
    visited.add(currentFrameId);
    const cel: SpriteCel | undefined = project.cels[celKey(layerId, currentFrameId)];
    if (!cel) return null;
    if (cel.linkedFrameId && cel.linkedFrameId !== currentFrameId) {
      currentFrameId = cel.linkedFrameId;
      continue;
    }
    return cel;
  }
  return null;
}

/**
 * Composites a complete frame across all layers (bottom to top)
 */
export function compositeFrame(
  project: SpriteProject,
  frameIndex: number,
  options?: {
    onlyVisibleLayers?: boolean;
    specificLayerId?: string | 'all';
    includeBackground?: boolean;
  }
): Buffer {
  const { width, height } = project;
  const out = createEmptyBuffer(width, height);
  const frame = project.frames[Math.max(0, Math.min(project.frames.length - 1, frameIndex))];
  if (!frame) return out;

  const onlyVisible = options?.onlyVisibleLayers !== false;
  const specificLayerId = options?.specificLayerId;

  if (options?.includeBackground && project.backgroundColor && project.backgroundColor !== 'transparent') {
    const bg = hexToRgba(project.backgroundColor);
    for (let i = 0; i < width * height; i++) {
      out[i * 4] = bg.r;
      out[i * 4 + 1] = bg.g;
      out[i * 4 + 2] = bg.b;
      out[i * 4 + 3] = bg.a;
    }
  }

  for (const layer of project.layers) {
    if (specificLayerId && specificLayerId !== 'all' && layer.id !== specificLayerId) {
      continue;
    }
    if (onlyVisible && !layer.visible) {
      continue;
    }
    const cel = resolveCel(project, layer.id, frame.id);
    if (!cel || !cel.pixelsBase64) continue;

    const celBuf = base64ToBuffer(cel.pixelsBase64, width, height);
    const totalOpacity = (layer.opacity / 255) * (cel.opacity / 255);
    if (totalOpacity <= 0) continue;

    const ox = Math.round(cel.offsetX || 0);
    const oy = Math.round(cel.offsetY || 0);

    for (let y = 0; y < height; y++) {
      const sy = y - oy;
      if (sy < 0 || sy >= height) continue;
      for (let x = 0; x < width; x++) {
        const sx = x - ox;
        if (sx < 0 || sx >= width) continue;
        const srcIdx = (sy * width + sx) * 4;
        const srcA = celBuf[srcIdx + 3];
        if (srcA === 0) continue;

        const dstIdx = (y * width + x) * 4;
        const blended = blendRgba(
          { r: out[dstIdx], g: out[dstIdx + 1], b: out[dstIdx + 2], a: out[dstIdx + 3] },
          { r: celBuf[srcIdx], g: celBuf[srcIdx + 1], b: celBuf[srcIdx + 2], a: srcA },
          layer.blendMode,
          totalOpacity
        );

        out[dstIdx] = blended.r;
        out[dstIdx + 1] = blended.g;
        out[dstIdx + 2] = blended.b;
        out[dstIdx + 3] = blended.a;
      }
    }
  }

  return out;
}

export function scaleBufferNearest(
  buf: Buffer,
  width: number,
  height: number,
  newWidth: number,
  newHeight: number
): Buffer {
  const out = createEmptyBuffer(newWidth, newHeight);
  for (let y = 0; y < newHeight; y++) {
    const sy = Math.min(height - 1, Math.floor((y * height) / newHeight));
    for (let x = 0; x < newWidth; x++) {
      const sx = Math.min(width - 1, Math.floor((x * width) / newWidth));
      const srcIdx = (sy * width + sx) * 4;
      const dstIdx = (y * newWidth + x) * 4;
      out[dstIdx] = buf[srcIdx];
      out[dstIdx + 1] = buf[srcIdx + 1];
      out[dstIdx + 2] = buf[srcIdx + 2];
      out[dstIdx + 3] = buf[srcIdx + 3];
    }
  }
  return out;
}

/**
 * Pixel-perfect L-corner removal filter (Aseprite-style freehand stroke smoothing)
 */
export function filterPixelPerfectPoints(points: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> {
  if (points.length < 3) return points;
  const out: Array<{ x: number; y: number }> = [points[0]];
  let i = 1;
  while (i < points.length - 1) {
    const prev = out[out.length - 1];
    const curr = points[i];
    const next = points[i + 1];
    const isLCorner =
      Math.abs(prev.x - next.x) === 1 &&
      Math.abs(prev.y - next.y) === 1 &&
      ((prev.x === curr.x && curr.y === next.y) || (prev.y === curr.y && curr.x === next.x));

    if (isLCorner) {
      out.push(next);
      i += 2;
    } else {
      out.push(curr);
      i += 1;
    }
  }
  if (i === points.length - 1) {
    out.push(points[points.length - 1]);
  }
  return out;
}

export function getBresenhamLinePoints(
  x0: number,
  y0: number,
  x1: number,
  y1: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  let cx = Math.round(x0);
  let cy = Math.round(y0);
  const tx = Math.round(x1);
  const ty = Math.round(y1);
  const dx = Math.abs(tx - cx);
  const dy = Math.abs(ty - cy);
  const sx = cx < tx ? 1 : -1;
  const sy = cy < ty ? 1 : -1;
  let err = dx - dy;

  while (true) {
    pts.push({ x: cx, y: cy });
    if (cx === tx && cy === ty) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return pts;
}

export function ditherThreshold(x: number, y: number, mode: DitherMode): number {
  const bayer2 = [
    [0, 2],
    [3, 1]
  ];
  const bayer4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];
  const mx2 = ((x % 2) + 2) % 2;
  const my2 = ((y % 2) + 2) % 2;
  const mx4 = ((x % 4) + 4) % 4;
  const my4 = ((y % 4) + 4) % 4;

  switch (mode) {
    case 'none':
      return 0.5;
    case 'bayer2':
      return (bayer2[my2][mx2] + 0.5) / 4;
    case 'bayer4':
      return (bayer4[my4][mx4] + 0.5) / 16;
    case 'checker50':
      return (x + y) % 2 === 0 ? 0.25 : 0.75;
    case 'scanlineH':
      return y % 2 === 0 ? 0.25 : 0.75;
    case 'scanlineV':
      return x % 2 === 0 ? 0.25 : 0.75;
    case 'diag25':
      return (x + y) % 4 === 0 ? 0.2 : 0.8;
    case 'diag75':
      return (x + y) % 4 !== 0 ? 0.2 : 0.8;
  }
}

export function floodFillBuffer(
  buf: Buffer,
  width: number,
  height: number,
  startX: number,
  startY: number,
  fillColor: RgbaColor,
  tolerance = 0,
  contiguous = true,
  sampleBuffer?: Buffer
): Buffer {
  const out = Buffer.from(buf);
  const ref = Buffer.from(sampleBuffer || buf);
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return out;

  const target = getPixel(ref, width, height, sx, sy);
  if (
    !sampleBuffer &&
    target.r === fillColor.r &&
    target.g === fillColor.g &&
    target.b === fillColor.b &&
    target.a === fillColor.a &&
    tolerance === 0
  ) {
    return out;
  }

  const matches = (x: number, y: number): boolean => {
    const idx = (y * width + x) * 4;
    if (target.a === 0 && ref[idx + 3] === 0) return true;
    const dr = Math.abs(ref[idx] - target.r);
    const dg = Math.abs(ref[idx + 1] - target.g);
    const db = Math.abs(ref[idx + 2] - target.b);
    const da = Math.abs(ref[idx + 3] - target.a);
    return Math.max(dr, dg, db, da) <= tolerance;
  };

  if (!contiguous) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (matches(x, y)) {
          setPixel(out, width, height, x, y, fillColor);
        }
      }
    }
    return out;
  }

  const visited = new Uint8Array(width * height);
  const queueX = new Int32Array(width * height);
  const queueY = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  queueX[tail] = sx;
  queueY[tail] = sy;
  tail++;
  visited[sy * width + sx] = 1;

  while (head < tail) {
    const cx = queueX[head];
    const cy = queueY[head];
    head++;

    setPixel(out, width, height, cx, cy, fillColor);

    const neighbors = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1]
    ];

    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const vIdx = ny * width + nx;
      if (visited[vIdx]) continue;
      if (matches(nx, ny)) {
        visited[vIdx] = 1;
        queueX[tail] = nx;
        queueY[tail] = ny;
        tail++;
      }
    }
  }

  return out;
}

/**
 * Adds a 1px pixel-art outline around opaque pixels in the buffer
 */
export function applyPixelOutline(
  buf: Buffer,
  width: number,
  height: number,
  outlineHex: string,
  includeCorners = false
): Buffer {
  const out = Buffer.from(buf);
  const color = hexToRgba(outlineHex);
  const offsets = includeCorners
    ? [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ]
    : [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
      ];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (buf[idx + 3] > 0) continue; // Only fill transparent pixels bordering an opaque pixel
      let touchesOpaque = false;
      for (const [dx, dy] of offsets) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        if (buf[(ny * width + nx) * 4 + 3] > 16) {
          touchesOpaque = true;
          break;
        }
      }
      if (touchesOpaque) {
        out[idx] = color.r;
        out[idx + 1] = color.g;
        out[idx + 2] = color.b;
        out[idx + 3] = color.a;
      }
    }
  }
  return out;
}

export function applyHsbAdjustment(
  buf: Buffer,
  hueShiftDeg: number,
  satDelta: number,
  valDelta: number
): Buffer {
  const out = Buffer.from(buf);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    const hsv = rgbToHsv(out[i], out[i + 1], out[i + 2]);
    const rgb = hsvToRgb(
      (hsv.h + hueShiftDeg + 360) % 360,
      Math.max(0, Math.min(100, hsv.s + satDelta)),
      Math.max(0, Math.min(100, hsv.v + valDelta))
    );
    out[i] = rgb.r;
    out[i + 1] = rgb.g;
    out[i + 2] = rgb.b;
  }
  return out;
}

export function extractPaletteFromProject(project: SpriteProject, maxColors = 64): string[] {
  const seen = new Set<string>();
  const { width, height } = project;
  for (const cel of Object.values(project.cels)) {
    if (!cel.pixelsBase64) continue;
    const buf = base64ToBuffer(cel.pixelsBase64, width, height);
    for (let i = 0; i < buf.length; i += 4) {
      if (buf[i + 3] < 16) continue;
      const hex = rgbaToHex({ r: buf[i], g: buf[i + 1], b: buf[i + 2], a: 255 });
      seen.add(hex);
      if (seen.size >= maxColors) break;
    }
    if (seen.size >= maxColors) break;
  }
  return Array.from(seen).sort((a, b) => {
    const ca = hexToRgba(a);
    const cb = hexToRgba(b);
    const ha = rgbToHsv(ca.r, ca.g, ca.b);
    const hb = rgbToHsv(cb.r, cb.g, cb.b);
    return Math.round(ha.h / 30) - Math.round(hb.h / 30) || ha.v - hb.v;
  });
}

export const BUILT_IN_PALETTES: PalettePreset[] = [
  {
    id: 'tesela-32',
    name: 'Tesela Studio 32',
    author: 'Tesela Core',
    colors: [
      '#0B0D13', '#181C26', '#293040', '#414C63', '#637291', '#92A3C4', '#C7D4EB', '#F5F8FF',
      '#2B0F1C', '#59172A', '#8F2133', '#C9343E', '#F05B4F', '#FA8B60', '#F7C179', '#FFF0A8',
      '#1C2415', '#27451D', '#376E27', '#539E36', '#7ACC4B', '#A9E86B', '#0F242E', '#154459',
      '#1E6F8C', '#2B9EC2', '#4FD0EB', '#8FF2FF', '#30173D', '#58276E', '#893DA3', '#C464DB'
    ],
    ramps: [
      {
        id: 'ramp-steel',
        name: 'Acero Nocturno',
        colors: ['#0B0D13', '#181C26', '#293040', '#414C63', '#637291', '#92A3C4', '#C7D4EB', '#F5F8FF']
      },
      {
        id: 'ramp-ember',
        name: 'Ascua y Oro',
        colors: ['#2B0F1C', '#59172A', '#8F2133', '#C9343E', '#F05B4F', '#FA8B60', '#F7C179', '#FFF0A8']
      },
      {
        id: 'ramp-forest',
        name: 'Jade Esmeralda',
        colors: ['#1C2415', '#27451D', '#376E27', '#539E36', '#7ACC4B', '#A9E86B']
      },
      {
        id: 'ramp-azure',
        name: 'Cristal Cian',
        colors: ['#0F242E', '#154459', '#1E6F8C', '#2B9EC2', '#4FD0EB', '#8FF2FF']
      }
    ]
  },
  {
    id: 'retroboy-4',
    name: 'Consola Clásica DMG-4',
    author: 'Tesela Core',
    colors: ['#0F380F', '#306230', '#8BAC0F', '#9BBC0F'],
    ramps: [
      {
        id: 'ramp-dmg',
        name: 'Verde Matriz',
        colors: ['#0F380F', '#306230', '#8BAC0F', '#9BBC0F']
      }
    ]
  },
  {
    id: 'cyberneon-16',
    name: 'CyberNeon 16',
    author: 'Tesela Core',
    colors: [
      '#090714', '#16112E', '#291D54', '#463085', '#FF1E6E', '#FF5C8D', '#FF9EC4', '#FFF0F6',
      '#002B3D', '#005C7A', '#00A3C4', '#00F0FF', '#2D1A0E', '#754116', '#C97B22', '#FFD64D'
    ],
    ramps: [
      {
        id: 'ramp-neon-magenta',
        name: 'Pulso Magenta',
        colors: ['#090714', '#291D54', '#FF1E6E', '#FF5C8D', '#FF9EC4', '#FFF0F6']
      },
      {
        id: 'ramp-neon-cyan',
        name: 'Láser Cian',
        colors: ['#090714', '#002B3D', '#005C7A', '#00A3C4', '#00F0FF', '#FFF0F6']
      }
    ]
  },
  {
    id: 'pico-16',
    name: 'Micro-Arcade 16',
    author: 'Tesela Core',
    colors: [
      '#000000', '#1D2B53', '#7E2553', '#008751', '#AB5236', '#5F574F', '#C2C3C7', '#FFF1E8',
      '#FF004D', '#FFA300', '#FFEC27', '#00E436', '#29ADFF', '#83769C', '#FF77A8', '#FFCCAA'
    ],
    ramps: [
      {
        id: 'ramp-arcade-warm',
        name: 'Cálido Arcade',
        colors: ['#000000', '#7E2553', '#FF004D', '#FFA300', '#FFEC27', '#FFF1E8']
      }
    ]
  },
  {
    id: 'tierra-24',
    name: 'Tierra & Fantasía 24',
    author: 'Tesela Core',
    colors: [
      '#141013', '#2B2129', '#453442', '#664E61', '#8F7087', '#C2A3B8', '#EDE1E8', '#FFFFFF',
      '#2E1C14', '#4F3020', '#7A4B31', '#A86D48', '#D1996E', '#F0C79F', '#1B2E28', '#294A3E',
      '#3E705B', '#5C9C7E', '#88C9A6', '#BCE8CE', '#3D1924', '#6E2737', '#A83E4E', '#E06C75'
    ],
    ramps: [
      {
        id: 'ramp-earth',
        name: 'Tierra Antigua',
        colors: ['#141013', '#2E1C14', '#4F3020', '#7A4B31', '#A86D48', '#D1996E', '#F0C79F']
      }
    ]
  }
];

function paintRect(buf: Buffer, w: number, h: number, rx: number, ry: number, rw: number, rh: number, hex: string): void {
  const c = hexToRgba(hex);
  for (let y = ry; y < ry + rh; y++) {
    for (let x = rx; x < rx + rw; x++) {
      setPixel(buf, w, h, x, y, c);
    }
  }
}

function paintPixelMap(
  buf: Buffer,
  w: number,
  h: number,
  offsetX: number,
  offsetY: number,
  rows: string[],
  colorMap: Record<string, string>
): void {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ' || !colorMap[ch]) continue;
      setPixel(buf, w, h, offsetX + c, offsetY + r, hexToRgba(colorMap[ch]));
    }
  }
}

/**
 * Creates a rich starter animated pixel-art project ("Guardián de Tesela")
 * with 3 layers, 6 animation frames, and 3 animation tags (Reposo, Carrera, Corte Solar)
 */
export function createStarterAnimatedKnightProject(): SpriteProject {
  const width = 32;
  const height = 32;
  const now = new Date().toISOString();
  const palettePreset = BUILT_IN_PALETTES[0];

  const layers: SpriteLayer[] = [
    {
      id: 'layer-shadow',
      name: 'Sombra & Suelo',
      visible: true,
      locked: false,
      continuous: true,
      opacity: 220,
      blendMode: 'normal'
    },
    {
      id: 'layer-body',
      name: 'Guardián (Armadura)',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'normal'
    },
    {
      id: 'layer-sword',
      name: 'Hoja Solar & FX',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'normal'
    }
  ];

  const frames: SpriteFrame[] = [
    { id: 'frame-1', durationMs: 140 },
    { id: 'frame-2', durationMs: 140 },
    { id: 'frame-3', durationMs: 110 },
    { id: 'frame-4', durationMs: 110 },
    { id: 'frame-5', durationMs: 90 },
    { id: 'frame-6', durationMs: 160 }
  ];

  const tags: AnimationTag[] = [
    {
      id: 'tag-idle',
      name: 'Reposo',
      fromFrame: 0,
      toFrame: 1,
      direction: 'pingpong',
      color: '#38BDF8',
      repeat: 0
    },
    {
      id: 'tag-run',
      name: 'Paso',
      fromFrame: 2,
      toFrame: 3,
      direction: 'forward',
      color: '#10B981',
      repeat: 0
    },
    {
      id: 'tag-slash',
      name: 'Corte Solar',
      fromFrame: 4,
      toFrame: 5,
      direction: 'forward',
      color: '#F59E0B',
      repeat: 0
    }
  ];

  const colorMap: Record<string, string> = {
    'K': '#0B0D13', // Dark outline
    'D': '#293040', // Dark steel
    'M': '#414C63', // Mid steel
    'L': '#92A3C4', // Light steel
    'W': '#F5F8FF', // Highlight white
    'R': '#8F2133', // Cape dark red
    'C': '#C9343E', // Cape mid red
    'O': '#F05B4F', // Plume coral
    'G': '#F7C179', // Gold trim
    'Y': '#FFF0A8', // Bright gold / solar
    'B': '#2B9EC2', // Cyan visor
    'E': '#8FF2FF', // Bright cyan glow
    'S': '#181C26'  // Ground shadow
  };

  const baseKnightRows = [
    '......KKKK......',
    '.....KOOOOK.....',
    '....KOOOOOOK....',
    '....KDDDDDDK....',
    '...KDLLLLLLDK...',
    '...KDLWWWWLDK...',
    '...KDBEEEEBDK...',
    '...KDDDDDDDDK...',
    '....KKKKKKKK....',
    '..KKRGGGGGGMKK..',
    '.KRRCMLLLLMMDMK.',
    '.KRCCMLLLLWMDDK.',
    'KRRCCGGGGGGMDDK.',
    'KRCCCkMMMMkMDDK.',
    'KRRCCKDDDDKKDDK.',
    '.KKK.KDM.MDK.KK.',
    '.....KDM.MDK....',
    '.....KDD.DDK....',
    '....KGGK.KGGK...',
    '....KKKK.KKKK...'
  ];

  const cels: Record<string, SpriteCel> = {};

  frames.forEach((frame, idx) => {
    // 1. Shadow cel
    const shadowBuf = createEmptyBuffer(width, height);
    paintRect(shadowBuf, width, height, 9, 27, 14, 2, '#181C26');
    paintRect(shadowBuf, width, height, 11, 26, 10, 4, '#0B0D13');
    cels[celKey('layer-shadow', frame.id)] = {
      id: `cel-shadow-${idx + 1}`,
      layerId: 'layer-shadow',
      frameId: frame.id,
      linkedFrameId: idx > 0 ? frames[0].id : null,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(shadowBuf)
    };

    // 2. Body cel (bobbing & lunging depending on frame)
    const bodyBuf = createEmptyBuffer(width, height);
    const bobY = idx === 1 ? 9 : idx === 2 ? 7 : idx === 3 ? 8 : idx === 4 ? 8 : 8;
    const shiftX = idx === 4 ? 1 : idx === 5 ? 2 : 0;
    paintPixelMap(bodyBuf, width, height, 8 + shiftX, bobY, baseKnightRows, colorMap);

    cels[celKey('layer-body', frame.id)] = {
      id: `cel-body-${idx + 1}`,
      layerId: 'layer-body',
      frameId: frame.id,
      linkedFrameId: null,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(bodyBuf)
    };

    // 3. Sword & Solar Slash FX cel
    const swordBuf = createEmptyBuffer(width, height);
    if (idx <= 3) {
      // Held upright cyan/gold blade
      const sy = bobY + 3;
      paintRect(swordBuf, width, height, 23, sy - 6, 2, 10, '#8FF2FF');
      paintRect(swordBuf, width, height, 23, sy - 6, 1, 9, '#F5F8FF');
      paintRect(swordBuf, width, height, 21, sy + 4, 6, 2, '#F7C179');
      paintRect(swordBuf, width, height, 23, sy + 6, 2, 3, '#8F2133');
    } else if (idx === 4) {
      // Wind-up overhead glow
      paintRect(swordBuf, width, height, 10, 3, 14, 2, '#FFF0A8');
      paintRect(swordBuf, width, height, 12, 5, 10, 2, '#FA8B60');
      paintRect(swordBuf, width, height, 22, 4, 3, 4, '#F7C179');
    } else {
      // Full solar arc slash!
      const arcPoints = [
        [18, 4], [20, 4], [22, 5], [24, 6], [26, 8], [27, 10],
        [28, 12], [28, 14], [28, 16], [27, 18], [26, 20], [24, 22], [21, 24], [18, 25]
      ];
      for (const [ax, ay] of arcPoints) {
        paintRect(swordBuf, width, height, ax, ay, 3, 3, '#F05B4F');
        paintRect(swordBuf, width, height, ax - 1, ay, 2, 2, '#FFF0A8');
      }
      paintRect(swordBuf, width, height, 20, 15, 10, 2, '#F5F8FF');
    }

    cels[celKey('layer-sword', frame.id)] = {
      id: `cel-sword-${idx + 1}`,
      layerId: 'layer-sword',
      frameId: frame.id,
      linkedFrameId: null,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(swordBuf)
    };
  });

  return {
    schemaVersion: 1,
    id: 'proj-guardian-tesela',
    name: 'Guardián de Tesela',
    filePath: null,
    width,
    height,
    colorMode: 'rgba',
    pixelRatio: '1:1',
    tiledMode: 'none',
    backgroundColor: 'transparent',
    layers,
    frames,
    cels,
    tags,
    slices: [
      {
        id: 'slice-hitbox',
        name: 'Hitbox Cuerpo',
        color: '#10B981',
        x: 9,
        y: 8,
        w: 14,
        h: 20,
        pivotX: 16,
        pivotY: 27,
        nineSlice: null
      }
    ],
    palette: [...palettePreset.colors],
    ramps: [...palettePreset.ramps],
    symmetry: {
      horizontal: false,
      vertical: false,
      radial: false,
      axisX: width / 2,
      axisY: height / 2
    },
    grid: {
      showPixelGrid: true,
      showTileGrid: false,
      tileWidth: 16,
      tileHeight: 16,
      checkerSize: 4,
      checkerColorA: '#1E222D',
      checkerColorB: '#151821'
    },
    onionSkin: {
      enabled: false,
      prevFrames: 1,
      nextFrames: 1,
      maxOpacity: 0.38,
      tintModes: true,
      loopTag: true
    },
    createdAt: now,
    updatedAt: now
  };
}

export function createBlankProject(
  name: string,
  width: number,
  height: number,
  paletteId = 'tesela-32',
  backgroundColor = 'transparent'
): SpriteProject {
  const now = new Date().toISOString();
  const preset = BUILT_IN_PALETTES.find((p) => p.id === paletteId) || BUILT_IN_PALETTES[0];
  const layerId = `layer-${Date.now()}-1`;
  const frameId = `frame-${Date.now()}-1`;
  const emptyBuf = createEmptyBuffer(width, height);

  return {
    schemaVersion: 1,
    id: `proj-${Date.now()}`,
    name: name.trim() || 'Nuevo Sprite',
    filePath: null,
    width: Math.max(1, Math.min(1024, Math.round(width))),
    height: Math.max(1, Math.min(1024, Math.round(height))),
    colorMode: 'rgba',
    pixelRatio: '1:1',
    tiledMode: 'none',
    backgroundColor,
    layers: [
      {
        id: layerId,
        name: 'Capa 1',
        visible: true,
        locked: false,
        continuous: false,
        opacity: 255,
        blendMode: 'normal'
      }
    ],
    frames: [
      {
        id: frameId,
        durationMs: 100
      }
    ],
    cels: {
      [celKey(layerId, frameId)]: {
        id: `cel-${Date.now()}-1`,
        layerId,
        frameId,
        linkedFrameId: null,
        opacity: 255,
        offsetX: 0,
        offsetY: 0,
        pixelsBase64: bufferToBase64(emptyBuf)
      }
    },
    tags: [
      {
        id: 'tag-default',
        name: 'Principal',
        fromFrame: 0,
        toFrame: 0,
        direction: 'forward',
        color: '#38BDF8',
        repeat: 0
      }
    ],
    slices: [],
    palette: [...preset.colors],
    ramps: [...preset.ramps],
    symmetry: {
      horizontal: false,
      vertical: false,
      radial: false,
      axisX: Math.round(width) / 2,
      axisY: Math.round(height) / 2
    },
    grid: {
      showPixelGrid: true,
      showTileGrid: false,
      tileWidth: 16,
      tileHeight: 16,
      checkerSize: width <= 32 ? 2 : 4,
      checkerColorA: '#1E222D',
      checkerColorB: '#151821'
    },
    onionSkin: {
      enabled: false,
      prevFrames: 1,
      nextFrames: 1,
      maxOpacity: 0.35,
      tintModes: true,
      loopTag: true
    },
    createdAt: now,
    updatedAt: now
  };
}
