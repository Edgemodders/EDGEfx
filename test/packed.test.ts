// The packed copy of an emitter (src/particles/packed.ts). Every value here is made up: nothing comes
// from the game. tools/probes/packed-check.mjs compares the packer with a real game.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curveAt, packModules, sampleTimes } from '../src/particles/packed.ts';

const FLAT = 0;
const MESH = 7;
const vec = (X: number, Y: number, Z: number, W = 0) => ({ $type: 'Vector4', X, Y, Z, W });
const fixed = (value: number) => ({ $type: 'CEvaluatorFloatConst', value });
const between = (min: number, max: number) => ({ $type: 'CEvaluatorFloatRandomUniform', min, max });
const module = (name: string, rest: object) => ({ $type: `CParticle${name}`, isEnabled: 1, ...rest });
const life = (value: object) => module('InitializerLifeTime', { lifeTime: value });
const size = (rest: object, scale = 1) => module('InitializerSize', { scale, size: { $type: 'CEvaluatorVectorRandomUniform', freeAxes: 'FVA_Three', lockX: 0, lockY: 0, lockZ: 0, lockW: 0, min: vec(1, 2, 3), max: vec(4, 5, 6), ...rest } });
const pack = (modules: unknown[], vertexDrawerType = FLAT) => packModules({ vertexDrawerType, modules });
const floats = (b: Buffer, at: number, count: number) => Array.from({ length: count }, (_, i) => b.readFloatLE(at + 4 * i));
const head = (b: Buffer, at: number) => [b.readUInt16LE(at), b.readUInt16LE(at + 2)];

test('a constant is a record of two equal samples, under its own bit', () => {
  const p = pack([life(fixed(2))]);
  assert.equal(p.data.toString('hex'), '02000c000000004000000040');
  assert.equal(p.initializerSetMask, 1n << 4n);
  assert.equal(p.modifOffset, 12);
});

test('a random value is its lowest and highest, under the next bit', () => {
  const p = pack([life(between(1, 3))]);
  assert.deepEqual(floats(p.data, 4, 2), [1, 3]);
  assert.equal(p.initializerSetMask, 1n << 5n);
});

test('a size is scaled, two wide on a flat particle and three on a mesh', () => {
  const flat = pack([size({}, 2)]);
  assert.deepEqual(head(flat.data, 0), [2, 20]);
  assert.deepEqual(floats(flat.data, 4, 4), [2, 4, 8, 10]);
  assert.equal(flat.initializerSetMask, 1n << 17n);
  const mesh = pack([size({}, 2)], MESH);
  assert.deepEqual(floats(mesh.data, 4, 6), [2, 4, 6, 8, 10, 12]);
  assert.equal(mesh.initializerSetMask, 1n << 19n);
});

test('free axes: one repeats x, two repeat y in z; the byte after a random size holds the locks', () => {
  const one = pack([size({ freeAxes: 'FVA_One', lockX: 1 })], MESH);
  assert.deepEqual(floats(one.data, 4, 6), [1, 1, 1, 4, 4, 4]);
  assert.equal(one.data[28], 3);
  const two = pack([size({ freeAxes: 'FVA_Two', lockY: 1, lockZ: 1 })], MESH);
  assert.deepEqual(floats(two.data, 4, 6), [1, 2, 2, 4, 5, 5]);
  assert.equal(two.data[28], 12);
});

test('modules are written by bit, whatever their order, with the over-life ones from modifOffset', () => {
  const drag = module('ModificatorDrag', { scale: 3, dragCoefficient: fixed(1) });
  const alpha = module('ModificatorAlphaOverLife', { modulate: 1, alpha: { $type: 'CEvaluatorFloatStartEnd', start: 1, end: 0 } });
  const p = pack([drag, alpha, life(fixed(2))]);
  assert.equal(p.modifOffset, 12);
  assert.equal(p.modifierSetMask, (1n << 5n) | (1n << 32n));
  assert.deepEqual(floats(p.data, 16, 2), [1, 0]); // alpha, bit 5
  assert.equal(p.data.readFloatLE(24), 3); // drag's scale, bit 32, not multiplied in
  assert.deepEqual(floats(p.data, 32, 2), [1, 1]);
});

test('a module that is off is left out, and so is a turn the drawer has no use for', () => {
  const off = { ...life(fixed(2)), isEnabled: 0 };
  const turn = module('InitializerRotation', { rotation: fixed(1) });
  assert.equal(pack([off]).data.length, 0);
  assert.equal(pack([turn]).data.length, 12);
  assert.equal(pack([turn], MESH).data.length, 0);
});

test('handles are opened', () => {
  const p = pack([{ HandleId: '3', Data: { ...life({ HandleId: '4', Data: fixed(2) }) } }]);
  assert.deepEqual(floats(p.data, 4, 2), [2, 2]);
});

test('sample times add the step up and start at 0', () => {
  const times = sampleTimes(16);
  assert.equal(times.length, 16);
  assert.equal(times[0], 0);
  assert.ok(Math.abs(times[15] - 1) < 1e-6);
});

const curve = (InterpolationType: string, points: [number, number][]) => ({ InterpolationType, Elements: points.map(([Point, Value]) => ({ Point, Value })) });
test('curves: held before the first knot and after the last, and each kind in between', () => {
  assert.deepEqual(curveAt(curve('Linear', [[0.25, 2], [0.75, 4]]), 0), [2]);
  assert.deepEqual(curveAt(curve('Linear', [[0.25, 2], [0.75, 4]]), 1), [4]);
  assert.deepEqual(curveAt(curve('Linear', [[0.25, 2], [0.75, 4]]), 0.5), [3]);
  assert.deepEqual(curveAt(curve('Constant', [[0, 2], [1, 4]]), 0.5), [2]);
  assert.deepEqual(curveAt(curve('BezierQuadratic', [[0, 0], [0.5, 1], [1, 0]]), 0.5), [0.5]);
  assert.deepEqual(curveAt(curve('BezierCubic', [[0, 0], [0.3, 1], [0.6, 1], [1, 0]]), 0.5), [0.75]);
  assert.deepEqual(curveAt(curve('Hermite', [[0, 1], [0.3, 0], [0.6, 0], [1, 3]]), 0.5), [2]);
});

test('a colour curve is kept between 0 and 1', () => {
  const color = { $type: 'CEvaluatorColorCurve', numberOfCurveSamples: 2, curves: { InterpolationType: 'Linear', Elements: [{ Point: 0, Value: vec(-1, 0.5, 5) }, { Point: 1, Value: vec(-1, 0.5, 5) }] } };
  const p = pack([module('ModificatorColorOverLife', { modulate: 1, color })]);
  assert.deepEqual(floats(p.data, 4, 3), [0, 0.5, 1]);
});

test('an unknown module is refused by name', () => {
  assert.throws(() => pack([module('ModificatorVectorFieldAttractor', {})]), /cannot pack this module yet: CParticleModificatorVectorFieldAttractor/);
});
