// Reading effects (src/effects/). Every effect here is made up: nothing comes from the game.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { type Entry, entryOf, filesEnding, kindOf, loadCatalog, matches, placeOf, readCatalog, saveCatalog, wanted } from '../src/effects/catalog.ts';
import { between, describeEffect, direction, metres, num, seconds } from '../src/effects/describe.ts';
import { render, ticks } from '../src/effects/pageHtml.ts';

const vec = (X: number, Y: number, Z: number, W = 0) => ({ $type: 'Vector4', X, Y, Z, W });
const fixed = (value: number) => ({ $type: 'CEvaluatorFloatConst', value });
const rand = (min: number, max: number) => ({ $type: 'CEvaluatorFloatRandomUniform', min, max });
const vector = (value: object, freeAxes = 'FVA_Three') => ({ $type: 'CEvaluatorVectorConst', freeAxes, value });
const curve = (points: [number, number][]) => ({ $type: 'CEvaluatorFloatCurve', numberOfCurveSamples: 16, curves: { InterpolationType: 'Linear', Elements: points.map(([Point, Value]) => ({ Point, Value })) } });
const on = (name: string, rest: object) => ({ $type: `CParticle${name}`, isEnabled: 1, ...rest });
const ref = (p: string) => ({ DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: p }, Flags: 'Default' });

const emitter = (rest: object = {}) => ({
  editorName: 'glow_sparks', maxParticles: 30, emitterLoops: 0, initialParticleCount: 0, windInfluence: 0,
  lods: [{ burstList: [], birthRate: rand(5, 9), emitterDelaySettings: { emitterDelay: 0 }, emitterDurationSettings: { emitterDuration: 1 } }],
  particleDrawer: { HandleId: '50', Data: { $type: 'CParticleDrawerMotionBlur' } },
  localMaterialInstance: { HandleId: '51', Data: { baseMaterial: ref('made\\up.mt'), values: [{ $type: 'rRef:ITexture', MaskTexture: ref('made\\mask.xbm') }, { FireScatterAlpha: ref('made\\sheet.xbm') }, { subUVWidth: 4 }, { subUVHeight: 2 }, { Temperature: 50 }, { HueShift: 0.5 }] } },
  modules: [
    on('InitializerLifeTime', { lifeTime: rand(0.5, 2) }), on('InitializerSize', { scale: 0.1, size: vector(vec(0.2, 0.2, 0.2), 'FVA_One') }),
    on('InitializerVelocity', { scale: 2, worldSpace: 1, velocity: vector(vec(0, 0, 3)) }), on('ModificatorAcceleration', { direction: vector(vec(0, 0, -1)), scale: fixed(9.8), worldSpace: 1 }),
    on('ModificatorAlphaOverLife', { modulate: 1, alpha: curve([[0, 1], [1, 0]]) }), on('ModificatorTextureAnimation', { animationMode: 'TAM_Speed', animationSpeed: fixed(24), initialFrame: rand(0, 7) }),
  ],
  ...rest,
});
const file = (emitters: object[], events: object[] = [], more: object = {}) => ({
  Data: {
    RootChunk: { $type: 'worldEffect', length: 2, effectLoops: [], events: [{ HandleId: '1', Data: { $type: 'effectTrackItemParticles', timeBegin: 0, timeDuration: 2, particleSystem: ref('made\\up.particle') } }, ...events], ...more },
    EmbeddedFiles: [{ FileName: 'made\\up.particle', Content: { $type: 'CParticleSystem', autoHideDistance: 50, emitters: emitters.map((Data, i) => ({ HandleId: String(100 + i), Data })) } }],
  },
});
const LOOP = { $type: 'effectTrackItemLoopMarker', timeBegin: 0, timeDuration: 2 };
const SOUND = { $type: 'effectTrackItemSound', timeBegin: 0.5, timeDuration: 0.1, eventName: { $value: 'made_up_hiss' } };

test('numbers in words', () => {
  assert.deepEqual([num(2), num(0.12345), seconds(0.5), metres(2), metres(0.125), metres(0.004)], ['2', '0.123', '0.5 s', '2 m', '12.5 cm', '4 mm']);
  assert.equal(between(0.02, 0.05, metres), '2 to 5 cm');
  assert.equal(between(0.005, 0.05, metres), '5 mm to 5 cm');
  assert.equal(between(3, 3, seconds), '3 s');
});

test('directions: up, down, sideways, everywhere', () => {
  assert.deepEqual(direction([0, 0, 1], [0, 0, 3], true), { words: 'upwards', top: 3 });
  assert.equal(direction([-1, -1, -5], [1, 1, -3], true).words, 'downwards');
  assert.equal(direction([2, 0, 0], [3, 0, 0], true).words, 'sideways');
  assert.equal(direction([-1, -1, -1], [1, 1, 1], true).words, 'in all directions');
  assert.equal(direction([0, 0, 0], [0, 0, 0], true).top, 0);
});

test('an emitter is told in plain sentences', () => {
  const e = describeEffect('made\\up.effect', file([emitter()])).systems[0].emitters[0];
  assert.equal(e.sentences.join(' '), '5 to 9 a second, at most 30 at a time. Each lives 0.5 to 2 s and is 2 cm across. It starts upwards at up to 6 m/s and is pulled down (9.8 m/s²). Over its life it fades out. Drawn as streaks along their path, from a sheet of 4 by 2 pictures. It plays 24 pictures a second, from a picture picked at random.');
  assert.deepEqual(e.picture, { path: 'made\\sheet.xbm', columns: 4, rows: 2, role: 'FireScatterAlpha' });
  assert.deepEqual(e.facts.find((f) => f.label === 'Colour, in the material')?.value, 'temperature 50, hue 0.5');
  assert.equal(e.curves[0].points.length, 16);
});

test('a burst says itself how many; one set off by others says that', () => {
  const lods = (burstList: object[]) => [{ burstList, birthRate: { HandleRefId: '-1' }, emitterDelaySettings: { emitterDelay: 0 }, emitterDurationSettings: { emitterDuration: 1 } }];
  const first = (e: object) => describeEffect('x.effect', file([e])).systems[0].emitters[0].sentences[0];
  assert.equal(first(emitter({ lods: lods([{ burstTime: 0, spawnCount: 12, repeatTime: 0 }]) })), 'A burst of 12.');
  assert.equal(first(emitter({ lods: lods([{ burstTime: 0, spawnCount: 40, repeatTime: 0 }]) })), 'A burst of 40, at most 30 at a time.');
  assert.equal(first(emitter({ lods: lods([]), modules: [on('EventReceiverSpawn', {})] })), 'Set off by the particles of another emitter.');
  assert.equal(first(emitter({ lods: lods([]) })), 'Makes no particles by itself.');
});

test('an effect: once or looping, what is on its timeline, what is in another file', () => {
  const once = describeEffect('x.effect', file([emitter()], [SOUND]));
  assert.equal(once.summary, 'Plays once, for 2 s, with 1 emitter and 1 sound.');
  assert.deepEqual(once.timeline.map((t) => [t.kind, t.detail, t.from]), [['particles', 'up.particle', 0], ['sound', 'made_up_hiss', 0.5]]);
  const loop = describeEffect('x.effect', file([emitter(), emitter()], [LOOP]));
  assert.equal(loop.summary, 'Plays on until it is stopped (its timeline is 2 s long), with 2 emitters.');
  assert.equal(loop.timeline.length, 1); // the loop's mark is not a thing that plays
  const apart = file([emitter()]);
  const [own] = apart.Data.EmbeddedFiles.splice(0, 1);
  assert.deepEqual(describeEffect('x.effect', apart).elsewhere, ['made\\up.particle']);
  const read = describeEffect('x.effect', apart, new Map([['made\\up.particle', { Data: { RootChunk: own.Content } }]]));
  assert.deepEqual([read.elsewhere, read.systems[0].name, read.systems[0].emitters.length], [[], 'up.particle', 1]);
});

test('kinds come from the name, then the folders, then the emitters', () => {
  assert.equal(kindOf('base\\fx\\made\\e_steam_thing.effect'), 'Smoke and steam');
  assert.equal(kindOf('base\\fx\\fire\\thing_01.effect'), 'Fire');
  assert.equal(kindOf('base\\fx\\made\\thing_01.effect', [], ['sparks_a', 'sparks_b', 'body']), 'Sparks');
  assert.equal(kindOf('base\\fx\\made\\thing_01.effect', [], ['sparks_a', 'body', 'core']), 'Other');
  assert.equal(kindOf('base\\fx\\made\\thing_01.effect', ['screen'], []), 'On the screen');
  assert.equal(placeOf('ep1\\fx\\quest\\a.effect'), 'Quests (Phantom Liberty)');
  assert.equal(placeOf('base\\fx\\enviroment\\a.effect'), 'Environment');
});

test('found by plain words, small ones left out', () => {
  const e = entryOf('base\\fx\\environment\\smoke\\e_steam_pipe_01.effect', file([emitter()], [LOOP, SOUND]));
  assert.deepEqual([e.kind, e.loops, e.also, e.emitters], ['Smoke and steam', true, ['sound'], 1]);
  const finds = (text: string) => matches(e, wanted(text));
  for (const yes of ['steam', 'steam from a pipe', 'pipes', 'vapour', 'looping steam with sound', 'sparks', 'environment', '']) assert.ok(finds(yes), yes);
  for (const no of ['fire', 'steam light', 'weapon']) assert.ok(!finds(no), no);
});

test('the list is read once and kept until the game changes', async () => {
  const reader = {
    search: async () => ({ items: [{ name: 'base\\fx\\b.effect' }, { name: 'base\\fx\\a.effect' }, { name: 'base\\fx\\a.effect.bak' }, { name: null }] }),
    toJson: async (p: string) => ({ json: p.includes('b.') ? 'not json' : JSON.stringify(file([emitter()])) }),
  };
  const seen: number[] = [];
  const list = await readCatalog('game 1', reader, (done) => seen.push(done));
  assert.deepEqual(list.entries.map((e) => [e.name, e.emitters]), [['a', 1], ['b', 0]]); // one that cannot be read stays, by its name
  assert.deepEqual(seen, [2]);
  const at = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-')), 'in', 'effects.json');
  saveCatalog(at, list);
  assert.deepEqual(loadCatalog(at, 'game 1'), list);
  assert.equal(loadCatalog(at, 'game 2'), undefined);
  assert.equal(loadCatalog(`${at}.none`, 'game 1'), undefined);
  await assert.rejects(readCatalog('g', reader, undefined, () => true), /stopped/);
});

test('the page: every value escaped, no style in the HTML, the sheet and its grid', () => {
  const info = describeEffect('a\\<b>.effect', file([emitter({ editorName: '<i>"x"</i>' })], [LOOP, SOUND]));
  const entry: Entry = { path: 'a\\<b>.effect', name: '<b>', kind: 'Fire', place: 'Weapons', loops: true, length: 2, emitters: 1, also: [], beams: false, words: '' };
  const html = render(entry, info, 5);
  assert.match(html, /data-do="gameTab" hidden /); // a REDcode without the game's tab
  assert.match(render(entry, info, 5, false, 'ahead', true), /data-do="gameTab" title[^>]*>Game Tab</);
  assert.ok(!/<b>|<i>/.test(html) && html.includes('&lt;i&gt;&quot;x&quot;&lt;/i&gt;'));
  assert.ok(!/ style=/.test(html));
  assert.ok(html.includes('data-picture="made\\sheet.xbm"') && html.includes('4 by 2 pictures'));
  assert.match(html, /<option selected>5<\/option>/);
  assert.ok(!/NaN|undefined/.test(html));
  assert.deepEqual(ticks(2), [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2]);
  assert.deepEqual(ticks(0), [0]);
});

test('a short word is not found in the middle of things: "lib" is not Phantom Liberty', () => {
  const at = (path: string) => entryOf(path, file([emitter()]));
  const finds = (path: string, text: string) => matches(at(path), wanted(text));
  assert.ok(finds('base\\fx\\_library\\fire\\lib_fire.effect', 'lib fire'));
  assert.ok(!finds('ep1\\fx\\fire\\big_fire.effect', 'lib fire'));
  assert.ok(finds('ep1\\fx\\fire\\big_fire.effect', 'liberty fire'));
  assert.ok(finds('ep1\\fx\\fire\\big_fire.effect', 'ep1 fire'));
  assert.ok(!finds('base\\fx\\weapons\\w_pistol_liberty_muzzle.effect', 'lib'));
});

test('a search REDbridge cuts short is asked for again in parts, until every file is there', async () => {
  const names = ['a\\one.effect', 'a\\two.effect', 'a\\zoo.effect', 'a\\B.effect', 'a\\5.effect', 'a\\one.effects', 'a\\x.mesh'];
  const asked: string[] = [];
  const search = (cap: number) => async (query: string) => {
    asked.push(query);
    const all = names.filter((n) => n.toLowerCase().includes(query));
    return { total: all.length, items: all.slice(0, cap).map((name) => ({ name })) };
  };
  const every = names.slice(0, 5).sort();
  assert.deepEqual(await filesEnding({ search: search(100) }, '.effect'), every);
  assert.deepEqual(asked, ['.effect']);
  assert.deepEqual(await filesEnding({ search: search(1) }, '.effect'), every); // "two" and "zoo" need the letter before the last too
});

test('a trail is one ribbon through its particles, not a tail on each', () => {
  const drawn = (type: string) => describeEffect('x.effect', file([emitter({ particleDrawer: { HandleId: '50', Data: { $type: `CParticleDrawer${type}` } } })])).systems[0].emitters[0].sentences.join(' ');
  assert.match(drawn('Trail'), /Drawn as one ribbon, from each to the next/);
  assert.match(drawn('FacingTrail'), /Drawn as one ribbon that faces the camera, from each to the next/);
});

test('over a life, the speed is how many pictures it goes through, as seen in the game', () => {
  const says = (speed: number, first: number) => {
    const e: any = emitter();
    const m = e.modules.map((h: any) => h.Data ?? h).find((x: any) => /TextureAnimation/.test(x.$type));
    Object.assign(m, { animationMode: 'TAM_LifeTime', animationSpeed: fixed(speed), initialFrame: fixed(first) });
    return describeEffect('x.effect', file([e])).systems[0].emitters[0].sentences.find((s) => /picture.*life|keeps one/.test(s));
  };
  const { columns, rows } = describeEffect('x.effect', file([emitter()])).systems[0].emitters[0].picture!;
  const all = columns * rows;
  assert.equal(says(all, 0), `It plays all ${all} pictures over its life.`);
  assert.equal(says(1, 0), 'It keeps one picture.');
  assert.equal(says(all - 2, 1), `It plays ${all - 2} of its ${all} pictures over its life, starting 1 in.`);
});
