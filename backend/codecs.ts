import zlib from 'zlib';
import {
  AnimationTag,
  GifExportOptions,
  PngExportOptions,
  RgbaColor,
  SpriteProject,
  SpritesheetExportOptions
} from './types';
import {
  compositeFrame,
  createEmptyBuffer,
  hexToRgba,
  rgbaToHex,
  scaleBufferNearest
} from './rasterEngine';

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

/**
 * Pure Node.js RGBA -> PNG encoder
 */
export function encodePng(rgba: Buffer, width: number, height: number): Buffer {
  const stride = width * 4;
  const raw = Buffer.alloc(height * (1 + stride));

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + stride);
    raw[rowOffset] = 0; // Filter type 0 (None)
    rgba.copy(raw, rowOffset + 1, y * stride, (y + 1) * stride);
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bits per channel
  ihdr[9] = 6; // Color type 6 = RGBA
  ihdr[10] = 0; // Compression method
  ihdr[11] = 0; // Filter method
  ihdr[12] = 0; // Interlace: none

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Pure Node.js PNG -> RGBA decoder (supports 8-bit RGBA, RGB, Indexed Palette + tRNS, Grayscale, Grayscale+Alpha)
 */
export function decodePng(pngBuf: Buffer): { width: number; height: number; rgba: Buffer } {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (pngBuf.length < 33 || !pngBuf.subarray(0, 8).equals(sig)) {
    throw new Error('El archivo no tiene una firma PNG válida.');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  let palette: Buffer | null = null;
  let trns: Buffer | null = null;
  const idatParts: Buffer[] = [];

  while (offset + 8 <= pngBuf.length) {
    const length = pngBuf.readUInt32BE(offset);
    const type = pngBuf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > pngBuf.length) break;
    const chunkData = pngBuf.subarray(dataStart, dataEnd);

    if (type === 'IHDR') {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
    } else if (type === 'PLTE') {
      palette = Buffer.from(chunkData);
    } else if (type === 'tRNS') {
      trns = Buffer.from(chunkData);
    } else if (type === 'IDAT') {
      idatParts.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (width <= 0 || height <= 0 || idatParts.length === 0) {
    throw new Error('Dimensiones o datos IDAT inválidos en el archivo PNG.');
  }
  if (bitDepth !== 8) {
    throw new Error(`Profundidad de bits PNG (${bitDepth}) no soportada directamente; usa PNG de 8 bits.`);
  }

  const channels =
    colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 3 || colorType === 0 ? 1 : 4;
  const bpp = channels;
  const stride = width * bpp;
  const inflated = zlib.inflateSync(Buffer.concat(idatParts));

  const unfiltered = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filterType = inflated[y * (1 + stride)];
    const rowInStart = y * (1 + stride) + 1;
    const rowOutStart = y * stride;
    const prevRowOutStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const rawByte = inflated[rowInStart + x] || 0;
      const a = x >= bpp ? unfiltered[rowOutStart + x - bpp] : 0;
      const b = y > 0 ? unfiltered[prevRowOutStart + x] : 0;
      const c = x >= bpp && y > 0 ? unfiltered[prevRowOutStart + x - bpp] : 0;

      let recon = rawByte;
      switch (filterType) {
        case 0:
          recon = rawByte;
          break;
        case 1:
          recon = (rawByte + a) & 0xff;
          break;
        case 2:
          recon = (rawByte + b) & 0xff;
          break;
        case 3:
          recon = (rawByte + Math.floor((a + b) / 2)) & 0xff;
          break;
        case 4:
          recon = (rawByte + paethPredictor(a, b, c)) & 0xff;
          break;
      }
      unfiltered[rowOutStart + x] = recon;
    }
  }

  const rgba = createEmptyBuffer(width, height);
  for (let i = 0; i < width * height; i++) {
    const dst = i * 4;
    if (colorType === 6) {
      const src = i * 4;
      rgba[dst] = unfiltered[src];
      rgba[dst + 1] = unfiltered[src + 1];
      rgba[dst + 2] = unfiltered[src + 2];
      rgba[dst + 3] = unfiltered[src + 3];
    } else if (colorType === 2) {
      const src = i * 3;
      rgba[dst] = unfiltered[src];
      rgba[dst + 1] = unfiltered[src + 1];
      rgba[dst + 2] = unfiltered[src + 2];
      rgba[dst + 3] = 255;
    } else if (colorType === 3) {
      const idx = unfiltered[i];
      if (palette && idx * 3 + 2 < palette.length) {
        rgba[dst] = palette[idx * 3];
        rgba[dst + 1] = palette[idx * 3 + 1];
        rgba[dst + 2] = palette[idx * 3 + 2];
      }
      rgba[dst + 3] = trns && idx < trns.length ? trns[idx] : 255;
    } else if (colorType === 4) {
      const src = i * 2;
      const g = unfiltered[src];
      rgba[dst] = g;
      rgba[dst + 1] = g;
      rgba[dst + 2] = g;
      rgba[dst + 3] = unfiltered[src + 1];
    } else if (colorType === 0) {
      const g = unfiltered[i];
      rgba[dst] = g;
      rgba[dst + 1] = g;
      rgba[dst + 2] = g;
      rgba[dst + 3] = 255;
    }
  }

  return { width, height, rgba };
}

/**
 * Quantizes an RGBA frame into at most 255 opaque colors + index 255 reserved for transparency.
 * Returns a 768-byte RGB color table (256 * 3) and an indexed pixel array (width * height).
 */
function quantizeFrameTo256(rgba: Buffer, width: number, height: number): {
  colorTable: Buffer;
  indices: Uint8Array;
  transparentIndex: number;
} {
  const transparentIndex = 255;
  const colorTable = Buffer.alloc(256 * 3, 0);
  const indices = new Uint8Array(width * height);

  // Build frequency map of opaque colors
  const colorToIndex = new Map<number, number>();
  const paletteRgb: Array<[number, number, number]> = [];

  for (let i = 0; i < width * height; i++) {
    const a = rgba[i * 4 + 3];
    if (a < 128) {
      indices[i] = transparentIndex;
      continue;
    }
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    const key = (r << 16) | (g << 8) | b;

    const existing = colorToIndex.get(key);
    if (existing !== undefined) {
      indices[i] = existing;
    } else if (paletteRgb.length < 255) {
      const newIdx = paletteRgb.length;
      paletteRgb.push([r, g, b]);
      colorToIndex.set(key, newIdx);
      indices[i] = newIdx;
    } else {
      // Find nearest color in existing 255 entries
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let p = 0; p < paletteRgb.length; p++) {
        const [pr, pg, pb] = paletteRgb[p];
        const dr = r - pr;
        const dg = g - pg;
        const db = b - pb;
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = p;
          if (dist === 0) break;
        }
      }
      colorToIndex.set(key, bestIdx);
      indices[i] = bestIdx;
    }
  }

  for (let i = 0; i < paletteRgb.length; i++) {
    colorTable[i * 3] = paletteRgb[i][0];
    colorTable[i * 3 + 1] = paletteRgb[i][1];
    colorTable[i * 3 + 2] = paletteRgb[i][2];
  }

  return { colorTable, indices, transparentIndex };
}

/**
 * Custom LZW variable-bit-width compressor for GIF89a image data
 */
function lzwEncodeGifIndices(indices: Uint8Array, minCodeSize = 8): Buffer {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;

  const bytes: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const emitCode = (code: number, size: number) => {
    bitBuffer |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      bytes.push(bitBuffer & 0xff);
      bitBuffer >>>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<number, number>();

  emitCode(clearCode, codeSize);

  if (indices.length > 0) {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const combinedKey = (prefix << 8) | k;
      const found = dict.get(combinedKey);
      if (found !== undefined) {
        prefix = found;
      } else {
        emitCode(prefix, codeSize);
        if (nextCode < 4096) {
          dict.set(combinedKey, nextCode);
          nextCode++;
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          emitCode(clearCode, codeSize);
          dict = new Map<number, number>();
          codeSize = minCodeSize + 1;
          nextCode = eoiCode + 1;
        }
        prefix = k;
      }
    }
    emitCode(prefix, codeSize);
  }

  emitCode(eoiCode, codeSize);
  if (bitCount > 0) {
    bytes.push(bitBuffer & 0xff);
  }

  // Pack compressed stream into GIF sub-blocks (max 255 bytes per block)
  const chunks: Buffer[] = [Buffer.from([minCodeSize])];
  let offset = 0;
  while (offset < bytes.length) {
    const blockLen = Math.min(255, bytes.length - offset);
    const sub = Buffer.alloc(1 + blockLen);
    sub[0] = blockLen;
    for (let j = 0; j < blockLen; j++) {
      sub[1 + j] = bytes[offset + j];
    }
    chunks.push(sub);
    offset += blockLen;
  }
  chunks.push(Buffer.from([0x00])); // Block terminator
  return Buffer.concat(chunks);
}

/**
 * Pure Node.js Animated GIF89a encoder built from scratch
 */
export function encodeAnimatedGif(
  frames: Array<{ rgba: Buffer; durationMs: number }>,
  width: number,
  height: number,
  loop = true
): Buffer {
  const parts: Buffer[] = [];

  // 1. Header GIF89a + Logical Screen Descriptor
  const header = Buffer.alloc(13);
  header.write('GIF89a', 0, 'ascii');
  header.writeUInt16LE(width, 6);
  header.writeUInt16LE(height, 8);
  // Global color table flag = 1, color resolution = 7, sort = 0, size of GCT = 7 (256 entries)
  header[10] = 0xf7;
  header[11] = 255; // Background color index
  header[12] = 0; // Pixel aspect ratio
  parts.push(header);

  // Global Color Table placeholder (768 bytes)
  const firstQuant =
    frames.length > 0
      ? quantizeFrameTo256(frames[0].rgba, width, height)
      : { colorTable: Buffer.alloc(768, 0), indices: new Uint8Array(width * height), transparentIndex: 255 };
  parts.push(firstQuant.colorTable);

  // 2. Netscape 2.0 Application Extension for looping animation
  if (loop) {
    const netscapeExt = Buffer.from([
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30, // "NETSCAPE2.0"
      0x03, 0x01, 0x00, 0x00, 0x00 // Infinite loop (0)
    ]);
    parts.push(netscapeExt);
  }

  // 3. Encode each frame
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    const quant = i === 0 ? firstQuant : quantizeFrameTo256(frame.rgba, width, height);
    const delayCs = Math.max(2, Math.round((frame.durationMs || 100) / 10));

    // Graphic Control Extension
    const gce = Buffer.alloc(8);
    gce[0] = 0x21; // Extension Introducer
    gce[1] = 0xf9; // Graphic Control Label
    gce[2] = 0x04; // Byte Size
    // Disposal method 2 (Restore to background color = 0b00001000) | Transparent Color Flag (0b00000001) = 0x09
    gce[3] = 0x09;
    gce.writeUInt16LE(delayCs, 4);
    gce[6] = quant.transparentIndex;
    gce[7] = 0x00;
    parts.push(gce);

    // Image Descriptor
    const imgDesc = Buffer.alloc(10);
    imgDesc[0] = 0x2c; // Image Separator
    imgDesc.writeUInt16LE(0, 1); // Left
    imgDesc.writeUInt16LE(0, 3); // Top
    imgDesc.writeUInt16LE(width, 5);
    imgDesc.writeUInt16LE(height, 7);
    imgDesc[9] = 0x87; // Local Color Table Flag = 1, Size = 7 (256 colors)
    parts.push(imgDesc);

    // Local Color Table
    parts.push(quant.colorTable);

    // LZW Image Data
    parts.push(lzwEncodeGifIndices(quant.indices, 8));
  }

  // 4. GIF Trailer
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
}

export function resolveTagFrameSequence(project: SpriteProject, tagId?: string | 'all'): number[] {
  const total = project.frames.length;
  if (total === 0) return [];
  if (!tagId || tagId === 'all') {
    return project.frames.map((_, idx) => idx);
  }
  const tag = project.tags.find((t) => t.id === tagId);
  if (!tag) {
    return project.frames.map((_, idx) => idx);
  }
  const start = Math.max(0, Math.min(total - 1, tag.fromFrame));
  const end = Math.max(start, Math.min(total - 1, tag.toFrame));
  const forward: number[] = [];
  for (let i = start; i <= end; i++) {
    forward.push(i);
  }
  if (tag.direction === 'reverse') {
    return [...forward].reverse();
  }
  if (tag.direction === 'pingpong' && forward.length > 2) {
    const back = forward.slice(1, -1).reverse();
    return [...forward, ...back];
  }
  return forward;
}

export function exportProjectSinglePng(project: SpriteProject, options: PngExportOptions): Buffer {
  const scale = Math.max(1, Math.min(32, Math.round(options.scale || 1)));
  const raw = compositeFrame(project, options.frameIndex || 0, {
    onlyVisibleLayers: options.onlyVisibleLayers,
    specificLayerId: options.layerId,
    includeBackground: true
  });
  const finalW = project.width * scale;
  const finalH = project.height * scale;
  const scaled = scale === 1 ? raw : scaleBufferNearest(raw, project.width, project.height, finalW, finalH);
  return encodePng(scaled, finalW, finalH);
}

export function exportProjectAnimatedGif(project: SpriteProject, options: GifExportOptions): Buffer {
  const scale = Math.max(1, Math.min(16, Math.round(options.scale || 1)));
  const frameIndices = resolveTagFrameSequence(project, options.tagId);
  const finalW = project.width * scale;
  const finalH = project.height * scale;

  const renderedFrames = frameIndices.map((idx) => {
    const raw = compositeFrame(project, idx, {
      onlyVisibleLayers: options.onlyVisibleLayers,
      includeBackground: true
    });
    const scaled = scale === 1 ? raw : scaleBufferNearest(raw, project.width, project.height, finalW, finalH);
    return {
      rgba: scaled,
      durationMs: project.frames[idx]?.durationMs || 100
    };
  });

  return encodeAnimatedGif(renderedFrames, finalW, finalH, options.loop !== false);
}

/**
 * Generates a packed Spritesheet PNG + Aseprite/Game-Engine compatible JSON Atlas
 */
export function generateSpritesheet(
  project: SpriteProject,
  options: SpritesheetExportOptions
): {
  pngBuffer: Buffer;
  sheetWidth: number;
  sheetHeight: number;
  atlasJson: string;
} {
  const scale = Math.max(1, Math.min(16, Math.round(options.scale || 1)));
  const pad = Math.max(0, Math.round(options.padding || 0));
  const spacing = Math.max(0, Math.round(options.innerSpacing || 0));
  const cellW = project.width * scale;
  const cellH = project.height * scale;

  const frameIndices = resolveTagFrameSequence(project, options.tagId);
  const count = Math.max(1, frameIndices.length);

  let cols = count;
  let rows = 1;
  const placements: Array<{ frameIndex: number; col: number; row: number; tagName?: string }> = [];

  if (options.layout === 'horizontal') {
    cols = count;
    rows = 1;
    frameIndices.forEach((fIdx, i) => placements.push({ frameIndex: fIdx, col: i, row: 0 }));
  } else if (options.layout === 'vertical') {
    cols = 1;
    rows = count;
    frameIndices.forEach((fIdx, i) => placements.push({ frameIndex: fIdx, col: 0, row: i }));
  } else if (options.layout === 'byTag' && project.tags.length > 0) {
    rows = project.tags.length;
    cols = 1;
    project.tags.forEach((tag: AnimationTag, rIdx: number) => {
      const seq = resolveTagFrameSequence(project, tag.id);
      cols = Math.max(cols, seq.length);
      seq.forEach((fIdx, cIdx) => {
        placements.push({ frameIndex: fIdx, col: cIdx, row: rIdx, tagName: tag.name });
      });
    });
  } else {
    cols = Math.max(1, Math.min(count, Math.round(options.columns || Math.ceil(Math.sqrt(count)))));
    rows = Math.ceil(count / cols);
    frameIndices.forEach((fIdx, i) => {
      placements.push({
        frameIndex: fIdx,
        col: i % cols,
        row: Math.floor(i / cols)
      });
    });
  }

  const sheetWidth = pad * 2 + cols * cellW + Math.max(0, cols - 1) * spacing;
  const sheetHeight = pad * 2 + rows * cellH + Math.max(0, rows - 1) * spacing;
  const sheetBuf = createEmptyBuffer(sheetWidth, sheetHeight);

  const framesMeta: Record<string, unknown> = {};

  placements.forEach((item, idx) => {
    const raw = compositeFrame(project, item.frameIndex, {
      onlyVisibleLayers: options.onlyVisibleLayers,
      includeBackground: true
    });
    const scaled = scale === 1 ? raw : scaleBufferNearest(raw, project.width, project.height, cellW, cellH);
    const destX = pad + item.col * (cellW + spacing);
    const destY = pad + item.row * (cellH + spacing);

    for (let y = 0; y < cellH; y++) {
      const srcStart = y * cellW * 4;
      const dstStart = ((destY + y) * sheetWidth + destX) * 4;
      scaled.copy(sheetBuf, dstStart, srcStart, srcStart + cellW * 4);
    }

    const frameName = `${project.name.replace(/\s+/g, '_')}_${idx}.png`;
    framesMeta[frameName] = {
      frame: { x: destX, y: destY, w: cellW, h: cellH },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: cellW, h: cellH },
      sourceSize: { w: cellW, h: cellH },
      duration: project.frames[item.frameIndex]?.durationMs || 100
    };
  });

  const atlas = {
    frames: framesMeta,
    meta: {
      app: 'Tesela Pixel Studio',
      version: '0.2.0.1',
      format: 'RGBA8888',
      size: { w: sheetWidth, h: sheetHeight },
      scale: String(scale),
      frameTags: project.tags.map((t) => ({
        name: t.name,
        from: t.fromFrame,
        to: t.toFrame,
        direction: t.direction,
        color: t.color
      })),
      layers: project.layers.map((l) => ({
        name: l.name,
        opacity: l.opacity,
        blendMode: l.blendMode
      })),
      slices: project.slices.map((s) => ({
        name: s.name,
        color: s.color,
        keys: [
          {
            frame: 0,
            bounds: {
              x: s.x * scale,
              y: s.y * scale,
              w: s.w * scale,
              h: s.h * scale
            },
            pivot:
              s.pivotX !== undefined && s.pivotY !== undefined
                ? { x: s.pivotX * scale, y: s.pivotY * scale }
                : undefined
          }
        ]
      }))
    }
  };

  return {
    pngBuffer: encodePng(sheetBuf, sheetWidth, sheetHeight),
    sheetWidth,
    sheetHeight,
    atlasJson: JSON.stringify(atlas, null, 2)
  };
}

/**
 * Encodes a palette into GIMP / Aseprite .gpl format
 */
export function encodeGplPalette(name: string, colors: string[]): string {
  const lines = [
    'GIMP Palette',
    `Name: ${name || 'Tesela Palette'}`,
    'Columns: 8',
    '#'
  ];
  for (const hex of colors) {
    const c: RgbaColor = hexToRgba(hex);
    const r = String(c.r).padStart(3, ' ');
    const g = String(c.g).padStart(3, ' ');
    const b = String(c.b).padStart(3, ' ');
    lines.push(`${r} ${g} ${b}\t${hex.toUpperCase()}`);
  }
  return lines.join('\n') + '\n';
}

/**
 * Decodes a GIMP / Aseprite .gpl or .hex palette file
 */
export function decodePaletteText(content: string): { name: string; colors: string[] } {
  const lines = content.split(/\r?\n/);
  let name = 'Paleta Importada';
  const colors: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === 'GIMP Palette') continue;
    if (line.toLowerCase().startsWith('name:')) {
      name = line.slice(5).trim() || name;
      continue;
    }
    if (line.toLowerCase().startsWith('columns:') || line.startsWith('#')) {
      // Check if it's a pure hex line starting with #RRGGBB
      const hexMatch = line.match(/^#([0-9a-fA-F]{6})\b/);
      if (hexMatch) {
        colors.push(`#${hexMatch[1].toUpperCase()}`);
      }
      continue;
    }
    const bareHex = line.match(/^([0-9a-fA-F]{6})$/);
    if (bareHex) {
      colors.push(`#${bareHex[1].toUpperCase()}`);
      continue;
    }
    const rgbMatch = line.match(/^(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})/);
    if (rgbMatch) {
      const r = Number(rgbMatch[1]);
      const g = Number(rgbMatch[2]);
      const b = Number(rgbMatch[3]);
      colors.push(rgbaToHex({ r, g, b, a: 255 }));
    }
  }

  return {
    name,
    colors: colors.length > 0 ? Array.from(new Set(colors)) : ['#000000', '#FFFFFF']
  };
}
