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
