// Copying an effect (src/particles/effect.ts). Every name and value here is made up.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cloneEffect, particleSystems } from '../src/particles/effect.ts';

const path = (value: string, storage = 'string') => ({ $type: 'ResourcePath', $storage: storage, $value: value });
const uses = (value: any) => ({ $type: 'effectTrackItemParticles', particleSystem: { DepotPath: value, Flags: 'Embedded' } });
const system = (n: number) => ({ $type: 'CParticleSystem', autoHideDistance: n, emitters: [] });
const effect = () => ({
  Data: {
    RootChunk: { $type: 'worldEffect', events: [uses(path('game\\sparks.particle')), uses(path('1234', 'uint64')), uses(path('game\\elsewhere.particle'))], offset: -0 },
    EmbeddedFiles: [
      { FileName: path('game\\sparks.particle'), Content: system(10) },
      { FileName: path('1234', 'uint64'), Content: { HandleId: '4', Data: system(20) } },
      { FileName: path('game\\look.mi'), Content: { $type: 'CMaterialInstance' } },
    ],
  },
});

test('finds the particle systems an effect carries, and nothing else', () => {
  assert.deepEqual(particleSystems(effect()).map((x) => [x.name, x.system.autoHideDistance]), [['game\\sparks.particle', 10], ['1234', 20]]);
});

test('a copy has its own names, where the files are and where they are used', () => {
  const file = effect();
  const copy = cloneEffect(file, 'mine\\blue.effect');
  assert.deepEqual(copy.Data.EmbeddedFiles.map((f: any) => f.FileName.$value), ['mine\\blue_1.particle', 'mine\\blue_2.particle', 'game\\look.mi']);
  assert.deepEqual(copy.Data.RootChunk.events.map((e: any) => e.particleSystem.DepotPath.$value), ['mine\\blue_1.particle', 'mine\\blue_2.particle', 'game\\elsewhere.particle']);
  assert.equal(copy.Data.EmbeddedFiles[1].FileName.$storage, 'string');
  assert.deepEqual(file, effect()); // the original is as it was
  assert.ok(Object.is(copy.Data.RootChunk.offset, -0));
});

test('one particle system is named as the effect', () => {
  const file = effect();
  file.Data.EmbeddedFiles.splice(1, 1);
  assert.equal(cloneEffect(file, 'mine\\blue.effect').Data.EmbeddedFiles[0].FileName.$value, 'mine\\blue.particle');
});

test('a path the game could not find is refused', () => {
  for (const bad of ['mine\\Blue.effect', 'mine/blue.effect', 'mine\\blue', 'mine\\my blue.effect']) assert.throws(() => cloneEffect(effect(), bad), /path needs/);
});
