// Try in Game and Solo, without the game (src/work/tryIt.ts). Every value here is made up.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { checkFile } from '../src/particles/check.ts';
import { packModules } from '../src/particles/packed.ts';
import { prepare, solo } from '../src/work/tryIt.ts';

const fixed = (value: number) => ({ $type: 'CEvaluatorFloatConst', value });

/** An emitter whose two sides agree, making `rate` a second and a burst of 3. */
function emitter(name: string, rate: number) {
  const modules = [{ $type: 'CParticleInitializerLifeTime', isEnabled: 1, lifeTime: fixed(1) }];
  const p = packModules({ vertexDrawerType: 0, modules });
  const own = { maxParticles: 9, emitterLoops: 0, initialParticleCount: 2, windInfluence: 0, keepSimulationLocal: 0, killOnCollision: 0, useSubFrameEmission: 0, backLightingFactor: 0.5, diffuseWrapFactor: 0.65, lightingMipBias: 0, internalPriority: 0, maskAboveWater: 0, maskInsideCar: 0, maskInsideInterior: 0, maskUnderWater: 0 };
  const lod = { isEnabled: 1, lodSwitchDistance: 100, sortingMode: 'PSM_None', burstList: [{ burstTime: 0, spawnCount: 3 }], emitterDelaySettings: { emitterDelay: 0 }, emitterDurationSettings: { emitterDuration: 1 }, birthRate: { HandleId: `${name}r`, Data: fixed(rate) } };
  const info = { ...own, vertexDrawerType: 0, initializerSetMask: String(p.initializerSetMask), modifierSetMask: String(p.modifierSetMask), lods: [{ ...JSON.parse(JSON.stringify(lod)), birthRate: [rate, rate] }] };
  const blob = { header: { version: 12, emitterInfo: info }, updaterData: { animFrameInit: [], turbulenceNoiseInterval: 0, turbulenceDuration: 0, modifOffset: p.modifOffset, data: { Bytes: p.data.toString('base64') } } };
  return { HandleId: name, Data: { ...own, editorName: name, modules, lods: [lod], renderResourceBlob: blob } };
}
const effect = () => ({
  Data: {
    RootChunk: { $type: 'worldEffect', length: 2, events: [{ $type: 'effectTrackItemParticles', particleSystem: { DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: 'game\\sparks.particle' } } }] },
    EmbeddedFiles: [{ FileName: { $type: 'ResourcePath', $storage: 'string', $value: 'game\\sparks.particle' }, Content: { $type: 'CParticleSystem', emitters: [emitter('core', 5), emitter('glow', 7), emitter('smoke', 2)] } }],
  },
});
const emitters = (file: any) => file.Data.EmbeddedFiles[0].Content.emitters.map((h: any) => h.Data);

test('Solo silences every emitter but one, on both sides, so the copy still agrees with itself', () => {
  const file = effect();
  assert.deepEqual(solo(file, { system: 0, emitter: 1 }), { kept: 'glow', silenced: ['core', 'smoke'] });
  const [core, glow] = emitters(file);
  assert.deepEqual([core.lods[0].birthRate.Data.value, core.lods[0].burstList[0].spawnCount, core.initialParticleCount], [0, 0, 0]);
  assert.deepEqual(core.renderResourceBlob.header.emitterInfo.lods[0].birthRate, [0, 0]);
  assert.equal(glow.lods[0].birthRate.Data.value, 7);
  assert.ok(checkFile('x.effect', file).emitters.every((e) => e.verdict === 'same'));
  assert.throws(() => solo(effect(), { system: 0, emitter: 5 }), /no emitter 6/);
});

test('an effect to try is packed under one game path, in EDGEfx\'s own archive, in a folder emptied first', async () => {
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-try-'));
  fs.writeFileSync(path.join(staging, 'left over'), '');
  const written: string[] = [];
  const packed: string[] = [];
  const bridge = {
    toJson: async () => ({ json: JSON.stringify(effect()) }),
    fileToJson: async () => ({ json: JSON.stringify(effect()) }),
    fromJson: async (out: string, s: { json: string }) => { written.push(s.json); fs.writeFileSync(out, s.json); },
    pack: async (dir: string, out: string, mod: string) => { packed.push(fs.readdirSync(path.join(dir, 'edgefx', 'try')).join()); fs.mkdirSync(path.join(out, 'archive', 'pc', 'mod'), { recursive: true }); fs.writeFileSync(path.join(out, 'archive', 'pc', 'mod', `${mod}.archive`), 'x'); },
  };
  const r = await prepare(bridge, { path: 'edgefx\\my_sparks.effect', file: 'C:\\desk\\my_sparks.effect' }, staging, { system: 0, emitter: 0 });
  assert.equal(r.path, 'edgefx\\try\\playing.effect');
  assert.equal(path.basename(r.archive), 'edgefx_try.archive');
  assert.deepEqual([r.kept, r.silenced], ['core', ['glow', 'smoke']]);
  assert.ok(!fs.existsSync(path.join(staging, 'left over')));
  assert.match(written[0], /edgefx\\\\try\\\\playing\.particle/); // its particle system renamed beside it
  const whole = await prepare(bridge, { path: 'game\\fx\\sparks.effect' }, staging);
  assert.deepEqual([whole.path, whole.kept], ['edgefx\\try\\playing.effect', undefined]); // the same path as the Solo before it: the swap that is known to show
  assert.deepEqual(packed, ['playing.effect', 'playing.effect']); // each time only the one to try
});
