import {
  BUILT_IN_PALETTES,
  applyPixelOutline,
  bufferToBase64,
  celKey,
  createEmptyBuffer,
  createStarterAnimatedKnightProject,
  hexToRgba,
  setPixel
} from './rasterEngine';
import {
  AnimationTag,
  SpriteCel,
  SpriteFrame,
  SpriteLayer,
  SpriteProject
} from './types';

function fillRect(
  buf: Buffer,
  w: number,
  h: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  hex: string
): void {
  const c = hexToRgba(hex);
  const x0 = Math.max(0, Math.round(rx));
  const y0 = Math.max(0, Math.round(ry));
  const x1 = Math.min(w, Math.round(rx + rw));
  const y1 = Math.min(h, Math.round(ry + rh));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      setPixel(buf, w, h, x, y, c);
    }
  }
}

function fillCircle(
  buf: Buffer,
  w: number,
  h: number,
  cx: number,
  cy: number,
  radius: number,
  hex: string
): void {
  const c = hexToRgba(hex);
  const rSq = radius * radius;
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(w - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(h - 1, Math.ceil(cy + radius));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= rSq) {
        setPixel(buf, w, h, x, y, c);
      }
    }
  }
}

function strokeCircle(
  buf: Buffer,
  w: number,
  h: number,
  cx: number,
  cy: number,
  radius: number,
  hex: string
): void {
  const c = hexToRgba(hex);
  for (let deg = 0; deg < 360; deg += 4) {
    const rad = (deg * Math.PI) / 180;
    const x = Math.round(cx + Math.cos(rad) * radius);
    const y = Math.round(cy + Math.sin(rad) * radius);
    setPixel(buf, w, h, x, y, c);
  }
}

function drawLine(
  buf: Buffer,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  hex: string,
  thickness = 1
): void {
  const c = hexToRgba(hex);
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
    for (let oy = 0; oy < thickness; oy++) {
      for (let ox = 0; ox < thickness; ox++) {
        setPixel(buf, w, h, cx + ox, cy + oy, c);
      }
    }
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
}

function makeBaseProject(params: {
  id: string;
  name: string;
  width: number;
  height: number;
  layers: SpriteLayer[];
  frames: SpriteFrame[];
  cels: Record<string, SpriteCel>;
  tags: AnimationTag[];
  paletteId?: string;
}): SpriteProject {
  const now = new Date().toISOString();
  const preset =
    BUILT_IN_PALETTES.find((p) => p.id === params.paletteId) || BUILT_IN_PALETTES[0];
  return {
    schemaVersion: 1,
    id: params.id,
    name: params.name,
    filePath: null,
    width: params.width,
    height: params.height,
    colorMode: 'rgba',
    pixelRatio: '1:1',
    tiledMode: 'none',
    backgroundColor: 'transparent',
    layers: params.layers,
    frames: params.frames,
    cels: params.cels,
    tags: params.tags,
    slices: [],
    palette: [...preset.colors],
    ramps: [...preset.ramps],
    symmetry: {
      horizontal: false,
      vertical: false,
      radial: false,
      axisX: params.width / 2,
      axisY: params.height / 2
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

export function createCrimsonDragonProject(): SpriteProject {
  const w = 64;
  const h = 64;
  const layers: SpriteLayer[] = [
    { id: 'l-aura', name: 'Aura Volcánica', visible: true, locked: false, continuous: false, opacity: 190, blendMode: 'normal', colorTag: '#F59E0B' },
    { id: 'l-wings', name: 'Alas y Cola', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#F43F5E' },
    { id: 'l-dragon', name: 'Cuerpo Escamoso', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#F43F5E' },
    { id: 'l-fire', name: 'Aliento de Magma', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'addition', colorTag: '#F59E0B' }
  ];
  const frames: SpriteFrame[] = [
    { id: 'df-1', durationMs: 130 },
    { id: 'df-2', durationMs: 130 },
    { id: 'df-3', durationMs: 110 },
    { id: 'df-4', durationMs: 110 },
    { id: 'df-5', durationMs: 90 },
    { id: 'df-6', durationMs: 140 }
  ];
  const tags: AnimationTag[] = [
    { id: 'dt-1', name: 'Vigilia', fromFrame: 0, toFrame: 1, direction: 'pingpong', color: '#F59E0B', repeat: 0 },
    { id: 'dt-2', name: 'Aleteo', fromFrame: 2, toFrame: 3, direction: 'forward', color: '#10B981', repeat: 0 },
    { id: 'dt-3', name: 'Aliento Solar', fromFrame: 4, toFrame: 5, direction: 'forward', color: '#F43F5E', repeat: 0 }
  ];

  const cels: Record<string, SpriteCel> = {};

  frames.forEach((frame, idx) => {
    const bob = idx % 2 === 1 ? -1 : 0;
    const wingLift = idx === 2 || idx === 4 ? -6 : idx === 3 || idx === 5 ? 4 : 0;

    const aura = createEmptyBuffer(w, h);
    fillCircle(aura, w, h, 28, 56, 18, '#2B0F1C');
    fillRect(aura, w, h, 10, 54, 38, 6, '#59172A');
    fillRect(aura, w, h, 14, 55, 30, 3, '#C9343E');

    const emberPts = [
      [12, 42 - idx * 3],
      [48, 38 - idx * 2],
      [20, 22 - idx * 2],
      [54, 28 - idx * 3]
    ];
    for (const [ex, ey] of emberPts) {
      fillRect(aura, w, h, ex, ((ey % 52) + 52) % 52, 2, 2, '#FFF0A8');
    }
    cels[celKey('l-aura', frame.id)] = {
      id: `cel-da-${idx}`,
      layerId: 'l-aura',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(aura)
    };

    let wings = createEmptyBuffer(w, h);

    drawLine(wings, w, h, 18, 46 + bob, 8, 49, '#59172A', 4);
    drawLine(wings, w, h, 8, 49, 4, 42, '#8F2133', 3);
    fillRect(wings, w, h, 3, 39, 4, 4, '#F7C179');

    const wy = 16 + wingLift + bob;
    drawLine(wings, w, h, 24, 30 + bob, 10, wy, '#F05B4F', 3);
    drawLine(wings, w, h, 10, wy, 4, wy + 12, '#C9343E', 2);
    drawLine(wings, w, h, 10, wy, 18, wy + 14, '#8F2133', 6);
    drawLine(wings, w, h, 16, wy + 4, 24, 34 + bob, '#59172A', 5);
    wings = applyPixelOutline(wings, w, h, '#0B0D13', false);
    cels[celKey('l-wings', frame.id)] = {
      id: `cel-dw-${idx}`,
      layerId: 'l-wings',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(wings)
    };

    let body = createEmptyBuffer(w, h);

    fillCircle(body, w, h, 26, 40 + bob, 10, '#8F2133');
    fillCircle(body, w, h, 28, 39 + bob, 8, '#C9343E');

    for (let py = 33; py <= 46; py += 3) {
      fillRect(body, w, h, 28, py + bob, 6, 2, '#F7C179');
      fillRect(body, w, h, 29, py + bob, 4, 1, '#FFF0A8');
    }

    fillRect(body, w, h, 20, 47 + bob, 7, 7, '#59172A');
    fillRect(body, w, h, 28, 47 + bob, 7, 7, '#8F2133');
    fillRect(body, w, h, 21, 53, 3, 2, '#FFF0A8');
    fillRect(body, w, h, 32, 53, 3, 2, '#FFF0A8');

    drawLine(body, w, h, 28, 32 + bob, 33, 22 + bob, '#C9343E', 6);
    fillRect(body, w, h, 31, 18 + bob, 13, 8, '#C9343E');
    fillRect(body, w, h, 33, 19 + bob, 11, 4, '#F05B4F');

    drawLine(body, w, h, 32, 18 + bob, 22, 11 + bob, '#F7C179', 2);
    drawLine(body, w, h, 34, 20 + bob, 25, 15 + bob, '#FFF0A8', 2);

    fillRect(body, w, h, 38, 20 + bob, 3, 2, '#FFF0A8');
    fillRect(body, w, h, 40, 26 + bob, 2, 2, '#F5F8FF');
    body = applyPixelOutline(body, w, h, '#0B0D13', true);
    cels[celKey('l-dragon', frame.id)] = {
      id: `cel-db-${idx}`,
      layerId: 'l-dragon',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(body)
    };

    const fire = createEmptyBuffer(w, h);
    if (idx === 4) {
      fillCircle(fire, w, h, 46, 24 + bob, 5, '#FA8B60');
      fillCircle(fire, w, h, 46, 24 + bob, 3, '#FFF0A8');
    } else if (idx === 5) {
      drawLine(fire, w, h, 44, 23 + bob, 60, 26, '#F05B4F', 7);
      drawLine(fire, w, h, 44, 24 + bob, 59, 26, '#FA8B60', 5);
      drawLine(fire, w, h, 44, 25 + bob, 58, 26, '#FFF0A8', 3);
      fillCircle(fire, w, h, 57, 27, 6, '#F05B4F');
      fillCircle(fire, w, h, 57, 27, 3, '#FFF0A8');
    } else {

      fillRect(fire, w, h, 45, 22 + bob, 2, 2, '#FA8B60');
    }
    cels[celKey('l-fire', frame.id)] = {
      id: `cel-df-${idx}`,
      layerId: 'l-fire',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(fire)
    };
  });

  return makeBaseProject({
    id: 'proj-crimson-dragon',
    name: 'Dragón Carmesí de Magma',
    width: w,
    height: h,
    layers,
    frames,
    cels,
    tags,
    paletteId: 'tesela-32'
  });
}

export function createCyberSamuraiProject(): SpriteProject {
  const w = 48;
  const h = 48;
  const layers: SpriteLayer[] = [
    { id: 'cs-rain', name: 'Lluvia Cibernética', visible: true, locked: false, continuous: false, opacity: 180, blendMode: 'normal', colorTag: '#38BDF8' },
    { id: 'cs-cape', name: 'Gabardina Neón', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#A855F7' },
    { id: 'cs-body', name: 'Armadura Ronin', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#38BDF8' },
    { id: 'cs-blade', name: 'Katana de Plasma', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#F43F5E' }
  ];
  const frames: SpriteFrame[] = [
    { id: 'csf-1', durationMs: 120 },
    { id: 'csf-2', durationMs: 120 },
    { id: 'csf-3', durationMs: 100 },
    { id: 'csf-4', durationMs: 100 },
    { id: 'csf-5', durationMs: 85 },
    { id: 'csf-6', durationMs: 140 }
  ];
  const tags: AnimationTag[] = [
    { id: 'cst-1', name: 'Guardia Neón', fromFrame: 0, toFrame: 1, direction: 'pingpong', color: '#00F0FF', repeat: 0 },
    { id: 'cst-2', name: 'Dash', fromFrame: 2, toFrame: 3, direction: 'forward', color: '#A855F7', repeat: 0 },
    { id: 'cst-3', name: 'Corte Láser', fromFrame: 4, toFrame: 5, direction: 'forward', color: '#FF1E6E', repeat: 0 }
  ];

  const cels: Record<string, SpriteCel> = {};

  frames.forEach((frame, idx) => {
    const shiftX = idx >= 4 ? 3 : idx >= 2 ? 1 : 0;
    const bobY = idx % 2 === 1 ? 1 : 0;

    const rain = createEmptyBuffer(w, h);
    fillRect(rain, w, h, 6, 42, 36, 3, '#16112E');
    fillRect(rain, w, h, 10, 43, 12, 1, '#FF1E6E');
    fillRect(rain, w, h, 24, 43, 14, 1, '#00F0FF');
    for (let r = 0; r < 8; r++) {
      const rx = (r * 7 + idx * 3) % 44 + 2;
      const ry = (r * 11 + idx * 6) % 38 + 2;
      drawLine(rain, w, h, rx, ry, rx - 1, ry + 4, '#00A3C4', 1);
    }
    cels[celKey('cs-rain', frame.id)] = {
      id: `cel-csr-${idx}`,
      layerId: 'cs-rain',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(rain)
    };

    let cape = createEmptyBuffer(w, h);
    const wind = idx % 2 === 0 ? 0 : 2;
    drawLine(cape, w, h, 19 + shiftX, 22 + bobY, 10 - wind, 36, '#291D54', 6);
    drawLine(cape, w, h, 18 + shiftX, 24 + bobY, 12 - wind, 37, '#463085', 4);
    drawLine(cape, w, h, 12 - wind, 37, 20, 37, '#FF1E6E', 1);
    cape = applyPixelOutline(cape, w, h, '#090714', false);
    cels[celKey('cs-cape', frame.id)] = {
      id: `cel-csc-${idx}`,
      layerId: 'cs-cape',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(cape)
    };

    let body = createEmptyBuffer(w, h);

    drawLine(body, w, h, 13 + shiftX, 14 + bobY, 31 + shiftX, 14 + bobY, '#291D54', 2);
    drawLine(body, w, h, 16 + shiftX, 12 + bobY, 28 + shiftX, 12 + bobY, '#463085', 2);
    drawLine(body, w, h, 14 + shiftX, 15 + bobY, 30 + shiftX, 15 + bobY, '#00F0FF', 1);

    fillRect(body, w, h, 19 + shiftX, 15 + bobY, 7, 6, '#16112E');
    fillRect(body, w, h, 21 + shiftX, 17 + bobY, 5, 2, '#FF1E6E');
    fillRect(body, w, h, 23 + shiftX, 17 + bobY, 2, 1, '#FFF0F6');

    fillRect(body, w, h, 18 + shiftX, 21 + bobY, 9, 11, '#16112E');
    fillRect(body, w, h, 17 + shiftX, 21 + bobY, 4, 4, '#00A3C4');
    fillRect(body, w, h, 24 + shiftX, 21 + bobY, 4, 4, '#FF1E6E');
    fillRect(body, w, h, 20 + shiftX, 25 + bobY, 5, 2, '#00F0FF');

    fillRect(body, w, h, 18 + shiftX, 32, 3, 10, '#291D54');
    fillRect(body, w, h, 24 + shiftX, 32, 3, 10, '#291D54');
    fillRect(body, w, h, 18 + shiftX, 39, 4, 3, '#00F0FF');
    fillRect(body, w, h, 24 + shiftX, 39, 4, 3, '#00F0FF');
    body = applyPixelOutline(body, w, h, '#090714', false);
    cels[celKey('cs-body', frame.id)] = {
      id: `cel-csb-${idx}`,
      layerId: 'cs-body',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(body)
    };

    const blade = createEmptyBuffer(w, h);
    if (idx <= 3) {
      drawLine(blade, w, h, 27 + shiftX, 26 + bobY, 39 + shiftX, 14 + bobY, '#FF1E6E', 2);
      drawLine(blade, w, h, 27 + shiftX, 26 + bobY, 39 + shiftX, 14 + bobY, '#FFF0F6', 1);
    } else if (idx === 4) {

      fillCircle(blade, w, h, 26 + shiftX, 24, 5, '#00F0FF');
      fillCircle(blade, w, h, 26 + shiftX, 24, 2, '#FFF0F6');
    } else {

      strokeCircle(blade, w, h, 24, 24, 17, '#FF1E6E');
      strokeCircle(blade, w, h, 25, 24, 16, '#00F0FF');
      strokeCircle(blade, w, h, 25, 24, 15, '#FFF0F6');
      drawLine(blade, w, h, 12, 24, 44, 24, '#00F0FF', 3);
      drawLine(blade, w, h, 14, 24, 44, 24, '#FFF0F6', 1);
    }
    cels[celKey('cs-blade', frame.id)] = {
      id: `cel-csk-${idx}`,
      layerId: 'cs-blade',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(blade)
    };
  });

  return makeBaseProject({
    id: 'proj-cyber-samurai',
    name: 'Ciber-Samurái Neón 2099',
    width: w,
    height: h,
    layers,
    frames,
    cels,
    tags,
    paletteId: 'cyberneon-16'
  });
}

export function createJadeSanctuarySceneProject(): SpriteProject {
  const w = 128;
  const h = 80;
  const layers: SpriteLayer[] = [
    { id: 'js-sky', name: 'Cielo Crepuscular y Lunas', visible: true, locked: false, continuous: true, opacity: 255, blendMode: 'normal', colorTag: '#A855F7' },
    { id: 'js-mnt', name: 'Cordillera Lejana', visible: true, locked: false, continuous: true, opacity: 255, blendMode: 'normal', colorTag: '#38BDF8' },
    { id: 'js-isl', name: 'Isla Flotante y Cascada', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#10B981' },
    { id: 'js-tmp', name: 'Templo de Jade y Cerezo', visible: true, locked: false, continuous: true, opacity: 255, blendMode: 'normal', colorTag: '#F43F5E' },
    { id: 'js-fx', name: 'Luciérnagas y Pétalos', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#F59E0B' }
  ];
  const frames: SpriteFrame[] = [
    { id: 'jsf-1', durationMs: 160 },
    { id: 'jsf-2', durationMs: 160 },
    { id: 'jsf-3', durationMs: 160 },
    { id: 'jsf-4', durationMs: 160 }
  ];
  const tags: AnimationTag[] = [
    { id: 'jst-1', name: 'Brisa Nocturna', fromFrame: 0, toFrame: 3, direction: 'forward', color: '#10B981', repeat: 0 }
  ];

  const cels: Record<string, SpriteCel> = {};

  const sky = createEmptyBuffer(w, h);
  const skyBands = ['#0B0D13', '#181C26', '#30173D', '#58276E', '#8F2133', '#C9343E', '#F05B4F', '#F7C179'];
  for (let y = 0; y < h; y++) {
    const bandIdx = Math.min(skyBands.length - 1, Math.floor((y / h) * skyBands.length));
    const nextIdx = Math.min(skyBands.length - 1, bandIdx + 1);
    const localT = ((y / h) * skyBands.length) - bandIdx;
    for (let x = 0; x < w; x++) {
      const useNext = localT > 0.5 && (x + y) % 2 === 0;
      setPixel(sky, w, h, x, y, hexToRgba(skyBands[useNext ? nextIdx : bandIdx]));
    }
  }

  fillCircle(sky, w, h, 96, 24, 13, '#FFF0A8');
  fillCircle(sky, w, h, 93, 22, 11, '#F7C179');
  fillCircle(sky, w, h, 26, 16, 4, '#8FF2FF');

  const mnt = createEmptyBuffer(w, h);
  for (let x = 0; x < w; x++) {
    const peak1 = 48 + Math.round(Math.sin(x * 0.07) * 10 + Math.cos(x * 0.15) * 5);
    for (let y = peak1; y < h; y++) {
      setPixel(mnt, w, h, x, y, hexToRgba('#181C26'));
    }
    const peak2 = 58 + Math.round(Math.cos(x * 0.09) * 8);
    for (let y = peak2; y < h; y++) {
      setPixel(mnt, w, h, x, y, hexToRgba('#0B0D13'));
    }
  }

  const tmp = createEmptyBuffer(w, h);

  fillRect(tmp, w, h, 48, 30, 18, 12, '#59172A');
  fillRect(tmp, w, h, 50, 32, 14, 10, '#8F2133');

  fillRect(tmp, w, h, 55, 35, 4, 7, '#FFF0A8');

  drawLine(tmp, w, h, 43, 30, 71, 30, '#27451D', 2);
  drawLine(tmp, w, h, 45, 28, 69, 28, '#539E36', 2);
  drawLine(tmp, w, h, 46, 23, 68, 23, '#27451D', 2);
  drawLine(tmp, w, h, 49, 21, 65, 21, '#7ACC4B', 2);
  fillRect(tmp, w, h, 56, 16, 2, 5, '#F7C179');

  drawLine(tmp, w, h, 36, 41, 34, 29, '#59172A', 3);
  fillCircle(tmp, w, h, 32, 26, 7, '#C464DB');
  fillCircle(tmp, w, h, 37, 25, 6, '#F05B4F');
  fillCircle(tmp, w, h, 34, 23, 4, '#F5F8FF');

  frames.forEach((frame, idx) => {
    cels[celKey('js-sky', frame.id)] = {
      id: `cel-jss-${idx}`,
      layerId: 'js-sky',
      frameId: frame.id,
      linkedFrameId: idx > 0 ? frames[0].id : null,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(sky)
    };
    cels[celKey('js-mnt', frame.id)] = {
      id: `cel-jsm-${idx}`,
      layerId: 'js-mnt',
      frameId: frame.id,
      linkedFrameId: idx > 0 ? frames[0].id : null,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(mnt)
    };
    cels[celKey('js-tmp', frame.id)] = {
      id: `cel-jst-${idx}`,
      layerId: 'js-tmp',
      frameId: frame.id,
      linkedFrameId: idx > 0 ? frames[0].id : null,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(tmp)
    };

    const isl = createEmptyBuffer(w, h);

    fillRect(isl, w, h, 26, 41, 62, 4, '#539E36');
    fillRect(isl, w, h, 28, 40, 58, 2, '#A9E86B');

    for (let ry = 45; ry < 66; ry++) {
      const shrink = (ry - 45) * 1.35;
      const rx0 = Math.round(28 + shrink);
      const rw = Math.max(4, Math.round(58 - shrink * 2));
      fillRect(isl, w, h, rx0, ry, rw, 1, ry % 3 === 0 ? '#293040' : '#414C63');
    }

    fillRect(isl, w, h, 64, 42, 7, 38, '#1E6F8C');
    fillRect(isl, w, h, 65, 42, 5, 38, '#2B9EC2');
    for (let wy = 42; wy < 80; wy += 4) {
      const foamY = 42 + ((wy - 42 + idx) % 38);
      fillRect(isl, w, h, 65, foamY, 5, 2, '#8FF2FF');
      fillRect(isl, w, h, 66, foamY, 2, 1, '#F5F8FF');
    }

    fillCircle(isl, w, h, 67, 77, 5 + (idx % 2), '#8FF2FF');
    cels[celKey('js-isl', frame.id)] = {
      id: `cel-jsi-${idx}`,
      layerId: 'js-isl',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(isl)
    };

    const fx = createEmptyBuffer(w, h);
    const petals = [
      [24 + idx * 3, 30 + idx],
      [18 + idx * 2, 36 + idx * 2],
      [82 - idx * 2, 28 + idx],
      [90 - idx * 3, 46 - idx]
    ];
    for (const [px, py] of petals) {
      fillRect(fx, w, h, px, py, 2, 2, '#FFF0A8');
      setPixel(fx, w, h, px - 4, py + 3, hexToRgba('#C464DB'));
    }
    cels[celKey('js-fx', frame.id)] = {
      id: `cel-jsf-${idx}`,
      layerId: 'js-fx',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(fx)
    };
  });

  return makeBaseProject({
    id: 'proj-jade-sanctuary',
    name: 'Santuario Flotante de Jade',
    width: w,
    height: h,
    layers,
    frames,
    cels,
    tags,
    paletteId: 'tesela-32'
  });
}

export function createMechaTitanProject(): SpriteProject {
  const w = 64;
  const h = 64;
  const layers: SpriteLayer[] = [
    { id: 'mt-jets', name: 'Propulsores Termales', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#F59E0B' },
    { id: 'mt-body', name: 'Chasis Blindado', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#38BDF8' },
    { id: 'mt-core', name: 'Reactor Cian', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#10B981' },
    { id: 'mt-gun', name: 'Cañón de Riel', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#F43F5E' }
  ];
  const frames: SpriteFrame[] = [
    { id: 'mtf-1', durationMs: 130 },
    { id: 'mtf-2', durationMs: 130 },
    { id: 'mtf-3', durationMs: 130 },
    { id: 'mtf-4', durationMs: 90 },
    { id: 'mtf-5', durationMs: 150 }
  ];
  const tags: AnimationTag[] = [
    { id: 'mtt-1', name: 'Propulsión', fromFrame: 0, toFrame: 2, direction: 'pingpong', color: '#38BDF8', repeat: 0 },
    { id: 'mtt-2', name: 'Cañón Plasma', fromFrame: 3, toFrame: 4, direction: 'forward', color: '#F59E0B', repeat: 0 }
  ];

  const cels: Record<string, SpriteCel> = {};

  frames.forEach((frame, idx) => {
    const hoverY = idx === 1 ? -2 : idx === 2 ? -1 : 0;
    const recoilX = idx === 4 ? -2 : 0;

    const jets = createEmptyBuffer(w, h);
    const flameLen = 6 + (idx % 3) * 3;
    fillRect(jets, w, h, 21 + recoilX, 46 + hoverY, 5, flameLen, '#2B9EC2');
    fillRect(jets, w, h, 22 + recoilX, 46 + hoverY, 3, flameLen - 2, '#8FF2FF');
    fillRect(jets, w, h, 36 + recoilX, 46 + hoverY, 5, flameLen, '#2B9EC2');
    fillRect(jets, w, h, 37 + recoilX, 46 + hoverY, 3, flameLen - 2, '#8FF2FF');
    cels[celKey('mt-jets', frame.id)] = {
      id: `cel-mtj-${idx}`,
      layerId: 'mt-jets',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(jets)
    };

    let body = createEmptyBuffer(w, h);

    fillRect(body, w, h, 14 + recoilX, 16 + hoverY, 10, 14, '#414C63');
    fillRect(body, w, h, 16 + recoilX, 18 + hoverY, 6, 4, '#C9343E');
    fillRect(body, w, h, 38 + recoilX, 16 + hoverY, 10, 14, '#414C63');
    fillRect(body, w, h, 40 + recoilX, 18 + hoverY, 6, 4, '#C9343E');

    fillRect(body, w, h, 22 + recoilX, 18 + hoverY, 18, 18, '#637291');
    fillRect(body, w, h, 24 + recoilX, 20 + hoverY, 14, 12, '#92A3C4');
    fillRect(body, w, h, 26 + recoilX, 13 + hoverY, 10, 6, '#414C63');

    fillRect(body, w, h, 20 + recoilX, 36 + hoverY, 7, 11, '#293040');
    fillRect(body, w, h, 35 + recoilX, 36 + hoverY, 7, 11, '#293040');
    fillRect(body, w, h, 19 + recoilX, 44 + hoverY, 9, 4, '#637291');
    fillRect(body, w, h, 34 + recoilX, 44 + hoverY, 9, 4, '#637291');
    body = applyPixelOutline(body, w, h, '#0B0D13', false);
    cels[celKey('mt-body', frame.id)] = {
      id: `cel-mtb-${idx}`,
      layerId: 'mt-body',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(body)
    };

    const core = createEmptyBuffer(w, h);
    fillRect(core, w, h, 28 + recoilX, 15 + hoverY, 6, 2, '#8FF2FF');
    fillCircle(core, w, h, 31 + recoilX, 26 + hoverY, idx >= 3 ? 5 : 4, '#2B9EC2');
    fillCircle(core, w, h, 31 + recoilX, 26 + hoverY, 2, '#F5F8FF');
    cels[celKey('mt-core', frame.id)] = {
      id: `cel-mtc-${idx}`,
      layerId: 'mt-core',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(core)
    };

    const gun = createEmptyBuffer(w, h);
    fillRect(gun, w, h, 42 + recoilX, 25 + hoverY, 12, 5, '#293040');
    fillRect(gun, w, h, 44 + recoilX, 26 + hoverY, 9, 2, '#4FD0EB');
    if (idx === 3) {
      fillCircle(gun, w, h, 55, 27 + hoverY, 4, '#8FF2FF');
    } else if (idx === 4) {
      fillRect(gun, w, h, 52, 24 + hoverY, 12, 7, '#2B9EC2');
      fillRect(gun, w, h, 52, 25 + hoverY, 12, 5, '#8FF2FF');
      fillRect(gun, w, h, 52, 26 + hoverY, 12, 3, '#F5F8FF');
    }
    cels[celKey('mt-gun', frame.id)] = {
      id: `cel-mtg-${idx}`,
      layerId: 'mt-gun',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(gun)
    };
  });

  return makeBaseProject({
    id: 'proj-mecha-titan',
    name: 'Mecha Titán Aegis-04',
    width: w,
    height: h,
    layers,
    frames,
    cels,
    tags,
    paletteId: 'tesela-32'
  });
}

export function createAstralSorceressProject(): SpriteProject {
  const w = 48;
  const h = 48;
  const layers: SpriteLayer[] = [
    { id: 'as-ring', name: 'Círculo Arcano', visible: true, locked: false, continuous: false, opacity: 220, blendMode: 'normal', colorTag: '#A855F7' },
    { id: 'as-robe', name: 'Manto Estelar', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#A855F7' },
    { id: 'as-body', name: 'Hechicera', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#38BDF8' },
    { id: 'as-orbs', name: 'Orbes del Eclipse', visible: true, locked: false, continuous: false, opacity: 255, blendMode: 'normal', colorTag: '#F59E0B' }
  ];
  const frames: SpriteFrame[] = [
    { id: 'asf-1', durationMs: 130 },
    { id: 'asf-2', durationMs: 130 },
    { id: 'asf-3', durationMs: 130 },
    { id: 'asf-4', durationMs: 110 },
    { id: 'asf-5', durationMs: 110 },
    { id: 'asf-6', durationMs: 140 }
  ];
  const tags: AnimationTag[] = [
    { id: 'ast-1', name: 'Levitación', fromFrame: 0, toFrame: 2, direction: 'pingpong', color: '#C464DB', repeat: 0 },
    { id: 'ast-2', name: 'Conjuro Astral', fromFrame: 3, toFrame: 5, direction: 'forward', color: '#FFF0A8', repeat: 0 }
  ];

  const cels: Record<string, SpriteCel> = {};

  frames.forEach((frame, idx) => {
    const floatY = idx === 1 || idx === 4 ? -2 : idx === 2 || idx === 5 ? -1 : 0;

    const ring = createEmptyBuffer(w, h);
    strokeCircle(ring, w, h, 24, 24, 17, '#58276E');
    strokeCircle(ring, w, h, 24, 24, 15, '#893DA3');
    for (let k = 0; k < 4; k++) {
      const angle = ((idx * 30 + k * 90) * Math.PI) / 180;
      const rx = Math.round(24 + Math.cos(angle) * 16);
      const ry = Math.round(24 + Math.sin(angle) * 16);
      fillRect(ring, w, h, rx - 1, ry - 1, 3, 3, '#C464DB');
    }
    cels[celKey('as-ring', frame.id)] = {
      id: `cel-asr-${idx}`,
      layerId: 'as-ring',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(ring)
    };

    let robe = createEmptyBuffer(w, h);
    drawLine(robe, w, h, 24, 20 + floatY, 16, 38 + floatY, '#30173D', 7);
    drawLine(robe, w, h, 24, 20 + floatY, 32, 38 + floatY, '#58276E', 7);
    fillRect(robe, w, h, 18, 36 + floatY, 13, 4, '#893DA3');
    robe = applyPixelOutline(robe, w, h, '#0B0D13', false);
    cels[celKey('as-robe', frame.id)] = {
      id: `cel-asrb-${idx}`,
      layerId: 'as-robe',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(robe)
    };

    let body = createEmptyBuffer(w, h);

    drawLine(body, w, h, 14, 15 + floatY, 34, 15 + floatY, '#30173D', 2);
    drawLine(body, w, h, 18, 13 + floatY, 30, 13 + floatY, '#58276E', 2);
    drawLine(body, w, h, 21, 8 + floatY, 27, 13 + floatY, '#893DA3', 4);
    fillRect(body, w, h, 19, 14 + floatY, 10, 1, '#F7C179');

    fillRect(body, w, h, 21, 16 + floatY, 6, 5, '#F5F8FF');
    fillRect(body, w, h, 22, 18 + floatY, 2, 2, '#4FD0EB');
    fillRect(body, w, h, 25, 18 + floatY, 2, 2, '#4FD0EB');

    drawLine(body, w, h, 34, 12 + floatY, 34, 38 + floatY, '#F7C179', 2);
    strokeCircle(body, w, h, 34, 11 + floatY, 3, '#FFF0A8');
    body = applyPixelOutline(body, w, h, '#0B0D13', false);
    cels[celKey('as-body', frame.id)] = {
      id: `cel-asb-${idx}`,
      layerId: 'as-body',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(body)
    };

    const orbs = createEmptyBuffer(w, h);
    const orbRadius = idx >= 3 ? 3 : 2;
    fillCircle(orbs, w, h, 13, 22 + floatY, orbRadius, '#4FD0EB');
    fillCircle(orbs, w, h, 34, 11 + floatY, orbRadius, '#FFF0A8');
    if (idx >= 4) {
      strokeCircle(orbs, w, h, 24, 24 + floatY, 20, '#8FF2FF');
    }
    cels[celKey('as-orbs', frame.id)] = {
      id: `cel-aso-${idx}`,
      layerId: 'as-orbs',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(orbs)
    };
  });

  return makeBaseProject({
    id: 'proj-astral-sorceress',
    name: 'Hechicera Astral del Eclipse',
    width: w,
    height: h,
    layers,
    frames,
    cels,
    tags,
    paletteId: 'tesela-32'
  });
}

export function createValkyrieSeraphProject(): SpriteProject {
  const w = 80;
  const h = 80;
  const layers: SpriteLayer[] = [
    {
      id: 'vs-halo',
      name: 'Halo Solar y Runas',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 215,
      blendMode: 'addition',
      colorTag: '#F59E0B'
    },
    {
      id: 'vs-wings',
      name: 'Seis Alas Celestiales',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'normal',
      colorTag: '#38BDF8'
    },
    {
      id: 'vs-cape',
      name: 'Manto Real Carmesí',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'normal',
      colorTag: '#F43F5E'
    },
    {
      id: 'vs-armor',
      name: 'Armadura Valkiria y Yelmo',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'normal',
      colorTag: '#EAB308'
    },
    {
      id: 'vs-spear',
      name: 'Lanza Astral y Rayos',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'screen',
      colorTag: '#38BDF8'
    }
  ];

  const frames: SpriteFrame[] = [
    { id: 'vsf-1', durationMs: 105 },
    { id: 'vsf-2', durationMs: 105 },
    { id: 'vsf-3', durationMs: 105 },
    { id: 'vsf-4', durationMs: 105 },
    { id: 'vsf-5', durationMs: 85 },
    { id: 'vsf-6', durationMs: 85 },
    { id: 'vsf-7', durationMs: 95 },
    { id: 'vsf-8', durationMs: 115 }
  ];

  const tags: AnimationTag[] = [
    { id: 'vst-1', name: 'Vuelo Serafín', fromFrame: 0, toFrame: 3, direction: 'forward', color: '#38BDF8', repeat: 0 },
    { id: 'vst-2', name: 'Juicio Solar', fromFrame: 4, toFrame: 7, direction: 'forward', color: '#F59E0B', repeat: 0 }
  ];

  const cels: Record<string, SpriteCel> = {};

  frames.forEach((frame, idx) => {
    const hoverY = Math.round(Math.sin((idx / 8) * Math.PI * 2) * 3);
    const wingSpread = Math.round(Math.cos((idx / 8) * Math.PI * 2) * 5);

    const halo = createEmptyBuffer(w, h);
    strokeCircle(halo, w, h, 40, 34 + hoverY, 26, '#8A4820');
    strokeCircle(halo, w, h, 40, 34 + hoverY, 24, '#F59E0B');
    strokeCircle(halo, w, h, 40, 34 + hoverY, 22, '#FFF0A8');
    for (let r = 0; r < 8; r++) {
      const ang = ((idx * 22.5 + r * 45) * Math.PI) / 180;
      const rx = Math.round(40 + Math.cos(ang) * 28);
      const ry = Math.round(34 + hoverY + Math.sin(ang) * 28);
      fillRect(halo, w, h, rx - 1, ry - 1, 3, 3, r % 2 === 0 ? '#FFF0A8' : '#4FD0EB');
    }
    cels[celKey('vs-halo', frame.id)] = {
      id: `cel-vsh-${idx}`,
      layerId: 'vs-halo',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(halo)
    };

    let wings = createEmptyBuffer(w, h);
    drawLine(wings, w, h, 36, 30 + hoverY, 10 - wingSpread, 12 + hoverY - wingSpread, '#F5F8FF', 5);
    drawLine(wings, w, h, 34, 32 + hoverY, 12 - wingSpread, 18 + hoverY - wingSpread, '#4FD0EB', 3);
    drawLine(wings, w, h, 44, 30 + hoverY, 70 + wingSpread, 12 + hoverY - wingSpread, '#F5F8FF', 5);
    drawLine(wings, w, h, 46, 32 + hoverY, 68 + wingSpread, 18 + hoverY - wingSpread, '#4FD0EB', 3);

    drawLine(wings, w, h, 36, 36 + hoverY, 8 - wingSpread, 34 + hoverY, '#D7E1F2', 4);
    drawLine(wings, w, h, 35, 37 + hoverY, 11 - wingSpread, 38 + hoverY, '#F7C179', 2);
    drawLine(wings, w, h, 44, 36 + hoverY, 72 + wingSpread, 34 + hoverY, '#D7E1F2', 4);
    drawLine(wings, w, h, 45, 37 + hoverY, 69 + wingSpread, 38 + hoverY, '#F7C179', 2);

    drawLine(wings, w, h, 37, 42 + hoverY, 15, 56 + hoverY + Math.floor(wingSpread / 2), '#92A3C4', 4);
    drawLine(wings, w, h, 43, 42 + hoverY, 65, 56 + hoverY + Math.floor(wingSpread / 2), '#92A3C4', 4);
    wings = applyPixelOutline(wings, w, h, '#0B0D13', false);
    cels[celKey('vs-wings', frame.id)] = {
      id: `cel-vsw-${idx}`,
      layerId: 'vs-wings',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(wings)
    };

    let cape = createEmptyBuffer(w, h);
    const waveX = (idx % 4) - 1;
    drawLine(cape, w, h, 40, 34 + hoverY, 27 + waveX, 64 + hoverY, '#8F1E2B', 8);
    drawLine(cape, w, h, 40, 34 + hoverY, 53 + waveX, 64 + hoverY, '#C9343E', 8);
    fillRect(cape, w, h, 28 + waveX, 61 + hoverY, 24, 4, '#F7C179');
    cape = applyPixelOutline(cape, w, h, '#0B0D13', false);
    cels[celKey('vs-cape', frame.id)] = {
      id: `cel-vsc-${idx}`,
      layerId: 'vs-cape',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(cape)
    };

    let armor = createEmptyBuffer(w, h);
    fillRect(armor, w, h, 35, 31 + hoverY, 10, 14, '#D7E1F2');
    fillRect(armor, w, h, 37, 33 + hoverY, 6, 10, '#F7C179');
    fillRect(armor, w, h, 39, 35 + hoverY, 2, 6, '#4FD0EB');
    fillRect(armor, w, h, 31, 30 + hoverY, 5, 5, '#F59E0B');
    fillRect(armor, w, h, 44, 30 + hoverY, 5, 5, '#F59E0B');
    fillRect(armor, w, h, 36, 45 + hoverY, 3, 14, '#92A3C4');
    fillRect(armor, w, h, 41, 45 + hoverY, 3, 14, '#92A3C4');
    fillRect(armor, w, h, 36, 56 + hoverY, 3, 5, '#F7C179');
    fillRect(armor, w, h, 41, 56 + hoverY, 3, 5, '#F7C179');

    fillRect(armor, w, h, 36, 21 + hoverY, 8, 9, '#F5F8FF');
    fillRect(armor, w, h, 37, 24 + hoverY, 6, 3, '#4FD0EB');
    drawLine(armor, w, h, 35, 22 + hoverY, 30, 15 + hoverY, '#FFF0A8', 2);
    drawLine(armor, w, h, 45, 22 + hoverY, 50, 15 + hoverY, '#FFF0A8', 2);
    armor = applyPixelOutline(armor, w, h, '#0B0D13', false);
    cels[celKey('vs-armor', frame.id)] = {
      id: `cel-vsa-${idx}`,
      layerId: 'vs-armor',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(armor)
    };

    const spear = createEmptyBuffer(w, h);
    const spearY = idx >= 4 ? hoverY - 4 : hoverY;
    drawLine(spear, w, h, 54, 10 + spearY, 26, 66 + spearY, '#F7C179', 2);
    drawLine(spear, w, h, 54, 10 + spearY, 60, 4 + spearY, '#8FF2FF', 3);
    drawLine(spear, w, h, 51, 13 + spearY, 56, 4 + spearY, '#FFF0A8', 2);
    if (idx >= 4) {
      strokeCircle(spear, w, h, 57, 7 + spearY, 7 + (idx - 4) * 3, '#8FF2FF');
      drawLine(spear, w, h, 57, 7 + spearY, 74, 20 + (idx % 3) * 6, '#FFF0A8', 2);
      drawLine(spear, w, h, 57, 7 + spearY, 12, 18 + (idx % 2) * 8, '#4FD0EB', 2);
    }
    cels[celKey('vs-spear', frame.id)] = {
      id: `cel-vss-${idx}`,
      layerId: 'vs-spear',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(spear)
    };
  });

  return makeBaseProject({
    id: 'proj-valkyrie-seraph',
    name: 'Serafín Valkiria del Eclipse',
    width: w,
    height: h,
    layers,
    frames,
    cels,
    tags,
    paletteId: 'tesela-32'
  });
}

export function createAbyssalLeviathanProject(): SpriteProject {
  const w = 96;
  const h = 64;
  const layers: SpriteLayer[] = [
    {
      id: 'al-trench',
      name: 'Fosa Abisal y Cristales',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 245,
      blendMode: 'normal',
      colorTag: '#1E6F8C'
    },
    {
      id: 'al-body',
      name: 'Cuerpo Serpentino Acorazado',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'normal',
      colorTag: '#38BDF8'
    },
    {
      id: 'al-head',
      name: 'Cabeza Colosal y Fauces',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'normal',
      colorTag: '#10B981'
    },
    {
      id: 'al-bio',
      name: 'Runas Bioluminiscentes',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 255,
      blendMode: 'addition',
      colorTag: '#38BDF8'
    },
    {
      id: 'al-vortex',
      name: 'Vórtice Hidro-Plasma',
      visible: true,
      locked: false,
      continuous: false,
      opacity: 240,
      blendMode: 'screen',
      colorTag: '#A855F7'
    }
  ];

  const frames: SpriteFrame[] = [
    { id: 'alf-1', durationMs: 110 },
    { id: 'alf-2', durationMs: 110 },
    { id: 'alf-3', durationMs: 110 },
    { id: 'alf-4', durationMs: 110 },
    { id: 'alf-5', durationMs: 90 },
    { id: 'alf-6', durationMs: 90 },
    { id: 'alf-7', durationMs: 90 },
    { id: 'alf-8', durationMs: 115 }
  ];

  const tags: AnimationTag[] = [
    { id: 'alt-1', name: 'Nado Abisal', fromFrame: 0, toFrame: 3, direction: 'forward', color: '#38BDF8', repeat: 0 },
    { id: 'alt-2', name: 'Rugido de Marea', fromFrame: 4, toFrame: 7, direction: 'forward', color: '#10B981', repeat: 0 }
  ];

  const cels: Record<string, SpriteCel> = {};

  frames.forEach((frame, idx) => {
    const phase = (idx / 8) * Math.PI * 2;

    const trench = createEmptyBuffer(w, h);
    fillRect(trench, w, h, 0, 0, w, h, '#090D18');
    fillRect(trench, w, h, 0, 46, w, 18, '#101829');
    for (let cx = 8; cx < w - 8; cx += 18) {
      drawLine(trench, w, h, cx, 62, cx + 3, 48 - (cx % 7), '#1E6F8C', 3);
      drawLine(trench, w, h, cx + 1, 56, cx + 3, 49 - (cx % 7), '#4FD0EB', 1);
    }
    cels[celKey('al-trench', frame.id)] = {
      id: `cel-alt-${idx}`,
      layerId: 'al-trench',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(trench)
    };

    let body = createEmptyBuffer(w, h);
    let bio = createEmptyBuffer(w, h);
    for (let seg = 0; seg < 11; seg++) {
      const sx = 12 + seg * 5;
      const sy = Math.round(36 + Math.sin(phase + seg * 0.62) * 9);
      const radius = seg < 2 ? 4 : seg < 8 ? 6 : 5;
      fillCircle(body, w, h, sx, sy, radius, seg % 2 === 0 ? '#183C52' : '#1E6F8C');
      fillCircle(body, w, h, sx, sy - 1, Math.max(2, radius - 2), '#2B9EC2');
      drawLine(body, w, h, sx, sy - radius, sx - 2, sy - radius - 4, '#63C74D', 2);
      fillRect(bio, w, h, sx - 1, sy - 1, 2, 2, seg % 2 === 0 ? '#8FF2FF' : '#A9E86B');
    }
    body = applyPixelOutline(body, w, h, '#0B0D13', false);
    cels[celKey('al-body', frame.id)] = {
      id: `cel-alb-${idx}`,
      layerId: 'al-body',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(body)
    };

    const headY = Math.round(28 + Math.sin(phase + 5.5) * 6);
    let head = createEmptyBuffer(w, h);
    fillCircle(head, w, h, 68, headY, 9, '#1E6F8C');
    fillRect(head, w, h, 68, headY - 6, 13, 7, '#2B9EC2');
    const jawDrop = idx >= 4 ? 4 : 1;
    fillRect(head, w, h, 69, headY + 1 + jawDrop, 11, 4, '#183C52');
    drawLine(head, w, h, 65, headY - 7, 56, headY - 15, '#FFF0A8', 3);
    drawLine(head, w, h, 62, headY - 5, 53, headY - 11, '#4FD0EB', 2);
    fillRect(head, w, h, 72, headY - 4, 3, 2, '#FFF0A8');
    fillRect(bio, w, h, 72, headY - 4, 3, 2, '#8FF2FF');
    head = applyPixelOutline(head, w, h, '#0B0D13', false);

    cels[celKey('al-head', frame.id)] = {
      id: `cel-alh-${idx}`,
      layerId: 'al-head',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(head)
    };

    cels[celKey('al-bio', frame.id)] = {
      id: `cel-albi-${idx}`,
      layerId: 'al-bio',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(bio)
    };

    const vortex = createEmptyBuffer(w, h);
    if (idx >= 4) {
      const vx = 85;
      const vy = headY;
      const vr = 5 + (idx - 4) * 2;
      strokeCircle(vortex, w, h, vx, vy, vr, '#4FD0EB');
      strokeCircle(vortex, w, h, vx, vy, Math.max(2, vr - 3), '#8FF2FF');
      fillCircle(vortex, w, h, vx, vy, 2, '#F5F8FF');
    }
    for (let b = 0; b < 5; b++) {
      const bx = (18 + b * 17 + idx * 3) % (w - 8);
      const by = (54 - idx * 5 - b * 9 + 64) % 56;
      fillRect(vortex, w, h, bx, by, 2, 2, '#8FF2FF');
    }
    cels[celKey('al-vortex', frame.id)] = {
      id: `cel-alv-${idx}`,
      layerId: 'al-vortex',
      frameId: frame.id,
      opacity: 255,
      offsetX: 0,
      offsetY: 0,
      pixelsBase64: bufferToBase64(vortex)
    };
  });

  return makeBaseProject({
    id: 'proj-abyssal-leviathan',
    name: 'Leviatán Abisal Bioluminiscente',
    width: w,
    height: h,
    layers,
    frames,
    cels,
    tags,
    paletteId: 'tesela-32'
  });
}

export function getAllSampleGalleryWorks(): SpriteProject[] {
  return [
    createValkyrieSeraphProject(),
    createAbyssalLeviathanProject(),
    createCrimsonDragonProject(),
    createCyberSamuraiProject(),
    createJadeSanctuarySceneProject(),
    createMechaTitanProject(),
    createAstralSorceressProject(),
    createStarterAnimatedKnightProject()
  ];
}
