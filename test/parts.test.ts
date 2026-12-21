// An effect's parts (src/particles/parts.ts): added, taken away and moved. Every value is made up; the game's own effects
// are gone through by tools/probes/parts-check.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeEffect } from '../src/effects/describe.ts';
import { addLight, addPart, removeEmitter, removeItem, setStart } from '../src/particles/parts.ts';
import { handles } from '../src/particles/renderData.ts';

const path = (p: string) => ({ DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: p }, Flags: 'Embedded' });
const emitter = (id: number, name: string, rate: object, loops = 1) => ({ HandleId: String(id), Data: { $type: 'CParticleEmitter', editorName: name, emitterLoops: loops, maxParticles: 5, initialParticleCount: 0, modules: [], lods: [{ birthRate: rate, burstList: [], emitterDelaySettings: { emitterDelay: 0 }, emitterDurationSettings: { emitterDuration: 1 } }], renderResourceBlob: { HandleId: String(id + 1), Data: { bytes: { BufferId: String(id), Flags: 0, Bytes: '' } } } } });

/** Two emitters in one system, the second's rate the first's own; a light; a loop when asked. */
function effect(name: string, loop?: number): any {
  return { Data: {
    RootChunk: {
      $type: 'worldEffect', length: loop ?? 2, effectLoops: loop ? [{ $type: 'effectLoopData', startTime: 0, endTime: loop }] : [],
      events: [
        { HandleId: '0', Data: { $type: 'effectTrackItemParticles', timeBegin: 0, timeDuration: loop ?? 2, ruid: '1', particleSystem: path(`game\\${name}.particle`) } },
        { HandleId: '1', Data: { $type: 'effectTrackItemPointLight', timeBegin: 0, timeDuration: loop ?? 1, ruid: '2', color: { Red: 1, Green: 2, Blue: 3, Alpha: 255 } } },
        ...(loop ? [{ HandleId: '2', Data: { $type: 'effectTrackItemLoopMarker', timeBegin: 0, timeDuration: loop } }] : []),
      ],
      trackRoot: { HandleId: '3', Data: { $type: 'effectTrackGroup', tracks: ['0', '1', ...(loop ? ['2'] : [])].map((x, i) => ({ HandleId: String(4 + i), Data: { $type: 'effectTrack', items: [{ HandleRefId: x }] } })) } },
    },
    EmbeddedFiles: [{ FileName: { $type: 'ResourcePath', $storage: 'string', $value: `game\\${name}.particle` }, Content: { $type: 'CParticleSystem', autoHideDistance: 10, emitters: [
      emitter(10, `${name}_a`, { HandleId: '30', Data: { $type: 'CEvaluatorFloatConst', value: 7 } }, loop ? 0 : 1),
      emitter(20, `${name}_b`, { HandleRefId: '30' }),
      emitter(40, `${name}_c`, { HandleRefId: '-1' }),
    ] } }],
  } };
}

/** Every handle once, and each defined before anything points at it, in the file's order, as the game's reader reads it. */
function sound(file: any): void {
  const [ids, buffers]: string[][] = [[], []];
  const early: string[] = [];
  const walk = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    if (v.HandleId !== undefined) ids.push(String(v.HandleId));
    if (v.HandleRefId !== undefined && String(v.HandleRefId) !== '-1' && !ids.includes(String(v.HandleRefId))) early.push(String(v.HandleRefId));
    if (v.BufferId !== undefined) buffers.push(v.BufferId);
    for (const x of Object.values(v)) walk(x);
  };
  walk(file);
  assert.equal(new Set(ids).size, ids.length, 'a handle twice');
  assert.equal(new Set(buffers).size, buffers.length, 'a buffer twice');
  assert.deepEqual(early, [], 'pointed at before it is defined, or never');
}
const names = (file: any) => describeEffect('x', file).systems.flatMap((s) => s.emitters.map((e) => e.name));
const item = (file: any, i: number) => handles(file)(file.Data.RootChunk.events[i]);

test('one emitter of another effect comes as a part of its own, with what it shared, and the other effect is as it was', () => {
  const [file, from] = [effect('fire'), effect('sparks')];
  const before = JSON.stringify(from);
  addPart(file, 'edgefx\\mine.effect', from, { system: 0, emitter: 1 }, { at: 1 });
  sound(file);
  assert.equal(JSON.stringify(from), before);
  assert.deepEqual(names(file), ['fire_a', 'fire_b', 'fire_c', 'sparks_b']);
  const added = handles(file)(file.Data.EmbeddedFiles[1].Content.emitters[0]);
  assert.equal(handles(file)(added.lods[0].birthRate).value, 7); // the rate was the first emitter's, which did not come
  assert.equal(file.Data.EmbeddedFiles[1].FileName.$value, 'edgefx\\mine_part2.particle');
  assert.deepEqual([item(file, 2).timeBegin, item(file, 2).particleSystem.DepotPath.$value, file.Data.RootChunk.length], [1, 'edgefx\\mine_part2.particle', 3]);
  assert.notEqual(item(file, 2).ruid, '1');
  addPart(file, 'edgefx\\mine.effect', from, { system: 0 }, { name: 'not for three' });
  sound(file);
  assert.deepEqual(names(file).slice(4), ['sparks_a', 'sparks_b', 'sparks_c']);
  assert.throws(() => addPart(file, 'edgefx\\mine.effect', from, { system: 0, emitter: 9 }), /no emitter 10/);
  assert.throws(() => addPart(file, 'edgefx\\mine.effect', from, { system: 0 }, { at: -1 }), /0 to 120 seconds/);
});

test('in an effect that loops a part ends with the loop, and one that runs on fills it', () => {
  const file = effect('fire', 4);
  addPart(file, 'edgefx\\mine.effect', effect('sparks'), { system: 0, emitter: 0 }, { at: 3 });
  addPart(file, 'edgefx\\mine.effect', effect('smoke', 1), { system: 0, emitter: 0 }, { at: 1 });
  assert.deepEqual([item(file, 3).timeDuration, item(file, 4).timeDuration, file.Data.RootChunk.length], [1, 3, 4]); // too long for the rest of the loop, or running on: to its end
  assert.throws(() => addPart(file, 'edgefx\\mine.effect', effect('sparks'), { system: 0 }, { at: 4 }), /starts over every 4 s/);
  setStart(file, 4, 2);
  assert.deepEqual([item(file, 4).timeBegin, item(file, 4).timeDuration], [2, 2]); // still to the end
  assert.throws(() => setStart(file, 2, 1), /makes the effect loop/);
  assert.throws(() => removeItem(file, 2), /makes the effect loop/);
});

test('an emitter taken away leaves what others shared with it, and a system goes with its last', () => {
  const file = effect('fire');
  assert.equal(removeEmitter(file, 0), 'fire_a');
  sound(file);
  const b = handles(file)(file.Data.EmbeddedFiles[0].Content.emitters[0]);
  assert.equal(handles(file)(b.lods[0].birthRate).value, 7);
  addPart(file, 'edgefx\\mine.effect', effect('sparks'), { system: 0, emitter: 2 });
  removeEmitter(file, 2);
  sound(file);
  assert.deepEqual([file.Data.EmbeddedFiles.length, file.Data.RootChunk.events.length, handles(file)(file.Data.RootChunk.trackRoot).tracks.length], [1, 2, 2]);
  removeEmitter(file, 0);
  removeItem(file, 1); // the light
  sound(file);
  assert.throws(() => removeEmitter(file, 0), /only part/);
});

test('what is inside a handle that comes back stays pointed at: no handle is defined twice', () => {
  const file = effect('fire');
  const [a, b] = file.Data.EmbeddedFiles[0].Content.emitters;
  // The first emitter defines a module, and an evaluator inside it; the second points at both.
  a.Data.modules = [{ HandleId: '50', Data: { $type: 'CParticleModule', curve: { HandleId: '51', Data: { $type: 'CEvaluatorFloatConst', value: 3 } } } }];
  b.Data.modules = [{ HandleRefId: '51' }, { HandleRefId: '50' }];
  removeEmitter(file, 0);
  sound(file);
  const r = handles(file);
  assert.equal(r(r(file.Data.EmbeddedFiles[0].Content.emitters[0]).modules[1]).curve && r(r(r(file.Data.EmbeddedFiles[0].Content.emitters[0]).modules[1]).curve).value, 3);
});

test('a handle pointed at only from inside what comes back still comes back', () => {
  const file = effect('fire');
  const [a, b] = file.Data.EmbeddedFiles[0].Content.emitters;
  // The first emitter holds P and X; X holds Q, and Q points at P. The second points only at Q.
  a.Data.modules = [
    { HandleId: '50', Data: { $type: 'CParticleModule', name: 'P' } },
    { HandleId: '51', Data: { $type: 'CParticleModule', name: 'X', inner: { HandleId: '52', Data: { $type: 'CParticleModule', name: 'Q', uses: { HandleRefId: '50' } } } } },
  ];
  b.Data.modules = [{ HandleRefId: '52' }];
  removeEmitter(file, 0);
  sound(file);
  const r = handles(file);
  const q = r(r(file.Data.EmbeddedFiles[0].Content.emitters[0]).modules[0]);
  assert.deepEqual([q.name, r(q.uses).name], ['Q', 'P']);
});

test('the last thing an effect plays is not taken away, a light no more than an emitter', () => {
  const file = effect('fire');
  removeEmitter(file, 0);
  removeEmitter(file, 0);
  removeEmitter(file, 0); // its particles are gone, and the light is left
  assert.throws(() => removeItem(file, 0), /only part/);
});

test('a part of the game that ends just short of the loop may stay where it is, or go earlier', () => {
  const file = effect('fire', 2);
  Object.assign(item(file, 1), { timeBegin: 0.1, timeDuration: 1.895 }); // the light ends 5 ms before the loop does
  setStart(file, 1, 0.1); // where it is
  setStart(file, 1, 0);
  assert.deepEqual([item(file, 1).timeBegin, item(file, 1).timeDuration], [0, 1.895]);
  assert.throws(() => setStart(file, 1, 0.2), /from 0 to 0.095 s in/); // once earlier, it keeps clear of the loop's end as one of ours does
});

test('a part that already runs past the loop moves, and still ends with it', () => {
  const file = effect('fire', 2);
  item(file, 1).timeDuration = 5; // the light, longer than the loop
  setStart(file, 1, 0.5);
  assert.deepEqual([item(file, 1).timeBegin, item(file, 1).timeDuration], [0.5, 1.5]);
});

test('an effect whose parts already ran past its end keeps its length, whatever moves, so a move there and back is exact', () => {
  const file = effect('fire');
  file.Data.RootChunk.length = 1; // its particles run to 2
  addLight(file, effect('sparks'), [1, 1, 1], { at: 1.5 }); // to 2.5
  assert.equal(file.Data.RootChunk.length, 1);
  const shortened = effect('fire');
  shortened.Data.RootChunk.length = 1;
  setStart(shortened, 0, 0.5); // the particles, now to 2.5 (a tail carried from 1 would give 1.5)
  assert.equal(shortened.Data.RootChunk.length, 1);
  setStart(shortened, 0, 0); // and back
  assert.equal(shortened.Data.RootChunk.length, 1);
  const again = effect('fire');
  again.Data.RootChunk.length = 1;
  item(again, 1).timeDuration = 3; // the light, to 3
  removeItem(again, 1); // the last end goes from 3 to 2: taking a part away never makes it longer
  assert.equal(again.Data.RootChunk.length, 1);
});

test('a part moved in a loop keeps its length, and one that would not end by the loop is not moved', () => {
  const file = effect('fire', 2);
  addLight(file, effect('sparks'), [9, 8, 7], { at: 0 }); // 1 s, the sparks' own light
  const light = file.Data.RootChunk.events.length - 1;
  assert.equal(item(file, light).timeDuration, 1);
  setStart(file, light, 0.8);
  assert.deepEqual([item(file, light).timeBegin, item(file, light).timeDuration], [0.8, 1]);
  assert.throws(() => setStart(file, light, 1.5), /from 0 to 0.99 s in, so that it ends by the time this effect starts over/);
  assert.deepEqual([item(file, light).timeBegin, item(file, light).timeDuration], [0.8, 1]); // not moved
  setStart(file, light, 0.99); // the latest it offers: it still does not count as running to the end
  setStart(file, light, 0);
  assert.deepEqual([item(file, light).timeBegin, item(file, light).timeDuration], [0, 1]); // as it came
  // A part too long for the rest of the loop when it is added runs to the loop's end, and keeps doing so when it moves.
  addLight(file, effect('sparks'), [1, 2, 3], { at: 1.5 });
  const late = file.Data.RootChunk.events.length - 1;
  assert.equal(item(file, late).timeDuration, 0.5);
  setStart(file, late, 1);
  assert.equal(item(file, late).timeDuration, 1);
});

test('an effect that plays once fits its parts both ways: moved late and back, or taken away, it is as long as before', () => {
  const file = effect('fire'); // 2 s, its particles 0 to 2, its light 0 to 1
  file.Data.RootChunk.length = 2.5; // and half a second after them, kept
  setStart(file, 1, 100);
  assert.equal(file.Data.RootChunk.length, 101.5);
  setStart(file, 1, 0);
  assert.equal(file.Data.RootChunk.length, 2.5);
  addLight(file, effect('sparks'), [1, 1, 1], { at: 4 });
  assert.equal(file.Data.RootChunk.length, 5.5);
  removeItem(file, file.Data.RootChunk.events.length - 1);
  assert.equal(file.Data.RootChunk.length, 2.5);
});

test('an item on a track in a group of tracks is taken away from there too', () => {
  const file = effect('fire');
  const group = handles(file)(file.Data.RootChunk.trackRoot);
  // The light's track moves into a group of its own inside the root.
  const lightTrack = group.tracks.splice(1, 1)[0];
  group.tracks.push({ HandleId: '90', Data: { $type: 'effectTrackGroup', tracks: [lightTrack] } });
  removeItem(file, 1);
  sound(file);
  assert.ok(!JSON.stringify(file).includes('effectTrackItemPointLight'), 'the light is still in the file');
});

test('a system the effect plays twice moves as one: each play by as much', () => {
  const file = effect('fire');
  file.Data.RootChunk.events.push({ HandleId: '60', Data: { $type: 'effectTrackItemParticles', timeBegin: 1, timeDuration: 2, ruid: '9', particleSystem: path('game\\fire.particle') } });
  setStart(file, 0, 0.5);
  assert.deepEqual([item(file, 0).timeBegin, item(file, 2).timeBegin], [0.5, 1.5]);
  assert.throws(() => setStart(file, 0, 119.5), /from 0 to 119 s in, with the other times/); // the second play would start at 120.5
  assert.deepEqual([item(file, 0).timeBegin, item(file, 2).timeBegin], [0.5, 1.5]); // neither moved
});

test('a light is added in its colour and moved, and the timeline grows to hold it', () => {
  const file = effect('fire');
  addLight(file, effect('sparks'), [9, 8, 7], { at: 1.5 });
  sound(file);
  assert.deepEqual([item(file, 2).color.Red, item(file, 2).timeBegin, file.Data.RootChunk.length], [9, 1.5, 2.5]);
  setStart(file, 2, 5);
  assert.equal(file.Data.RootChunk.length, 6);
  const t = describeEffect('x', file).timeline;
  assert.deepEqual(t.map((x) => [x.kind, x.at]), [['light', 1], ['particles', 0], ['light', 2]]);
});
