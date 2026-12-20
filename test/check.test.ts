// Checking an emitter's packed copy against its readable side (src/particles/check.ts). Every value is made up.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import { checkPage } from '../src/effects/checkHtml.ts';
import { test } from 'node:test';
import { changeFile } from '../src/particles/change.ts';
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
  assert.deepEqual(c.notes, ['Life time: the game has another kind of it (one value, a range, or another way of applying it). The editor shows 0.3 to 0.4 s']);
  e.modules[0].lifeTime = fixed(0.4);
  assert.deepEqual(checkEmitter(e).notes, ['Life time: the editor shows 0.4 s; the game plays 0.348 s']);
});

test('a curve changed in the modules alone says how much and where', () => {
  const e = flash();
  e.modules[1].alpha = curve([[0, 1], [0.5, 1], [1, 0]]);
  const [note] = checkEmitter(e).notes;
  assert.match(note, /^Alpha over life: the editor shows another curve than the game plays\. They differ most \d+% of the way along it: [\d.]+ in the editor/);
});

test('a module on one side only, and a setting beside the modules, are named', () => {
  const e = flash();
  e.modules[1].isEnabled = 0;
  e.maxParticles = 9;
  e.lods[0].lodSwitchDistance = 20;
  assert.deepEqual(checkEmitter(e).notes, [
    'The most particles at once: the editor shows 9; the game plays 5',
    'Level of detail 1, distance it switches at: the editor shows 20; the game plays 100',
    'Alpha over life: off in the editor, but the game still plays it',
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
  assert.match(text, /^# Does the game play what the editor shows\? firebolt\.particle$/m);
  assert.match(text, /\*\*The game does not play what the editor shows, for 1 of 2 emitters\.\*\*/);
  assert.match(text, /the only one the game plays/);
  assert.match(text, /^\| Life time \| 0\.118 s \| 0\.348 s \|$/m);
  assert.throws(() => checkFile('x.mesh', { Data: { RootChunk: { $type: 'CMesh' } } }), /not an effect or a particle system/);
});

test('module types read as words', () => {
  assert.equal(moduleName('CParticleInitializerLifeTime'), 'Life time');
  assert.equal(moduleName('CParticleModificatorAlphaOverLife'), 'Alpha over life');
});

test('the report as a page says what the Markdown says, with a name that is no HTML', () => {
  const html = checkPage('mods\\<b>.effect', { emitters: [{ system: 's', name: '<i>core</i>', version: 12, verdict: 'differs', notes: ['Life time: `1` and 2'] }, { system: 's', name: 'ok', version: 12, verdict: 'same', notes: [] }], elsewhere: ['a\\b.particle'] }, 'EDGEfx');
  assert.match(html, /for 1 of 2 emitters\./);
  assert.match(html, /&lt;i&gt;core/);
  assert.match(html, /<b>plays other values<\/b>/);
  assert.match(html, /Life time: <code>1<\/code> and 2/);
  assert.match(html, /<code>a\\b\.particle<\/code>/);
  assert.doesNotMatch(html, /<i>|\*\*|style=/);
});

test('Fix writes what the editor shows into the copy the game plays, and only where they differ', () => {
  const e = flash();
  e.modules[0].lifeTime = range(0.1, 0.2); // another kind of it, and another layout
  e.maxParticles = 9;
  const old = flash(5);
  old.modules[0].lifeTime = fixed(3);
  const file = { Data: { RootChunk: { $type: 'CParticleSystem', emitters: [flash(), e, old] } } };
  const done = changeFile(file, [{ what: 'fix' }]);
  assert.deepEqual(done.map((x) => x.did), [[], ['the game now plays what the editor shows'], []]);
  assert.match(done[2].skipped ?? '', /cannot write exactly/);
  assert.deepEqual(checkFile('x.particle', file).emitters.map((x) => x.verdict), ['same', 'same', 'unsure']);
  assert.equal(e.renderResourceBlob.header.emitterInfo.maxParticles, 9);
});

test('what to do about it depends on whose file it is, and Fix is only for one of the modder\'s own', () => {
  const e = flash();
  e.modules[0].lifeTime = fixed(0.118);
  const c = checkFile('a.particle', { Data: { RootChunk: { $type: 'CParticleSystem', emitters: [e] } } });
  const [games, own] = [checkPage('a.particle', c, 'EDGEfx'), checkPage('a.particle', c, 'EDGEfx', true)];
  assert.match(games, /Nothing is broken/);
  assert.doesNotMatch(games, /data-do="fix"/);
  assert.match(own, /data-do="fix"[^>]*>Fix</);
  assert.match(own, /<td>Life time<\/td><td>0\.118 s<\/td><td><b>0\.348 s<\/b><\/td>/);
  const off = flash();
  off.modules[1].isEnabled = 0;
  const stuck = checkPage('a.particle', { emitters: [checkEmitter(off)], elsewhere: [] }, 'EDGEfx', true);
  assert.doesNotMatch(stuck, /data-do="fix"/);
  assert.match(stuck, /Fix cannot do flash yet/);
  const fine = checkPage('a.particle', { emitters: [checkEmitter(flash())], elsewhere: [] }, 'EDGEfx', true);
  assert.match(fine, /The game plays what the editor shows, for its one emitter/);
  assert.doesNotMatch(fine, /data-do="fix"|What to do/);
});
