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
  <!-- Pixel Art Mosaic / Tesela Diamond & Pen -->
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

function buildPng256() {
  const width = 256;
  const height = 256;
  const raw = Buffer.alloc(height * (1 + width * 4));

  // 4x4 Pixel art mosaic matrix inside the icon
  const mosaic = [
    [[245, 158, 11], [251, 191, 36], [240, 91, 79], null],
    [[56, 189, 248], [245, 248, 255], [245, 158, 11], [201, 52, 62]],
    [[30, 111, 140], [56, 189, 248], [16, 185, 129], [247, 193, 121]],
    [null, [16, 185, 129], [169, 232, 107], [245, 158, 11]]
  ];

  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 4;
      if (!insideRoundedRect(x, y, 12, 12, 232, 232, 48)) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      // Outer golden border
      const isInner = insideRoundedRect(x, y, 18, 18, 220, 220, 42);
      if (!isInner) {
        raw[px] = 245;
        raw[px + 1] = 158;
        raw[px + 2] = 11;
        raw[px + 3] = 255;
        continue;
      }

      const t = (x + y) / 512;
      let r = Math.round(22 * (1 - t) + 11 * t);
      let g = Math.round(27 * (1 - t) + 13 * t);
      let b = Math.round(40 * (1 - t) + 19 * t);

      // Check 4x4 pixel blocks (from 56..200)
      if (x >= 56 && x < 200 && y >= 56 && y < 200) {
        const col = Math.floor((x - 56) / 36);
        const row = Math.floor((y - 56) / 36);
        const inCellX = (x - 56) % 36;
        const inCellY = (y - 56) % 36;
        const cellColor = mosaic[row] && mosaic[row][col];
        if (cellColor) {
          if (inCellX >= 2 && inCellX < 34 && inCellY >= 2 && inCellY < 34) {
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

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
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

const pngBuffer = buildPng256();
const pngPath = path.join(assetsDir, 'icon.png');
fs.writeFileSync(pngPath, pngBuffer);

const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(1, 4);

const icoEntry = Buffer.alloc(16);
icoEntry[0] = 0;
icoEntry[1] = 0;
icoEntry[2] = 0;
icoEntry[3] = 0;
icoEntry.writeUInt16LE(1, 4);
icoEntry.writeUInt16LE(32, 6);
icoEntry.writeUInt32LE(pngBuffer.length, 8);
icoEntry.writeUInt32LE(22, 12);

const icoBuffer = Buffer.concat([icoHeader, icoEntry, pngBuffer]);
const icoPath = path.join(assetsDir, 'icon.ico');
fs.writeFileSync(icoPath, icoBuffer);

console.log('Iconos de Tesela generados en:', assetsDir);
