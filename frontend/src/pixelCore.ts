import {
  BlendMode,
  BrushShape,
  DitherMode,
  InkMode,
  PalettePreset,
  RgbaColor,
  SelectionBounds,
  SpriteCel,
  SpriteProject,
  SymmetryConfig,
  TiledMode
} from './types';

export function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function isValidHexColor(input: string): boolean {
  const clean = (input || '').trim();
  return /^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(clean);
}

export function normalizeHexColor(input: string, fallback = '#000000'): string {
  const clean = (input || '').replace(/^#/, '').trim();
  if (/^[0-9A-Fa-f]{3}$/.test(clean)) {
    return (
      '#' +
      clean[0] +
      clean[0] +
      clean[1] +
      clean[1] +
      clean[2] +
      clean[2]
    ).toUpperCase();
  }
  if (/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return ('#' + clean).toUpperCase();
  }
  if (/^[0-9A-Fa-f]{8}$/.test(clean)) {
    return ('#' + clean.slice(0, 6)).toUpperCase();
  }
  return fallback.toUpperCase();
}

export function hexToRgba(hex: string): RgbaColor {
  const clean = (hex || '#000000').replace(/^#/, '').trim();
  if (clean.toLowerCase() === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) || 0,
      g: parseInt(clean[1] + clean[1], 16) || 0,
      b: parseInt(clean[2] + clean[2], 16) || 0,
      a: 255
    };
  }
  if (clean.length === 6) {
    return {
      r: parseInt(clean.slice(0, 2), 16) || 0,
      g: parseInt(clean.slice(2, 4), 16) || 0,
      b: parseInt(clean.slice(4, 6), 16) || 0,
      a: 255
    };
  }
  if (clean.length === 8) {
    const a = parseInt(clean.slice(6, 8), 16);
    return {
      r: parseInt(clean.slice(0, 2), 16) || 0,
      g: parseInt(clean.slice(2, 4), 16) || 0,
      b: parseInt(clean.slice(4, 6), 16) || 0,
      a: Number.isNaN(a) ? 255 : a
    };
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

export function generateShadingRampClient(baseHex: string, steps = 7, hueShiftStrength = 18): string[] {
  const rgba = hexToRgba(baseHex);
  const baseHsv = rgbToHsv(rgba.r, rgba.g, rgba.b);
  const mid = Math.floor(steps / 2);
  const result: string[] = [];

  for (let i = 0; i < steps; i++) {
    const offset = i - mid;
    const norm = offset / Math.max(1, mid);
    let targetHue = baseHsv.h;
    if (norm < 0) {
      const diff = ((245 - baseHsv.h + 540) % 360) - 180;
      targetHue = (baseHsv.h + Math.sign(diff || 1) * Math.abs(norm) * hueShiftStrength + 360) % 360;
    } else if (norm > 0) {
      const diff = ((55 - baseHsv.h + 540) % 360) - 180;
      targetHue = (baseHsv.h + Math.sign(diff || 1) * Math.abs(norm) * hueShiftStrength + 360) % 360;
    }
    const v = Math.max(8, Math.min(98, baseHsv.v + norm * 38));
    const s =
      norm < 0
        ? Math.min(96, baseHsv.s + Math.abs(norm) * 14)
        : Math.max(10, baseHsv.s - norm * 26);

    const rgb = hsvToRgb(targetHue, s, v);
    result.push(rgbaToHex({ ...rgb, a: 255 }));
  }
  return result;
}

export function sortPaletteColors(colors: string[], mode: 'hue' | 'luminance' | 'warmth'): string[] {
  const unique = Array.from(new Set(colors.map((c) => normalizeHexColor(c))));
  return unique.sort((a, b) => {
    const ca = hexToRgba(a);
    const cb = hexToRgba(b);
    const ha = rgbToHsv(ca.r, ca.g, ca.b);
    const hb = rgbToHsv(cb.r, cb.g, cb.b);
    const lumA = 0.299 * ca.r + 0.587 * ca.g + 0.114 * ca.b;
    const lumB = 0.299 * cb.r + 0.587 * cb.g + 0.114 * cb.b;
    if (mode === 'luminance') {
      return lumA - lumB;
    }
    if (mode === 'warmth') {
      const warmA = ca.r * 1.2 + ca.g * 0.4 - ca.b;
      const warmB = cb.r * 1.2 + cb.g * 0.4 - cb.b;
      return warmB - warmA;
    }
    return Math.round(ha.h / 18) - Math.round(hb.h / 18) || lumA - lumB;
  });
}

export function bytesToBase64(bytes: Uint8ClampedArray): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string, width: number, height: number): Uint8ClampedArray {
  const expected = width * height * 4;
  const out = new Uint8ClampedArray(expected);
  if (!b64) return out;
  try {
    const bin = atob(b64);
    const len = Math.min(bin.length, expected);
    for (let i = 0; i < len; i++) {
      out[i] = bin.charCodeAt(i);
    }
  } catch {
    void 0;
  }
  return out;
}

export function celKey(layerId: string, frameId: string): string {
  return `${layerId}::${frameId}`;
}

export function resolveCelClient(project: SpriteProject, layerId: string, frameId: string): SpriteCel | null {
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

export function getEffectiveFrameId(project: SpriteProject, layerId: string, frameId: string): string {
  const cel = resolveCelClient(project, layerId, frameId);
  return cel ? cel.frameId : frameId;
}

export function blendChannelClient(dst: number, src: number, mode: BlendMode): number {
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

export function blendLayerOntoBuffer(
  out: Uint8ClampedArray,
  celBytes: Uint8ClampedArray,
  width: number,
  height: number,
  blendMode: BlendMode,
  totalOpacity: number,
  ox = 0,
  oy = 0,
  mask?:Uint8Array
): void {
  if (totalOpacity <= 0) return;
  for (let y = 0; y < height; y++) {
    const sy = y - oy;
    if (sy < 0 || sy >= height) continue;
    for (let x = 0; x < width; x++) {
      const sx = x - ox;
      if (sx < 0 || sx >= width) continue;
      const srcIdx = (sy * width + sx) * 4;
      const rawA = celBytes[srcIdx + 3];
      if (rawA === 0 || (mask&&!mask[srcIdx/4])) continue;

      const srcA = (rawA / 255) * totalOpacity;
      const dstIdx = (y * width + x) * 4;
      const dstA = out[dstIdx + 3] / 255;

      if (dstA <= 0 || (srcA===1&&blendMode==='normal')) {
        out[dstIdx] = celBytes[srcIdx];
        out[dstIdx + 1] = celBytes[srcIdx + 1];
        out[dstIdx + 2] = celBytes[srcIdx + 2];
        out[dstIdx + 3] = clampByte(srcA * 255);
      } else {
        const br = blendChannelClient(out[dstIdx], celBytes[srcIdx], blendMode);
        const bg = blendChannelClient(out[dstIdx + 1], celBytes[srcIdx + 1], blendMode);
        const bb = blendChannelClient(out[dstIdx + 2], celBytes[srcIdx + 2], blendMode);
        const outA = srcA + dstA * (1 - srcA);
        out[dstIdx] = clampByte((br * srcA + out[dstIdx] * dstA * (1 - srcA)) / outA);
        out[dstIdx + 1] = clampByte((bg * srcA + out[dstIdx + 1] * dstA * (1 - srcA)) / outA);
        out[dstIdx + 2] = clampByte((bb * srcA + out[dstIdx + 2] * dstA * (1 - srcA)) / outA);
        out[dstIdx + 3] = clampByte(outA * 255);
      }
    }
  }
}

// Private to the compositor. Drawing tools always receive independent mutable buffers.
const decoded = new Map<string, Uint8ClampedArray>();
let cachedBytes = 0;
function compositePixels(data: string, w: number, h: number) {
  const hit = decoded.get(data);
  if (hit && hit.length === w*h*4) {
    decoded.delete(data);
    decoded.set(data, hit);
    return hit;
  }
  const pixels = base64ToBytes(data, w, h);
  if (hit || pixels.length > 8*1024*1024) return pixels;
  decoded.set(data, pixels);
  cachedBytes += pixels.byteLength;
  while (decoded.size > 96 || cachedBytes > 24*1024*1024) {
    const oldest = decoded.keys().next().value!;
    cachedBytes -= decoded.get(oldest)!.byteLength;
    decoded.delete(oldest);
  }
  return pixels;
}

const masks=new Map<string,Uint8Array>()
export function decodedMask(key:string,size:number){
 const old=masks.get(key)
 if(old?.length===size)return old
 const bytes=new Uint8Array(size)
 try{const str=atob(key);for(let i=0;i<Math.min(size,str.length);i++)bytes[i]=str.charCodeAt(i)}catch{}
 if(masks.size>=8)masks.delete(masks.keys().next().value!)
 masks.set(key,bytes);return bytes
}
function remapMasks(p:SpriteProject,w:number,h:number,map:(x:number,y:number)=>[number,number]){
 return p.layers.map(l=>{
 if(!l.mask)return l
 const src=decodedMask(l.mask,p.width*p.height),out=new Uint8ClampedArray(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const [u,v]=map(x,y)
 if(u>=0&&v>=0&&u<p.width&&v<p.height)out[y*w+x]=src[v*p.width+u]
 }
 return {...l,mask:bytesToBase64(out)}
 })
}
export function compositeFrameClient(
  project: SpriteProject,
  frameIndex: number,
  overrideCel?: { layerId: string; frameId: string; bytes: Uint8ClampedArray }
): Uint8ClampedArray {
  const { width, height } = project;
  const out = new Uint8ClampedArray(width * height * 4);
  const frame = project.frames[Math.max(0, Math.min(project.frames.length - 1, frameIndex))];
  if (!frame) return out;

  if (project.backgroundColor && project.backgroundColor !== 'transparent') {
    const bg = hexToRgba(project.backgroundColor);
    for (let i = 0; i < width * height; i++) {
      out[i * 4] = bg.r;
      out[i * 4 + 1] = bg.g;
      out[i * 4 + 2] = bg.b;
      out[i * 4 + 3] = bg.a;
    }
  }

  for (const layer of project.layers) {
    if (!layer.visible) continue;
    const resolved = resolveCelClient(project, layer.id, frame.id);
    const effectiveFrameId = resolved ? resolved.frameId : frame.id;

    let celBytes: Uint8ClampedArray | null = null;
    let celOpacity = 255;
    let ox = 0;
    let oy = 0;

    if (
      overrideCel &&
      overrideCel.layerId === layer.id &&
      (overrideCel.frameId === frame.id || overrideCel.frameId === effectiveFrameId)
    ) {
      celBytes = overrideCel.bytes;
      if (resolved) {
        celOpacity = resolved.opacity;
        ox = Math.round(resolved.offsetX || 0);
        oy = Math.round(resolved.offsetY || 0);
      }
    } else if (resolved && resolved.pixelsBase64) {
      celBytes = compositePixels(resolved.pixelsBase64, width, height);
      celOpacity = resolved.opacity;
      ox = Math.round(resolved.offsetX || 0);
      oy = Math.round(resolved.offsetY || 0);
    }

    if (!celBytes) continue;
    const totalOpacity = (layer.opacity / 255) * (celOpacity / 255);
    blendLayerOntoBuffer(out, celBytes, width, height, layer.blendMode, totalOpacity, ox, oy,layer.mask?decodedMask(layer.mask,width*height):undefined);
  }

  return out;
}

const tips=new Map<string,Array<{dx:number,dy:number}>>()
export function getBrushFootprint(size:number,shape:BrushShape){
 const key=shape+Math.max(1,Math.min(32,Math.round(size)))
 let value=tips.get(key)
 if(!value){value=buildTip(size,shape);tips.set(key,value)}
 return value
}
function buildTip(size: number, shape: BrushShape): Array<{ dx: number; dy: number }> {
  const s = Math.max(1, Math.min(32, Math.round(size)));
  if (s === 1) return [{ dx: 0, dy: 0 }];
  const half = Math.floor(s / 2);
  const start = -half;
  const end = s % 2 === 0 ? half - 1 : half;
  const r = s / 2;
  const out: Array<{ dx: number; dy: number }> = [];

  for (let dy = start; dy <= end; dy++) {
    for (let dx = start; dx <= end; dx++) {
      const cx = dx + (s % 2 === 0 ? 0.5 : 0);
      const cy = dy + (s % 2 === 0 ? 0.5 : 0);
      if (shape === 'square') {
        out.push({ dx, dy });
      } else if (shape === 'circle') {
        if (cx * cx + cy * cy <= r * r + 0.15) {
          out.push({ dx, dy });
        }
      } else if (shape === 'diamond') {
        if (Math.abs(cx) + Math.abs(cy) <= r + 0.25) {
          out.push({ dx, dy });
        }
      } else if (shape === 'cross') {
        if (dx === 0 || dy === 0) {
          out.push({ dx, dy });
        }
      }
    }
  }
  return out;
}

export function wrapCoord(val: number, max: number, wrap: boolean): number | null {
  if (val >= 0 && val < max) return val;
  if (!wrap) return null;
  return ((val % max) + max) % max;
}

export function expandSymmetryPoints(
  x: number,
  y: number,
  width: number,
  height: number,
  symmetry: SymmetryConfig,
  tiledMode: TiledMode
): Array<{ x: number; y: number }> {
  const raw: Array<{ x: number; y: number }> = [{ x, y }];

  if (symmetry.horizontal) {
    const mirrorX = Math.round(2 * symmetry.axisX - 1 - x);
    raw.push({ x: mirrorX, y });
  }
  if (symmetry.vertical) {
    const current = [...raw];
    const mirrorY = Math.round(2 * symmetry.axisY - 1 - y);
    for (const pt of current) {
      raw.push({ x: pt.x, y: mirrorY });
    }
  }
  if (symmetry.radial) {
    const cx = symmetry.axisX - 0.5;
    const cy = symmetry.axisY - 0.5;
    const rdx = x - cx;
    const rdy = y - cy;
    raw.push(
      { x: Math.round(cx - rdy), y: Math.round(cy + rdx) },
      { x: Math.round(cx - rdx), y: Math.round(cy - rdy) },
      { x: Math.round(cx + rdy), y: Math.round(cy - rdx) }
    );
  }

  const wrapX = tiledMode === 'x' || tiledMode === 'both';
  const wrapY = tiledMode === 'y' || tiledMode === 'both';

  const unique = new Map<string, { x: number; y: number }>();
  for (const pt of raw) {
    const wx = wrapCoord(pt.x, width, wrapX);
    const wy = wrapCoord(pt.y, height, wrapY);
    if (wx === null || wy === null) continue;
    unique.set(`${wx},${wy}`, { x: wx, y: wy });
  }
  return Array.from(unique.values());
}

export function stampBrushOnBuffer(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  centerX: number,
  centerY: number,
  params: {
    color: RgbaColor;
    secondaryColor: RgbaColor;
    footprint?:Array<{dx:number,dy:number}>;
    brushSize: number;
    brushShape: BrushShape;
    inkMode: InkMode;
    isRightButton: boolean;
    isEraser?: boolean;
    rampColors: string[];
    symmetry: SymmetryConfig;
    tiledMode: TiledMode;
    selectionBounds?: SelectionBounds | null;
  }
): void {
  const footprint = params.footprint ?? getBrushFootprint(params.brushSize, params.brushShape);
  const symmetryCenters = expandSymmetryPoints(
    centerX,
    centerY,
    width,
    height,
    params.symmetry,
    params.tiledMode
  );

  const wrapX = params.tiledMode === 'x' || params.tiledMode === 'both';
  const wrapY = params.tiledMode === 'y' || params.tiledMode === 'both';

  for (const sc of symmetryCenters) {
    if (params.inkMode === 'jumble' && !params.isEraser) {
      const validPts: Array<{ x: number; y: number }> = [];
      for (const fp of footprint) {
        const px = wrapCoord(sc.x + fp.dx, width, wrapX);
        const py = wrapCoord(sc.y + fp.dy, height, wrapY);
        if (px !== null && py !== null) {
          if (params.selectionBounds) {
            const sb = params.selectionBounds;
            if (sb.mask && !sb.mask[py*width+px] || px < sb.x || py < sb.y || px >= sb.x + sb.w || py >= sb.y + sb.h) continue;
          }
          validPts.push({ x: px, y: py });
        }
      }
      if (validPts.length > 1) {
        const a = validPts[Math.floor(Math.random() * validPts.length)];
        const b = validPts[Math.floor(Math.random() * validPts.length)];
        const idxA = (a.y * width + a.x) * 4;
        const idxB = (b.y * width + b.x) * 4;
        for (let k = 0; k < 4; k++) {
          const tmp = bytes[idxA + k];
          bytes[idxA + k] = bytes[idxB + k];
          bytes[idxB + k] = tmp;
        }
      }
      continue;
    }

    for (const fp of footprint) {
      const px = wrapCoord(sc.x + fp.dx, width, wrapX);
      const py = wrapCoord(sc.y + fp.dy, height, wrapY);
      if (px === null || py === null) continue;

      if (params.selectionBounds) {
        const sb = params.selectionBounds;
        if (sb.mask && !sb.mask[py*width+px] || px < sb.x || py < sb.y || px >= sb.x + sb.w || py >= sb.y + sb.h) {
          continue;
        }
      }

      const idx = (py * width + px) * 4;

      if (params.isEraser) {
        bytes[idx] = 0;
        bytes[idx + 1] = 0;
        bytes[idx + 2] = 0;
        bytes[idx + 3] = 0;
        continue;
      }

      if (params.inkMode === 'alphaLock' && bytes[idx + 3] === 0) {
        continue;
      }

      if (params.inkMode === 'replaceColor') {
        const target = params.secondaryColor;
        if (
          Math.abs(bytes[idx] - target.r) > 4 ||
          Math.abs(bytes[idx + 1] - target.g) > 4 ||
          Math.abs(bytes[idx + 2] - target.b) > 4 ||
          bytes[idx + 3] === 0
        ) {
          continue;
        }
      }

      if (params.inkMode === 'shading' && params.rampColors.length >= 2) {
        if (bytes[idx + 3] === 0) continue;
        const curR = bytes[idx];
        const curG = bytes[idx + 1];
        const curB = bytes[idx + 2];

        let bestIdx = 0;
        let bestDist = Infinity;
        const parsedRamp = params.rampColors.map((h) => hexToRgba(h));
        for (let rIdx = 0; rIdx < parsedRamp.length; rIdx++) {
          const rc = parsedRamp[rIdx];
          const d = (curR - rc.r) ** 2 + (curG - rc.g) ** 2 + (curB - rc.b) ** 2;
          if (d < bestDist) {
            bestDist = d;
            bestIdx = rIdx;
          }
        }
        const nextIdx = params.isRightButton
          ? Math.max(0, bestIdx - 1)
          : Math.min(parsedRamp.length - 1, bestIdx + 1);
        const shaded = parsedRamp[nextIdx];
        bytes[idx] = shaded.r;
        bytes[idx + 1] = shaded.g;
        bytes[idx + 2] = shaded.b;
        continue;
      }

      const drawColor = params.isRightButton ? params.secondaryColor : params.color;
      bytes[idx] = drawColor.r;
      bytes[idx + 1] = drawColor.g;
      bytes[idx + 2] = drawColor.b;
      bytes[idx + 3] = drawColor.a;
    }
  }
}

export function filterPixelPerfectStroke(
  pts: Array<{ x: number; y: number }>
): Array<{ x: number; y: number }> {
  if (pts.length < 3) return pts;
  const out: Array<{ x: number; y: number }> = [pts[0]];
  let i = 1;
  while (i < pts.length - 1) {
    const prev = out[out.length - 1];
    const curr = pts[i];
    const next = pts[i + 1];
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
  if (i === pts.length - 1) {
    out.push(pts[pts.length - 1]);
  }
  return out;
}

export function getBresenhamLine(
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

export function getRectanglePoints(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  filled: boolean
): Array<{ x: number; y: number }> {
  const minX = Math.min(Math.round(x0), Math.round(x1));
  const maxX = Math.max(Math.round(x0), Math.round(x1));
  const minY = Math.min(Math.round(y0), Math.round(y1));
  const maxY = Math.max(Math.round(y0), Math.round(y1));
  const pts: Array<{ x: number; y: number }> = [];

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (filled || y === minY || y === maxY || x === minX || x === maxX) {
        pts.push({ x, y });
      }
    }
  }
  return pts;
}

export function getEllipsePoints(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  filled: boolean
): Array<{ x: number; y: number }> {
  const minX = Math.min(Math.round(x0), Math.round(x1));
  const maxX = Math.max(Math.round(x0), Math.round(x1));
  const minY = Math.min(Math.round(y0), Math.round(y1));
  const maxY = Math.max(Math.round(y0), Math.round(y1));

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const rx = Math.max(0.5, (maxX - minX) / 2);
  const ry = Math.max(0.5, (maxY - minY) / 2);

  const pts: Array<{ x: number; y: number }> = [];
  const inside = (x: number, y: number): boolean => {
    const nx = (x - cx) / (rx + 0.35);
    const ny = (y - cy) / (ry + 0.35);
    return nx * nx + ny * ny <= 1;
  };

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (!inside(x, y)) continue;
      if (filled) {
        pts.push({ x, y });
      } else {
        if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) {
          pts.push({ x, y });
        }
      }
    }
  }
  return pts;
}

export function ditherThresholdClient(x: number, y: number, mode: DitherMode): number {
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
      return -1;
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

export function renderDitherGradientOnBuffer(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colorA: RgbaColor,
  colorB: RgbaColor,
  ditherMode: DitherMode,
  radial = false,
  selectionBounds?: SelectionBounds | null
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = Math.max(1, dx * dx + dy * dy);
  const len = Math.sqrt(lenSq);

  const minX = selectionBounds ? Math.max(0, selectionBounds.x) : 0;
  const minY = selectionBounds ? Math.max(0, selectionBounds.y) : 0;
  const maxX = selectionBounds ? Math.min(width, selectionBounds.x + selectionBounds.w) : width;
  const maxY = selectionBounds ? Math.min(height, selectionBounds.y + selectionBounds.h) : height;

  for (let y = minY; y < maxY; y++) {
    for (let x = minX; x < maxX; x++) {
      if (selectionBounds?.mask && !selectionBounds.mask[y*width+x]) continue;
      let t = 0;
      if (radial) {
        const dist = Math.hypot(x - x0, y - y0);
        t = Math.max(0, Math.min(1, dist / len));
      } else {
        t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / lenSq));
      }

      const idx = (y * width + x) * 4;
      const threshold = ditherThresholdClient(x, y, ditherMode);

      if (threshold < 0) {
        bytes[idx] = clampByte(colorA.r * (1 - t) + colorB.r * t);
        bytes[idx + 1] = clampByte(colorA.g * (1 - t) + colorB.g * t);
        bytes[idx + 2] = clampByte(colorA.b * (1 - t) + colorB.b * t);
        bytes[idx + 3] = clampByte(colorA.a * (1 - t) + colorB.a * t);
      } else {
        const pickB = t > threshold;
        const c = pickB ? colorB : colorA;
        bytes[idx] = c.r;
        bytes[idx + 1] = c.g;
        bytes[idx + 2] = c.b;
        bytes[idx + 3] = c.a;
      }
    }
  }
}

export function floodFillClient(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  fillColor: RgbaColor,
  tolerance = 0,
  contiguous = true,
  ditherMode: DitherMode = 'none',
  secondaryColor?: RgbaColor,
  options?: {
    sampleBuffer?: Uint8ClampedArray;
    selectionBounds?: SelectionBounds | null;
    eightConnected?: boolean;
    alphaLock?: boolean;
  }
): number {
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return 0;

  const sb = options?.selectionBounds;
  if (sb?.mask && !sb.mask[sy*width+sx] || sb && (sx < sb.x || sy < sb.y || sx >= sb.x + sb.w || sy >= sb.y + sb.h)) {
    return 0;
  }

  const minX = sb ? Math.max(0, sb.x) : 0;
  const minY = sb ? Math.max(0, sb.y) : 0;
  const maxX = sb ? Math.min(width - 1, sb.x + sb.w - 1) : width - 1;
  const maxY = sb ? Math.min(height - 1, sb.y + sb.h - 1) : height - 1;

  const refBuf = new Uint8ClampedArray(options?.sampleBuffer || bytes);
  const sIdx = (sy * width + sx) * 4;
  const tr = refBuf[sIdx];
  const tg = refBuf[sIdx + 1];
  const tb = refBuf[sIdx + 2];
  const ta = refBuf[sIdx + 3];

  const matches = (x: number, y: number): boolean => {
    if (sb?.mask && !sb.mask[y*width+x]) return false;
    const idx = (y * width + x) * 4;
    const pr = refBuf[idx];
    const pg = refBuf[idx + 1];
    const pb = refBuf[idx + 2];
    const pa = refBuf[idx + 3];
    if (ta === 0 && pa === 0) return true;
    return (
      Math.max(
        Math.abs(pr - tr),
        Math.abs(pg - tg),
        Math.abs(pb - tb),
        Math.abs(pa - ta)
      ) <= tolerance
    );
  };

  let filledCount = 0;
  const paintCell = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (options?.alphaLock && bytes[idx + 3] === 0) return;
    let c = fillColor;
    if (ditherMode !== 'none' && secondaryColor) {
      const th = ditherThresholdClient(x, y, ditherMode);
      c = th >= 0.5 ? fillColor : secondaryColor;
    }
    bytes[idx] = c.r;
    bytes[idx + 1] = c.g;
    bytes[idx + 2] = c.b;
    bytes[idx + 3] = c.a;
    filledCount++;
  };

  if (!contiguous) {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (matches(x, y)) {
          paintCell(x, y);
        }
      }
    }
    return filledCount;
  }

  const visited = new Uint8Array(width * height);
  const qx = new Int32Array(width * height);
  const qy = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  qx[tail] = sx;
  qy[tail] = sy;
  tail++;
  visited[sy * width + sx] = 1;

  const neighborOffsets = options?.eightConnected
    ? [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1]
      ]
    : [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ];

  while (head < tail) {
    const cx = qx[head];
    const cy = qy[head];
    head++;
    paintCell(cx, cy);

    for (const [ox, oy] of neighborOffsets) {
      const nx = cx + ox;
      const ny = cy + oy;
      if (nx < minX || ny < minY || nx > maxX || ny > maxY) continue;
      const vIdx = ny * width + nx;
      if (visited[vIdx]) continue;
      if (matches(nx, ny)) {
        visited[vIdx] = 1;
        qx[tail] = nx;
        qy[tail] = ny;
        tail++;
      }
    }
  }

  return filledCount;
}

export function computeMagicWandBounds(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  tolerance = 0
): SelectionBounds | null {
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return null;

  const sIdx = (sy * width + sx) * 4;
  const tr = bytes[sIdx];
  const tg = bytes[sIdx + 1];
  const tb = bytes[sIdx + 2];
  const ta = bytes[sIdx + 3];

  const matches = (x: number, y: number): boolean => {
    const idx = (y * width + x) * 4;
    if (ta === 0 && bytes[idx + 3] === 0) return true;
    return (
      Math.max(
        Math.abs(bytes[idx] - tr),
        Math.abs(bytes[idx + 1] - tg),
        Math.abs(bytes[idx + 2] - tb),
        Math.abs(bytes[idx + 3] - ta)
      ) <= tolerance
    );
  };

  const visited = new Uint8Array(width * height);
  const qx = new Int32Array(width * height);
  const qy = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  qx[tail] = sx;
  qy[tail] = sy;
  tail++;
  visited[sy * width + sx] = 1;

  let minX = sx;
  let maxX = sx;
  let minY = sy;
  let maxY = sy;

  while (head < tail) {
    const cx = qx[head];
    const cy = qy[head];
    head++;

    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;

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
        qx[tail] = nx;
        qy[tail] = ny;
        tail++;
      }
    }
  }

  return {
    mask: visited,
    x: minX,
    y: minY,
    w: maxX - minX + 1,
    h: maxY - minY + 1
  };
}

export function flipBufferHorizontalClient(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  bounds?: SelectionBounds | null
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  const rx = bounds ? Math.max(0, bounds.x) : 0;
  const ry = bounds ? Math.max(0, bounds.y) : 0;
  const rw = bounds ? Math.min(width - rx, bounds.w) : width;
  const rh = bounds ? Math.min(height - ry, bounds.h) : height;

  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const src = ((ry + y) * width + (rx + x)) * 4;
      const dst = ((ry + y) * width + (rx + (rw - 1 - x))) * 4;
      if(bounds?.mask&&(!bounds.mask[src/4]||!bounds.mask[dst/4]))continue
      out[dst] = bytes[src];
      out[dst + 1] = bytes[src + 1];
      out[dst + 2] = bytes[src + 2];
      out[dst + 3] = bytes[src + 3];
    }
  }
  return out;
}

export function flipBufferVerticalClient(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  bounds?: SelectionBounds | null
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  const rx = bounds ? Math.max(0, bounds.x) : 0;
  const ry = bounds ? Math.max(0, bounds.y) : 0;
  const rw = bounds ? Math.min(width - rx, bounds.w) : width;
  const rh = bounds ? Math.min(height - ry, bounds.h) : height;

  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const src = ((ry + y) * width + (rx + x)) * 4;
      const dst = ((ry + (rh - 1 - y)) * width + (rx + x)) * 4;
      if(bounds?.mask&&(!bounds.mask[src/4]||!bounds.mask[dst/4]))continue
      out[dst] = bytes[src];
      out[dst + 1] = bytes[src + 1];
      out[dst + 2] = bytes[src + 2];
      out[dst + 3] = bytes[src + 3];
    }
  }
  return out;
}

export function rotateBuffer90Client(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  clockwise = true
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes.length);
  if (width === height) {

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const nx = clockwise ? height - 1 - y : y;
        const ny = clockwise ? x : width - 1 - x;
        const src = (y * width + x) * 4;
        const dst = (ny * width + nx) * 4;
        out[dst] = bytes[src];
        out[dst + 1] = bytes[src + 1];
        out[dst + 2] = bytes[src + 2];
        out[dst + 3] = bytes[src + 3];
      }
    }
    return out;
  }

  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const sx = Math.round(clockwise ? cx + dy : cx - dy);
      const sy = Math.round(clockwise ? cy - dx : cy + dx);
      if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
      const src = (sy * width + sx) * 4;
      const dst = (y * width + x) * 4;
      out[dst] = bytes[src];
      out[dst + 1] = bytes[src + 1];
      out[dst + 2] = bytes[src + 2];
      out[dst + 3] = bytes[src + 3];
    }
  }
  return out;
}

export function shiftBufferWrapClient(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  dx: number,
  dy: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = (((x + dx) % width) + width) % width;
      const ny = (((y + dy) % height) + height) % height;
      const src = (y * width + x) * 4;
      const dst = (ny * width + nx) * 4;
      out[dst] = bytes[src];
      out[dst + 1] = bytes[src + 1];
      out[dst + 2] = bytes[src + 2];
      out[dst + 3] = bytes[src + 3];
    }
  }
  return out;
}

export function centerBufferContentClient(
  bytes: Uint8ClampedArray,
  width: number,
  height: number
): Uint8ClampedArray {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (bytes[(y * width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return bytes;

  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;
  const targetX = Math.floor((width - contentW) / 2);
  const targetY = Math.floor((height - contentH) / 2);
  const dx = targetX - minX;
  const dy = targetY - minY;
  if (dx === 0 && dy === 0) return bytes;

  const out = new Uint8ClampedArray(bytes.length);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const src = (y * width + x) * 4;
      const dst = (ny * width + nx) * 4;
      out[dst] = bytes[src];
      out[dst + 1] = bytes[src + 1];
      out[dst + 2] = bytes[src + 2];
      out[dst + 3] = bytes[src + 3];
    }
  }
  return out;
}

export function applyOutlineClient(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  outlineHex: string,
  includeCorners = false
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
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
      if (bytes[idx + 3] > 0) continue;
      for (const [ox, oy] of offsets) {
        const nx = x + ox;
        const ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        if (bytes[(ny * width + nx) * 4 + 3] > 16) {
          out[idx] = color.r;
          out[idx + 1] = color.g;
          out[idx + 2] = color.b;
          out[idx + 3] = color.a;
          break;
        }
      }
    }
  }
  return out;
}

export function applyDropShadowClient(
  bytes: Uint8ClampedArray,
  width: number,
  height: number,
  offsetX: number,
  offsetY: number,
  shadowHex: string,
  shadowOpacity = 180
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  const c = hexToRgba(shadowHex);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (bytes[idx + 3] > 0) continue;
      const sx = x - offsetX;
      const sy = y - offsetY;
      if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
      if (bytes[(sy * width + sx) * 4 + 3] > 16) {
        out[idx] = c.r;
        out[idx + 1] = c.g;
        out[idx + 2] = c.b;
        out[idx + 3] = clampByte(shadowOpacity);
      }
    }
  }
  return out;
}

export function applyHsbClient(
  bytes: Uint8ClampedArray,
  hueShift: number,
  satDelta: number,
  valDelta: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    const hsv = rgbToHsv(out[i], out[i + 1], out[i + 2]);
    const rgb = hsvToRgb(
      (hsv.h + hueShift + 360) % 360,
      Math.max(0, Math.min(100, hsv.s + satDelta)),
      Math.max(0, Math.min(100, hsv.v + valDelta))
    );
    out[i] = rgb.r;
    out[i + 1] = rgb.g;
    out[i + 2] = rgb.b;
  }
  return out;
}

export function applyInvertClient(bytes: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    out[i] = 255 - out[i];
    out[i + 1] = 255 - out[i + 1];
    out[i + 2] = 255 - out[i + 2];
  }
  return out;
}

export function applyGrayscaleClient(bytes: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    const lum = clampByte(out[i] * 0.299 + out[i + 1] * 0.587 + out[i + 2] * 0.114);
    out[i] = lum;
    out[i + 1] = lum;
    out[i + 2] = lum;
  }
  return out;
}

export function scaleProjectNearestClient(
  project: SpriteProject,
  newWidth: number,
  newHeight: number
): SpriteProject {
  const nw = Math.max(1, Math.min(1024, Math.round(newWidth)));
  const nh = Math.max(1, Math.min(1024, Math.round(newHeight)));
  const oldW = project.width;
  const oldH = project.height;

  const newCels: Record<string, SpriteCel> = {};
  for (const [key, cel] of Object.entries(project.cels)) {
    if (!cel.pixelsBase64) {
      newCels[key] = { ...cel };
      continue;
    }
    const src = base64ToBytes(cel.pixelsBase64, oldW, oldH);
    const dst = new Uint8ClampedArray(nw * nh * 4);
    for (let y = 0; y < nh; y++) {
      const sy = Math.min(oldH - 1, Math.floor((y * oldH) / nh));
      for (let x = 0; x < nw; x++) {
        const sx = Math.min(oldW - 1, Math.floor((x * oldW) / nw));
        const sIdx = (sy * oldW + sx) * 4;
        const dIdx = (y * nw + x) * 4;
        dst[dIdx] = src[sIdx];
        dst[dIdx + 1] = src[sIdx + 1];
        dst[dIdx + 2] = src[sIdx + 2];
        dst[dIdx + 3] = src[sIdx + 3];
      }
    }
    newCels[key] = {
      ...cel,
      pixelsBase64: bytesToBase64(dst)
    };
  }

  return {
    ...project,
    layers:remapMasks(project,nw,nh,(x,y)=>[Math.floor(x*oldW/nw),Math.floor(y*oldH/nh)]),
    width: nw,
    height: nh,
    cels: newCels,
    symmetry: {
      ...project.symmetry,
      axisX: nw / 2,
      axisY: nh / 2
    },
    updatedAt: new Date().toISOString()
  };
}

export function resizeProjectCanvasClient(
  project: SpriteProject,
  newWidth: number,
  newHeight: number,
  anchorX: -1 | 0 | 1,
  anchorY: -1 | 0 | 1
): SpriteProject {
  const nw = Math.max(1, Math.min(1024, Math.round(newWidth)));
  const nh = Math.max(1, Math.min(1024, Math.round(newHeight)));
  const oldW = project.width;
  const oldH = project.height;

  const shiftX =
    anchorX === -1 ? 0 : anchorX === 0 ? Math.floor((nw - oldW) / 2) : nw - oldW;
  const shiftY =
    anchorY === -1 ? 0 : anchorY === 0 ? Math.floor((nh - oldH) / 2) : nh - oldH;

  const newCels: Record<string, SpriteCel> = {};
  for (const [key, cel] of Object.entries(project.cels)) {
    if (!cel.pixelsBase64) {
      newCels[key] = { ...cel };
      continue;
    }
    const src = base64ToBytes(cel.pixelsBase64, oldW, oldH);
    const dst = new Uint8ClampedArray(nw * nh * 4);
    for (let y = 0; y < oldH; y++) {
      const ny = y + shiftY;
      if (ny < 0 || ny >= nh) continue;
      for (let x = 0; x < oldW; x++) {
        const nx = x + shiftX;
        if (nx < 0 || nx >= nw) continue;
        const sIdx = (y * oldW + x) * 4;
        const dIdx = (ny * nw + nx) * 4;
        dst[dIdx] = src[sIdx];
        dst[dIdx + 1] = src[sIdx + 1];
        dst[dIdx + 2] = src[sIdx + 2];
        dst[dIdx + 3] = src[sIdx + 3];
      }
    }
    newCels[key] = {
      ...cel,
      pixelsBase64: bytesToBase64(dst)
    };
  }

  return {
    ...project,
    layers:remapMasks(project,nw,nh,(x,y)=>[x-shiftX,y-shiftY]),
    width: nw,
    height: nh,
    cels: newCels,
    symmetry: {
      ...project.symmetry,
      axisX: nw / 2,
      axisY: nh / 2
    },
    updatedAt: new Date().toISOString()
  };
}

export function cropProjectToBoundsClient(
  project: SpriteProject,
  bounds: SelectionBounds
): SpriteProject {
  const bx = Math.max(0, Math.min(project.width - 1, bounds.x));
  const by = Math.max(0, Math.min(project.height - 1, bounds.y));
  const bw = Math.max(1, Math.min(project.width - bx, bounds.w));
  const bh = Math.max(1, Math.min(project.height - by, bounds.h));

  const oldW = project.width;
  const oldH = project.height;
  const newCels: Record<string, SpriteCel> = {};

  for (const [key, cel] of Object.entries(project.cels)) {
    if (!cel.pixelsBase64) {
      newCels[key] = { ...cel };
      continue;
    }
    const src = base64ToBytes(cel.pixelsBase64, oldW, oldH);
    const dst = new Uint8ClampedArray(bw * bh * 4);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const sIdx = ((by + y) * oldW + (bx + x)) * 4;
        const dIdx = (y * bw + x) * 4;
        dst[dIdx] = src[sIdx];
        dst[dIdx + 1] = src[sIdx + 1];
        dst[dIdx + 2] = src[sIdx + 2];
        dst[dIdx + 3] = src[sIdx + 3];
      }
    }
    newCels[key] = {
      ...cel,
      pixelsBase64: bytesToBase64(dst)
    };
  }

  return {
    ...project,
    layers:remapMasks(project,bw,bh,(x,y)=>[x+bx,y+by]),
    width: bw,
    height: bh,
    cels: newCels,
    symmetry: {
      ...project.symmetry,
      axisX: bw / 2,
      axisY: bh / 2
    },
    updatedAt: new Date().toISOString()
  };
}

export const BUILT_IN_PALETTES: PalettePreset[] = [
  {
    id: 'tesela-32',
    name: 'Estudio 32',
    author: 'Estudio',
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
    author: 'Estudio',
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
    author: 'Estudio',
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
    author: 'Estudio',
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
    author: 'Estudio',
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

export function createBlankProjectClient(
  name = 'Nuevo Sprite',
  width = 32,
  height = 32,
  paletteId = 'tesela-32',
  backgroundColor = 'transparent'
): SpriteProject {
  const now = new Date().toISOString();
  const preset = BUILT_IN_PALETTES.find((p) => p.id === paletteId) || BUILT_IN_PALETTES[0];
  const layerId = `layer-${Date.now()}-1`;
  const frameId = `frame-${Date.now()}-1`;
  const empty = new Uint8ClampedArray(width * height * 4);

  return {
    schemaVersion: 1,
    id: `proj-${Date.now()}`,
    name,
    filePath: null,
    width,
    height,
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
    frames: [{ id: frameId, durationMs: 100 }],
    cels: {
      [celKey(layerId, frameId)]: {
        id: `cel-${Date.now()}-1`,
        layerId,
        frameId,
        linkedFrameId: null,
        opacity: 255,
        offsetX: 0,
        offsetY: 0,
        pixelsBase64: bytesToBase64(empty)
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
      maxOpacity: 0.35,
      tintModes: true,
      loopTag: true
    },
    createdAt: now,
    updatedAt: now
  };
}

export function createStarterProjectClient(): SpriteProject {
  return createBlankProjectClient('Guardián del bosque', 32, 32);
}

export function autoTrimProjectClient(project: SpriteProject): SpriteProject {
  const { width, height, frames } = project;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let fIdx = 0; fIdx < frames.length; fIdx++) {
    const comp = compositeFrameClient(project, fIdx);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (comp[(y * width + x) * 4 + 3] > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return project;
  }

  return cropProjectToBoundsClient(project, {
    x: minX,
    y: minY,
    w: maxX - minX + 1,
    h: maxY - minY + 1
  });
}

export function applyPosterizeClient(
  bytes: Uint8ClampedArray,
  levels = 4
): Uint8ClampedArray {
  const safeLevels = Math.max(2, Math.min(32, Math.round(levels)));
  const step = 255 / (safeLevels - 1);
  const out = new Uint8ClampedArray(bytes);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    out[i] = clampByte(Math.round(Math.round(out[i] / step) * step));
    out[i + 1] = clampByte(Math.round(Math.round(out[i + 1] / step) * step));
    out[i + 2] = clampByte(Math.round(Math.round(out[i + 2] / step) * step));
  }
  return out;
}

export function applyBrightnessContrastClient(
  bytes: Uint8ClampedArray,
  brightness = 0,
  contrast = 0
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  const bDelta = (brightness / 100) * 255;
  const cFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    out[i] = clampByte(cFactor * (out[i] + bDelta - 128) + 128);
    out[i + 1] = clampByte(cFactor * (out[i + 1] + bDelta - 128) + 128);
    out[i + 2] = clampByte(cFactor * (out[i + 2] + bDelta - 128) + 128);
  }
  return out;
}

export function replaceColorBufferClient(
  bytes: Uint8ClampedArray,
  fromHex: string,
  toHex: string,
  tolerance = 8
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  const src = hexToRgba(fromHex);
  const dst = hexToRgba(toHex);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    if (
      Math.abs(out[i] - src.r) <= tolerance &&
      Math.abs(out[i + 1] - src.g) <= tolerance &&
      Math.abs(out[i + 2] - src.b) <= tolerance
    ) {
      out[i] = dst.r;
      out[i + 1] = dst.g;
      out[i + 2] = dst.b;
    }
  }
  return out;
}

export function quantizeToPaletteClient(
  bytes: Uint8ClampedArray,
  palette: string[]
): Uint8ClampedArray {
  if (!palette || palette.length === 0) return new Uint8ClampedArray(bytes);
  const palRgba = palette.map((hex) => hexToRgba(hex));
  const out = new Uint8ClampedArray(bytes);

  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    let bestDist = Infinity;
    let bestColor = palRgba[0];

    for (const c of palRgba) {
      const dr = r - c.r;
      const dg = g - c.g;
      const db = b - c.b;
      const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
      if (dist < bestDist) {
        bestDist = dist;
        bestColor = c;
      }
    }
    out[i] = bestColor.r;
    out[i + 1] = bestColor.g;
    out[i + 2] = bestColor.b;
  }
  return out;
}

export function applyPixelNoiseClient(
  bytes: Uint8ClampedArray,
  strength = 18,
  monochrome = true
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bytes);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    if (monochrome) {
      const delta = Math.round((Math.random() * 2 - 1) * strength);
      out[i] = clampByte(out[i] + delta);
      out[i + 1] = clampByte(out[i + 1] + delta);
      out[i + 2] = clampByte(out[i + 2] + delta);
    } else {
      out[i] = clampByte(out[i] + Math.round((Math.random() * 2 - 1) * strength));
      out[i + 1] = clampByte(out[i + 1] + Math.round((Math.random() * 2 - 1) * strength));
      out[i + 2] = clampByte(out[i + 2] + Math.round((Math.random() * 2 - 1) * strength));
    }
  }
  return out;
}

