// Keeping an emitter's render data in step (src/particles/renderData.ts). Every value here is made up.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packModules } from '../src/particles/packed.ts';
import { Disagrees, alike, besideData, handles, howMany, reproduces, sync } from '../src/particles/renderData.ts';

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const fixed = (value: number) => ({ $type: 'CEvaluatorFloatConst', value });
const DELAY = { $type: 'EmitterDelaySettings', emitterDelay: 0 };

/** An emitter whose two sides agree: 10 at once, then 4 a second, at most 20, each living 2 s. */
function emitter() {
  const modules = [{ HandleId: '1', Data: { $type: 'CParticleInitializerLifeTime', isEnabled: 1, lifeTime: { HandleId: '2', Data: fixed(2) } } }];
  const p = packModules({ vertexDrawerType: 0, modules });
  const lod = { isEnabled: 1, lodSwitchDistance: 100, sortingMode: 'PSM_None', burstList: [{ $type: 'ParticleBurst', burstTime: 0, spawnCount: 10 }], emitterDelaySettings: DELAY, emitterDurationSettings: { $type: 'EmitterDurationSettings', emitterDuration: 1 }, birthRate: { HandleId: '3', Data: fixed(4) } };
  const own = { maxParticles: 20, emitterLoops: 0, initialParticleCount: 0, windInfluence: 0, keepSimulationLocal: 0, killOnCollision: 0, useSubFrameEmission: 0, backLightingFactor: 0.5, diffuseWrapFactor: 0.65, lightingMipBias: 0, internalPriority: 0, maskAboveWater: 0, maskInsideCar: 0, maskInsideInterior: 0, maskUnderWater: 0 };
  const info = { ...own, vertexDrawerType: 0, initializerSetMask: String(p.initializerSetMask), modifierSetMask: String(p.modifierSetMask), lods: [{ ...copy(lod), $type: 'rendEmitterLOD', burstList: [{ $type: 'rendParticleBurst', burstTime: 0, spawnCount: 10 }], emitterDelaySettings: { ...DELAY, $type: 'rendEmitterDelaySettings' }, emitterDurationSettings: { $type: 'rendEmitterDurationSettings', emitterDuration: 1 }, birthRate: [4, 4] }] };
  const blob = { header: { emitterInfo: info }, updaterData: { animFrameInit: [], turbulenceNoiseInterval: 0, turbulenceDuration: 0, modifOffset: p.modifOffset, data: { Bytes: p.data.toString('base64') } } };
  return { ...own, editorName: 'sparks', modules, lods: [lod], renderResourceBlob: { HandleId: '9', Data: blob } };
}
const info = (e: any) => e.renderResourceBlob.Data.header.emitterInfo;

test('two sides that agree are seen to agree, and nothing is written without a change', () => {
  const e = emitter();
  for (const [k, v] of Object.entries(besideData(e))) { const [side, key] = k.split('.'); assert.ok(alike(v, side === 'info' ? info(e)[key] : e.renderResourceBlob.Data.updaterData[key as 'modifOffset']), k); }
  assert.ok(reproduces(e));
  const after = copy(e);
  assert.deepEqual(sync(e, after), []);
  assert.deepEqual(after, e);
});

test('how many grows the bursts, the birth rate and the limit, on both sides', () => {
  const before = emitter();
  const after = copy(before);
  howMany(after, 3);
  assert.deepEqual(sync(before, after).sort(), ['info.lods', 'info.maxParticles']);
  assert.equal(after.lods[0].burstList[0].spawnCount, 30);
  assert.equal(info(after).maxParticles, 60);
  assert.deepEqual(info(after).lods[0].birthRate, [12, 12]);
  assert.deepEqual(info(after).lods[0].burstList, [{ $type: 'rendParticleBurst', burstTime: 0, spawnCount: 30 }]);
  assert.equal(info(after).lods[0].emitterDelaySettings.$type, 'rendEmitterDelaySettings');
});

test('fewer never becomes none, and the limit stays in its 16 bits', () => {
  const few = emitter();
  howMany(few, 0.01);
  assert.equal(few.maxParticles, 1);
  assert.equal(few.lods[0].burstList[0].spawnCount, 1);
  const many = emitter();
  howMany(many, 1e6);
  assert.equal(many.maxParticles, 65535);
  assert.throws(() => howMany(emitter(), 0));
});

test('a changed module is packed', () => {
  const before = emitter();
  const after = copy(before);
  after.modules[0].Data.lifeTime.Data.value = 5;
  assert.deepEqual(sync(before, after), ['data']);
  assert.equal(Buffer.from(after.renderResourceBlob.Data.updaterData.data.Bytes, 'base64').readFloatLE(4), 5);
});

test('a file that disagrees with itself about the change is left alone, whole', () => {
  const before = emitter();
  info(before).maxParticles = 7;
  const after = copy(before);
  howMany(after, 2);
  const asItWas = copy(after.renderResourceBlob);
  assert.throws(() => sync(before, after), Disagrees);
  assert.deepEqual(after.renderResourceBlob, asItWas);
  const other = copy(emitter());
  other.renderResourceBlob.Data.updaterData.data.Bytes = Buffer.alloc(12).toString('base64');
  const changed = copy(other);
  changed.modules[0].Data.lifeTime.Data.value = 5;
  assert.throws(() => sync(other, changed), Disagrees);
});

test('but a disagreement elsewhere does not stand in the way', () => {
  const before = emitter();
  info(before).windInfluence = 0.5;
  const after = copy(before);
  howMany(after, 2);
  sync(before, after);
  assert.equal(info(after).windInfluence, 0.5);
  assert.equal(info(after).maxParticles, 40);
});

test('a module cannot be added or taken away yet', () => {
  const before = emitter();
  const after = copy(before);
  after.modules.push({ HandleId: '5', Data: { $type: 'CParticleInitializerAlpha', isEnabled: 1, alpha: fixed(1) } } as any);
  assert.throws(() => sync(before, after), /add or remove a module/);
});

test('references are followed, and none is an empty birth rate', () => {
  const file = { a: { HandleId: '7', Data: fixed(3) }, b: { HandleRefId: '7' }, c: { HandleRefId: '-1' } };
  const resolve = handles(file);
  assert.equal(resolve(file.b).value, 3);
  assert.equal(resolve(file.c), null);
  const e: any = emitter();
  e.lods[0].birthRate = { HandleRefId: '-1' };
  assert.deepEqual(besideData(e, handles(e))['info.lods'][0].birthRate, []);
  howMany(e, 2, handles(e));
});
