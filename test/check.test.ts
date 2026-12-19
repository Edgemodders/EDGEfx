// Checking an emitter's packed copy against its readable side (src/particles/check.ts). Every value is made up.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import { checkPage } from '../src/effects/checkHtml.ts';
import { test } from 'node:test';
import { checkEmitter, checkFile, moduleName, report } from '../src/particles/check.ts';
import { packModules } from '../src/particles/packed.ts';

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const fixed = (value: number) => ({ $type: 'CEvaluatorFloatConst', value });
const range = (min: number, max: number) => ({ $type: 'CEvaluatorFloatRandomUniform', min, max });
const curve = (points: [number, number][]) => ({ $type: 'CEvaluatorFloatCurve', numberOfCurveSamples: 16, curves: { InterpolationType: 'Linear', Elements: points.map(([Point, Value]) => ({ Point, Value })) } });
const on = (type: string, rest: object) => ({ $type: `CParticle${type}`, isEnabled: 1, ...rest });
const DELAY = { emitterDelay: 0 };
const DURATION = { emitterDuration: 1 };

/** A flash whose two sides agree: it lives 0.348 s and fades over its life. */
function flash(version = 12) {
  const modules = [on('InitializerLifeTime', { lifeTime: fixed(0.348) }), on('ModificatorAlphaOverLife', { modulate: 1, alpha: curve([[0, 1], [1, 0]]) })];
  const p = packModules({ vertexDrawerType: 0, modules });
  const own = { maxParticles: 5, emitterLoops: 1, initialParticleCount: 0, windInfluence: 0, keepSimulationLocal: 0, killOnCollision: 0, useSubFrameEmission: 0, backLightingFactor: 0.5, diffuseWrapFactor: 0.65, lightingMipBias: 0, internalPriority: 0, maskAboveWater: 0, maskInsideCar: 0, maskInsideInterior: 0, maskUnderWater: 0 };
  const lod = { isEnabled: 1, lodSwitchDistance: 100, sortingMode: 'PSM_None', burstList: [], emitterDelaySettings: DELAY, emitterDurationSettings: DURATION, birthRate: fixed(10) };
  const info = { ...own, vertexDrawerType: 0, initializerSetMask: String(p.initializerSetMask), modifierSetMask: String(p.modifierSetMask), lods: [{ ...copy(lod), birthRate: [10, 10] }] };
  const blob = { header: { version, emitterInfo: info }, updaterData: { animFrameInit: [], turbulenceNoiseInterval: 0, turbulenceDuration: 0, modifOffset: p.modifOffset, data: { Bytes: p.data.toString('base64') } } };
  return { ...own, editorName: 'flash', modules, lods: [lod], renderResourceBlob: blob } as any;
}

test('an emitter whose two sides agree agrees, byte for byte', () => {
  assert.deepEqual(checkEmitter(flash()), { system: '', name: 'flash', version: 12, verdict: 'same', notes: [] });
});

test('a value changed in the modules alone is named, with both values', () => {
  const e = flash();
  e.modules[0].lifeTime = range(0.3, 0.4);
  const c = checkEmitter(e);
  assert.equal(c.verdict, 'differs');
  assert.deepEqual(c.notes, ['Life time: the packed copy holds another kind of it (one value, a range, or another way of applying it): the readable side says 0.3 to 0.4']);
  e.modules[0].lifeTime = fixed(0.4);
  assert.deepEqual(checkEmitter(e).notes, ['Life time: the readable side says 0.4; the packed copy says 0.348']);
});

test('a curve changed in the modules alone says how much and where', () => {
  const e = flash();
  e.modules[1].alpha = curve([[0, 1], [0.5, 1], [1, 0]]);
  const [note] = checkEmitter(e).notes;
  assert.match(note, /^Alpha over life: the curve differs at \d+ of 16 samples, most at \d+% of its time/);
});

test('a module on one side only, and a setting beside the modules, are named', () => {
  const e = flash();
  e.modules[1].isEnabled = 0;
  e.maxParticles = 9;
  e.lods[0].lodSwitchDistance = 20;
  assert.deepEqual(checkEmitter(e).notes, [
    'The most particles at once: the readable side says 9; the packed copy says 5',
    'Level of detail 1, distance it switches at: the readable side says 20; the packed copy says 100',
    'Alpha over life: in the packed copy, not on in the readable side',
  ]);
});

test('what may not be a disagreement is not called one', () => {
  const old = flash(5);
  old.backLightingFactor = 0.2;
  const c = checkEmitter(old);
  assert.equal(c.verdict, 'unsure');
  assert.match(c.notes[0], /^Back lighting: .* may be how that version keeps it\)$/);
  const unknown = flash();
  unknown.modules.push(on('ModificatorDepthCollision', {}));
  assert.equal(checkEmitter(unknown).verdict, 'cannot');
  assert.equal(checkEmitter({ editorName: 'bare' }).verdict, 'cannot');
});

test('a particle system is checked, and the report says what disagrees and why it matters', () => {
  const e = flash();
  e.modules[0].lifeTime = fixed(0.118);
  const file = { Data: { RootChunk: { $type: 'CParticleSystem', emitters: [flash(), e] } } };
  const c = checkFile('mine\\firebolt.particle', file);
  assert.deepEqual(c.emitters.map((x) => x.verdict), ['same', 'differs']);
  const text = report('mine\\firebolt.particle', c, 'EDGEfx 0.0.9');
  assert.match(text, /^# Packed copy check: firebolt\.particle$/m);
  assert.match(text, /\*\*1 of 2 emitters disagree\*\*/);
  assert.match(text, /The game plays the packed copy/);
  assert.match(text, /^- Life time: the readable side says 0\.118; the packed copy says 0\.348$/m);
  assert.throws(() => checkFile('x.mesh', { Data: { RootChunk: { $type: 'CMesh' } } }), /not an effect or a particle system/);
});

test('module types read as words', () => {
  assert.equal(moduleName('CParticleInitializerLifeTime'), 'Life time');
  assert.equal(moduleName('CParticleModificatorAlphaOverLife'), 'Alpha over life');
});

test('the report as a page says what the Markdown says, with a name that is no HTML', () => {
  const html = checkPage('mods\\<b>.effect', { emitters: [{ system: 's', name: '<i>core</i>', version: 12, verdict: 'differs', notes: ['Life time: `1` and 2'] }, { system: 's', name: 'ok', version: 12, verdict: 'same', notes: [] }], elsewhere: ['a\\b.particle'] }, 'EDGEfx');
  assert.match(html, /1 of 2 emitters disagree/);
  assert.match(html, /&lt;i&gt;core/);
  assert.match(html, /<b>disagrees<\/b>/);
  assert.match(html, /Life time: <code>1<\/code> and 2/);
  assert.match(html, /<code>a\\b\.particle<\/code>/);
  assert.doesNotMatch(html, /<i>|\*\*|style=/);
});
