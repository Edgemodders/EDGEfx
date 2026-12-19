// A new effect, for the Create view. The plain ones are one emitter of a small effect of the game's, its settings
// replaced: the trial of sheets from words and the picture sheets test played it in the game. The others are copies of
// effects of the game. The base is read from the modder's own game each time; nothing of it is here. No VS Code imports.
import { randomBytes } from 'node:crypto';
import { cloneEffect, particleSystems, print } from '../particles/effect.ts';
import { type Resolve, handles, reproduces, sync } from '../particles/renderData.ts';
import { type Sheet, setSheet } from '../particles/sheet.ts';

type Json = Record<string, any>;

export type Plain = 'once' | 'steady' | 'many' | 'rising';

/** What Create can start from. `path`: an effect of the game, copied. Without one it is a plain effect, made here. */
export interface Start { id: string; label: string; path?: string }
export const STARTS: Start[] = [
  { id: 'once', label: 'One burst' },
  { id: 'steady', label: 'One spot, again and again' },
  { id: 'many', label: 'Many at once, scattered' },
  { id: 'rising', label: 'Rising, again and again' },
  { id: 'fire_small', label: 'Fire, small', path: 'base\\fx\\_library\\fire\\lib_fire_small.effect' },
  { id: 'fire', label: 'Fire, medium', path: 'base\\fx\\_library\\fire\\lib_fire_medium.effect' },
  { id: 'fire_large', label: 'Fire, large', path: 'base\\fx\\_library\\fire\\lib_fire_large.effect' },
  { id: 'smoke', label: 'Smoke, rising slowly', path: 'base\\fx\\environment\\smoke\\e_smoke_ambient_interior_slow_rise_0p5x2_strong.effect' },
  { id: 'steam', label: 'Steam, pouring', path: 'base\\fx\\environment\\smoke\\e_steam_pouring_2_strong.effect' },
  { id: 'dust', label: 'Dust, kicked up', path: 'base\\fx\\_library\\smoke\\lib_dust_kickup.effect' },
  { id: 'sparks', label: 'Sparks, welding', path: 'base\\fx\\_library\\sparks\\lib_sparks_welding_big_01.effect' },
  { id: 'impact', label: 'Sparks, from a hit', path: 'base\\fx\\_library\\sparks\\lib_sparks_impact_small_02.effect' },
  { id: 'electric', label: 'Electricity', path: 'base\\fx\\quest\\q003\\q003_03_deal\\electric_fx.effect' },
  { id: 'explosion', label: 'Explosion, small', path: 'base\\fx\\_library\\fire\\lib_explosion_small_01.effect' },
];

/** The game's effect a plain one is made from, and the sheet it shows until it gets another: a puff of smoke. */
export const BASE = 'base\\fx\\quest\\q116\\q116_05_mikoshi\\q116_v_disintegration.effect';
export const PUFF: Omit<Sheet, 'role'> = { path: 'base\\fx\\_textures\\smoke\\fx_smoke_puff_8x8.xbm', columns: 8, rows: 8 };

export interface Wanted {
  how: Plain;
  /** How long each particle lives, in seconds, and how wide it all is, in metres. */
  seconds: number;
  metres: number;
  rgb: [number, number, number];
  sheet: Omit<Sheet, 'role'>;
}

const must = <T>(x: T | null | undefined | false, what: string): T => { if (!x) throw new Error(`This game's files are not as EDGEfx expects (${what}), so it cannot make a new effect. Clone one of the game's instead.`); return x; };

function settle(e: Json, r: Resolve, w: Wanted): void {
  const on = (type: string): Json => must((e.modules as Json[]).map(r).find((m) => m?.$type === `CParticle${type}` && m.isEnabled), type);
  const between = (v: Json, low: number, high: number) => { const x = must(r(v), 'a range'); must('min' in x, 'a range'); x.min = low; x.max = high; };
  const loops = w.how === 'steady' || w.how === 'rising';
  const many = w.how === 'many';
  const few = w.how === 'rising' ? 6 : 3; // how many are there at a time, when it goes on and on
  e.editorName = 'main';
  e.initialParticleCount = 0;
  e.maxParticles = many ? 16 : loops ? few + 2 : 1;
  e.emitterLoops = loops ? 0 : 1; // 0: it goes on, as the game's own looping effects have it
  for (const lod of e.lods) {
    for (const k of must(r(lod.birthRate)?.curves?.Elements, 'birth rate')) k.Value = loops ? few / w.seconds : 0;
    lod.burstList = loops ? [] : [{ $type: 'ParticleBurst', burstTime: 0, repeatTime: 0, spawnCount: many ? 14 : 1, spawnTimeRange: 0 }];
    Object.assign(lod.emitterDelaySettings, { emitterDelay: 0, emitterDelayLow: 0, useEmitterDelayRange: 0 });
    Object.assign(lod.emitterDurationSettings, { emitterDuration: loops ? w.seconds : w.seconds / 2, emitterDurationLow: 0, useEmitterDurationRange: 0 });
  }
  between(on('InitializerAlpha').alpha, 1, 1);
  between(on('InitializerLifeTime').lifeTime, w.seconds * (many ? 0.7 : 1), w.seconds);
  between(on('InitializerRotation').rotation, 0, w.how === 'once' ? 0 : 1);
  between(on('InitializerRotationRate').rotationRate, 0, 0);
  const size = on('InitializerSize');
  size.scale = 1;
  const s = must(r(size.size), 'size');
  [s.min.X, s.max.X] = many ? [w.metres * 0.2, w.metres * 0.45] : w.how === 'rising' ? [w.metres * 0.7, w.metres] : [w.metres, w.metres];
  const sphere = on('InitializerSpawnSphere');
  must(r(sphere.outerRadius), 'spawn sphere').value = many ? w.metres * 0.4 : w.how === 'rising' ? w.metres * 0.1 : 0;
  must(r(sphere.forceScale), 'spawn sphere').value = 0;
  const speed = on('InitializerVelocity');
  speed.scale = w.how === 'rising' ? 1 : 0;
  const v = must(r(speed.velocity), 'velocity');
  const up = (w.metres * 1.5) / w.seconds; // it climbs one and a half times its width while it lives
  for (const [k, z] of [['min', up * 0.8], ['max', up * 1.2]] as const) Object.assign(v[k], { X: 0, Y: 0, Z: z });
  // The sheet itself grows and fades, so nothing else does.
  const fade = must(r(on('ModificatorAlphaOverLife').alpha)?.curves, 'alpha over life');
  fade.Elements = [0, 1].map((Point) => ({ ...fade.Elements[0], Point, Value: 1 }));
  const grow = must(r(on('ModificatorSizeOverLife').size), 'size over life');
  for (const k of Object.keys(grow)) delete grow[k];
  Object.assign(grow, { $type: 'CEvaluatorVectorConst', freeAxes: 'FVA_One', spill: 1, value: { $type: 'Vector4', W: 0, X: 1, Y: 0, Z: 0 } });
  const values: Json[] = must(r(e.localMaterialInstance)?.values, 'material');
  const set = (k: string, x: unknown) => { must(values.find((y) => k in y), k)[k] = x; };
  set('ColorMultiplier', 2);
  set('Color', { $type: 'Color', Red: w.rgb[0], Green: w.rgb[1], Blue: w.rgb[2], Alpha: 255 });
  setSheet(e, r, w.sheet, w.sheet.columns * w.sheet.rows > 1 ? { how: 'life', pictures: w.sheet.columns * w.sheet.rows } : { how: 'one' });
}

/** A plain new effect, to be at `gamePath`, from the base effect's JSON. */
export function makeEffect(base: Json, gamePath: string, w: Wanted): Json {
  if (!(w.seconds >= 0.1 && w.seconds <= 60)) throw new Error('It can last from 0.1 to 60 seconds.');
  if (!(w.metres >= 0.01 && w.metres <= 50)) throw new Error('It can be from 0.01 to 50 metres wide.');
  const file = cloneEffect(base, gamePath);
  const r = handles(file);
  const root = file.Data.RootChunk;
  const loops = w.how === 'steady' || w.how === 'rising';
  const length = loops ? w.seconds : w.seconds + 0.5;
  root.length = length;
  for (const x of root.events.map(r)) if (x?.$type === 'effectTrackItemParticles') Object.assign(x, { timeBegin: 0, timeDuration: length });
  if (loops) {
    // As the game's looping effects have it: the loop, and a marker for it on a track of its own.
    let free = 0;
    JSON.stringify(file, (k, v) => { if (k === 'HandleId') free = Math.max(free, Number(v) + 1); return v; });
    root.effectLoops = [{ $type: 'effectLoopData', startTime: 0, endTime: length }];
    root.events.push({ HandleId: String(free), Data: { $type: 'effectTrackItemLoopMarker', ruid: String(randomBytes(7).readUIntBE(0, 6)), timeBegin: 0, timeDuration: length } });
    const empty = (r(root.trackRoot)?.tracks ?? []).map(r).find((t: Json | null) => t?.items?.length === 0);
    must(empty, 'an empty track').items.push({ HandleRefId: String(free) });
  }
  const e = must(r(particleSystems(file, r)[0]?.system?.emitters?.[0]), 'its emitter');
  const before = JSON.parse(print({ e })).e;
  settle(e, r, w);
  const was = handles({ Data: before });
  sync(before, e, r, (h) => was(h) ?? r(h));
  must(reproduces(e, r), 'the packed copy');
  return file;
}
