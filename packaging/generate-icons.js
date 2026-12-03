const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const assetsDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

// Shared 16-pixel master for the taskbar, executable and in-app wordmark.
const glyph = [
  '................','................','...mmmmmm.......','...mwwwwwm..g...',
  '...mw...wm.ggg..','...mw...wm..g...','...mwwwwwm......','...mwwwwm.......',
  '...mw.......g...','...mw.....ggg...','...mw......gg...',
  '...mw...........','...mm...........','................','................','................'
];
const colors = { m: '#a895ff', w: '#f9f6ff', g: '#60f6bf' };
const cells = glyph.flatMap((row,y) => [...row].flatMap((c,x) =>
  colors[c] ? [`<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>`] : []));
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="#302054"/>${cells.join('')}</svg>`;
fs.writeFileSync(path.join(assetsDir, 'icon.svg'), svgContent);

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false;
  const cx = Math.max(rx + rad, Math.min(x, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(y, ry + rh - rad));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

function renderIconRgba(size) {
  const rgba = Buffer.alloc(size * size * 4);
  for (let y=0; y<size; y++) {
    for (let x=0; x<size; x++) {
      const gx=(x+0.5)*16/size, gy=(y+0.5)*16/size;
      if (!insideRoundedRect(gx,gy,0,0,16,16,3)) continue;
      const color=colors[glyph[Math.floor(gy)][Math.floor(gx)]] || '#302054';
      const offset=(y*size+x)*4;
      rgba.writeUInt32BE(parseInt(color.slice(1)+'ff',16),offset);
    }
  }
  return rgba;
}

function encodeRgbaToPng(rgba, width, height) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function encodeRgbaToDibBmp(rgba, size) {
  const headerSize = 40;
  const xorSize = size * size * 4;
  const andRowBytes = Math.ceil(size / 32) * 4;
  const andSize = andRowBytes * size;
  const buf = Buffer.alloc(headerSize + xorSize + andSize);

  buf.writeUInt32LE(headerSize, 0);
  buf.writeInt32LE(size, 4);
  buf.writeInt32LE(size * 2, 8);
  buf.writeUInt16LE(1, 12);
  buf.writeUInt16LE(32, 14);
  buf.writeUInt32LE(0, 16);
  buf.writeUInt32LE(xorSize + andSize, 20);

  for (let y = 0; y < size; y++) {
    const srcY = size - 1 - y;
    for (let x = 0; x < size; x++) {
      const srcIdx = (srcY * size + x) * 4;
      const dstIdx = headerSize + (y * size + x) * 4;
      const r = rgba[srcIdx];
      const g = rgba[srcIdx + 1];
      const b = rgba[srcIdx + 2];
      const a = rgba[srcIdx + 3];
      buf[dstIdx] = b;
      buf[dstIdx + 1] = g;
      buf[dstIdx + 2] = r;
      buf[dstIdx + 3] = a;

      if (a === 0) {
        const andByteIndex = headerSize + xorSize + y * andRowBytes + (x >> 3);
        buf[andByteIndex] |= 0x80 >> (x & 7);
      }
    }
  }
  return buf;
}

const png256 = encodeRgbaToPng(renderIconRgba(256), 256, 256);
fs.writeFileSync(path.join(assetsDir, 'icon.png'), png256);

const sizes = [16, 24, 32, 48, 64, 128, 256];
const payloads = sizes.map((sz) => {
  if (sz === 256) return png256;
  return encodeRgbaToDibBmp(renderIconRgba(sz), sz);
});

const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(sizes.length, 4);

const dirBuf = Buffer.alloc(16 * sizes.length);
let currentOffset = 6 + 16 * sizes.length;

sizes.forEach((sz, idx) => {
  const payload = payloads[idx];
  const entryOffset = idx * 16;
  dirBuf[entryOffset] = sz === 256 ? 0 : sz;
  dirBuf[entryOffset + 1] = sz === 256 ? 0 : sz;
  dirBuf[entryOffset + 2] = 0;
  dirBuf[entryOffset + 3] = 0;
  dirBuf.writeUInt16LE(1, entryOffset + 4);
  dirBuf.writeUInt16LE(32, entryOffset + 6);
  dirBuf.writeUInt32LE(payload.length, entryOffset + 8);
  dirBuf.writeUInt32LE(currentOffset, entryOffset + 12);
  currentOffset += payload.length;
});

const icoBuffer = Buffer.concat([icoHeader, dirBuf, ...payloads]);
fs.writeFileSync(path.join(assetsDir, 'icon.ico'), icoBuffer);

console.log('Iconos multi-resolucion de Pixsy generados en:', assetsDir);
