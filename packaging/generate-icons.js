const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const assetsDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#131722" />
      <stop offset="100%" stop-color="#0B0D13" />
    </linearGradient>
  </defs>
  <rect x="12" y="12" width="232" height="232" rx="48" fill="url(#bg)" stroke="#F59E0B" stroke-width="6" />
  <rect x="56" y="56" width="36" height="36" fill="#F59E0B" />
  <rect x="92" y="56" width="36" height="36" fill="#FBBF24" />
  <rect x="128" y="56" width="36" height="36" fill="#F05B4F" />
  <rect x="56" y="92" width="36" height="36" fill="#38BDF8" />
  <rect x="92" y="92" width="36" height="36" fill="#F5F8FF" />
  <rect x="128" y="92" width="36" height="36" fill="#F59E0B" />
  <rect x="164" y="92" width="36" height="36" fill="#C9343E" />
  <rect x="56" y="128" width="36" height="36" fill="#1E6F8C" />
  <rect x="92" y="128" width="36" height="36" fill="#38BDF8" />
  <rect x="128" y="128" width="36" height="36" fill="#10B981" />
  <rect x="164" y="128" width="36" height="36" fill="#F7C179" />
  <rect x="92" y="164" width="36" height="36" fill="#10B981" />
  <rect x="128" y="164" width="36" height="36" fill="#A9E86B" />
</svg>
`;

fs.writeFileSync(path.join(assetsDir, 'icon.svg'), svgContent, 'utf8');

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
  const mosaic = [
    [[245, 158, 11], [251, 191, 36], [240, 91, 79], null],
    [[56, 189, 248], [245, 248, 255], [245, 158, 11], [201, 52, 62]],
    [[30, 111, 140], [56, 189, 248], [16, 185, 129], [247, 193, 121]],
    [null, [16, 185, 129], [169, 232, 107], [245, 158, 11]]
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ux = (x + 0.5) * (256 / size);
      const uy = (y + 0.5) * (256 / size);
      const idx = (y * size + x) * 4;

      if (!insideRoundedRect(ux, uy, 8, 8, 240, 240, 48)) {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
        continue;
      }

      const borderThickness = size <= 24 ? 16 : 10;
      const isInner = insideRoundedRect(
        ux,
        uy,
        8 + borderThickness,
        8 + borderThickness,
        240 - borderThickness * 2,
        240 - borderThickness * 2,
        40
      );
      if (!isInner) {
        rgba[idx] = 245;
        rgba[idx + 1] = 158;
        rgba[idx + 2] = 11;
        rgba[idx + 3] = 255;
        continue;
      }

      const t = (ux + uy) / 512;
      let r = Math.round(24 * (1 - t) + 12 * t);
      let g = Math.round(29 * (1 - t) + 15 * t);
      let b = Math.round(44 * (1 - t) + 22 * t);

      if (ux >= 48 && ux < 208 && uy >= 48 && uy < 208) {
        const col = Math.floor((ux - 48) / 40);
        const row = Math.floor((uy - 48) / 40);
        const inCellX = (ux - 48) % 40;
        const inCellY = (uy - 48) % 40;
        const cellColor = mosaic[row] && mosaic[row][col];
        if (cellColor) {
          const gap = size <= 24 ? 1.5 : 2.5;
          if (inCellX >= gap && inCellX < 40 - gap && inCellY >= gap && inCellY < 40 - gap) {
            r = cellColor[0];
            g = cellColor[1];
            b = cellColor[2];
          } else {
            r = 11;
            g = 13;
            b = 19;
          }
        }
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = 255;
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

console.log('Iconos multi-resolucion de Tesela generados en:', assetsDir);
