const assert = require('node:assert/strict');
const { computeMagicWandBounds, floodFillClient } = require('../dist-backend/editor/pixelCore');
const { polygon, warp } = require('../dist-backend/editor/selection');
const bytes = new Uint8ClampedArray(36);
for (let i = 0; i < 9; i++) bytes.set([i === 4 ? 100 : 255, 0, 0, 255], 4 * i);
const ring = computeMagicWandBounds(bytes, 3, 3, 0, 0);
assert.deepEqual([...ring.mask], [1, 1, 1, 1, 0, 1, 1, 1, 1]);
const sample = bytes.slice();
assert.equal(
  floodFillClient(sample, 3, 3, 0, 0, { r: 0, g: 50, b: 10, a: 255 }, 255, true, 'none', undefined, {
    selectionBounds: ring,
  }),
  8,
);
assert.equal(sample[16], 100);
const tri = polygon(
  [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 0, y: 3 },
  ],
  3,
  3,
);
assert.equal(tri.mask[8], 0);
assert.equal(tri.mask[4], 1);
const pose = { x: 1.5, y: 1.5, width: 3, height: 3, angle: 0 };
assert.deepEqual(warp(bytes, 3, 3, ring, pose), bytes);
assert.deepEqual(warp(bytes, 3, 3, ring, { ...pose, angle: Math.PI / 2 }), bytes);
const moved = warp(bytes, 3, 3, ring, { ...pose, x: 2.5 });
assert.equal(moved[3], 0);
assert.equal(moved[16], 255);
assert.equal(bytes[16], 100);
console.log('OK · Máscara irregular, relleno, lazo, rotación y desplazamiento');
const core = require('../dist-backend/editor/pixelCore');
const {
  combine,
  brushFrom,
  recording,
  maskFrom,
  bezier,
  variant,
  removeFrame,
} = require('../dist-backend/editor/creative');
const { compositeFrame } = require('../dist-backend/backend/rasterEngine');
const {
  exportProjectAnimatedGif,
  exportProjectSinglePng,
  decodePng,
} = require('../dist-backend/backend/codecs');
const p = core.createBlankProjectClient('Test', 3, 3);
const l = p.layers[0],
  f = p.frames[0],
  k = core.celKey(l.id, f.id);
p.cels[k].pixelsBase64 = core.bytesToBase64(bytes);
l.mask = maskFrom(ring, 3, 3);
const visible = core.compositeFrameClient(p, 0);
assert.equal(visible[19], 0);
assert.equal(visible[3], 255);
assert.deepEqual([...visible], [...compositeFrame(p, 0)]);
const png = decodePng(exportProjectSinglePng(p, { scale: 1, frameIndex: 0, onlyVisibleLayers: true }));
assert.equal(png.rgba[19], 0);
const scaled = core.scaleProjectNearestClient(p, 6, 6);
assert.equal(core.compositeFrameClient(scaled, 0)[(2 * 6 + 2) * 4 + 3], 0);
const restored = core.cropProjectToBoundsClient(core.resizeProjectCanvasClient(p, 5, 5, 0, 0), {
  x: 1,
  y: 1,
  w: 3,
  h: 3,
});
assert.deepEqual(core.compositeFrameClient(restored, 0), visible);
assert.equal(brushFrom(ring, 3, bytes).length, 8);
const center = { x: 1, y: 1, w: 1, h: 1 };
const all = combine(ring, center, 'add', 3, 3);
assert.equal(all.mask[4], 1);
assert.deepEqual(combine(all, center, 'subtract', 3, 3).mask, ring.mask);
const pts = bezier([
  { x: 1, y: 1 },
  { x: 12, y: 0 },
  { x: 2, y: 12 },
  { x: 8, y: 10 },
]);
assert.deepEqual(pts[0], { x: 1, y: 1 });
assert.deepEqual(pts.at(-1), { x: 12, y: 0 });
const copy = variant(p, 120);
assert.equal(core.compositeFrameClient(copy, 0)[1], 255);
assert.deepEqual(core.compositeFrameClient(p, 0), visible);
const film = recording(p, [visible, bytes].map(core.bytesToBase64), 90);
assert.equal(
  exportProjectAnimatedGif(film, { scale: 1, loop: true, onlyVisibleLayers: true }).subarray(0, 6).toString(),
  'GIF89a',
);
film.cels['film::f1'].linkedFrameId = 'f0';
const single = removeFrame(film, 0);
assert.equal(single.frames.length, 1);
assert.deepEqual(core.compositeFrameClient(single, 0), visible);
assert.equal(Object.keys(single.cels).length, 1);
console.log('OK · Máscaras, escala, recorte, PNG, curvas, variantes, GIF y celdas vinculadas');
