// A shattered shape as an effect: each piece an emitter of one particle, drawn with its own mesh, made from the game's
// paper scrap (the fire material on a small mesh that tumbles), given the fire's own settings so it burns. As played in
// the game on 2026-12-31 (docs/testing.md, "3D effects, the probe"): at most 15 emitters to a particle system, since 20
// in one crashed the game and none of the game's own has more than 15. Everything of the game's is read from the
// modder's own game; nothing of it is here. No VS Code imports.
import { cloneEffect, particleSystems, print } from '../particles/effect.ts';
import { addPart, piece, removeEmitter, removeItem } from '../particles/parts.ts';
import { handles, repack } from '../particles/renderData.ts';
import { type Sheet, setSheet } from '../particles/sheet.ts';
import { type Physics, type Start, modules } from './motion.ts';

type Json = Record<string, any>;

/** The game's effect a piece is made from, its emitter, and the fire whose settings make a piece burn. */
export const SCRAPS = 'base\\fx\\_library\\fire\\lib_explosion_grenade_trash_01.effect';
export const SCRAP = 'paper-2';
export const FIRE_EFFECT = 'base\\fx\\_library\\fire\\lib_fire_medium.effect';
export const FIRE_EMITTER = 'fire_3';
/** The mesh each piece's is imported over, and the sheet a piece plays unless it is given another. */
export const PIECE_TEMPLATE = 'base\\fx\\meshes\\fx_curved_plane.mesh';
export const FIRE_SHEET: Omit<Sheet, 'role'> = { path: 'base\\fx\\_textures\\fire\\fx_gasalin_fire_medium_v001_8x8_d.xbm', columns: 8, rows: 8, noAlpha: 1 };

/** The most emitters EDGEfx puts in one particle system. */
export const PER_SYSTEM = 15;

const must = <T>(x: T | null | undefined | false, what: string): T => { if (!x) throw new Error(`This game's files are not as EDGEfx expects (${what}), so it cannot shatter a shape.`); return x; };

/** The fire's material and its settings, from lib_fire_medium's JSON: what makes a piece glow (its Temperature above all). */
export function fireSettings(fire: Json): { base: string; values: Json[] } {
  const r = handles(fire);
  const e = must(particleSystems(fire, r).flatMap(({ system }) => (system.emitters ?? []).map(r)).find((x: Json) => x?.editorName === FIRE_EMITTER), FIRE_EMITTER);
  const inst = must(r(e.localMaterialInstance), 'the fire\'s material');
  const values = must(inst.values, 'the fire\'s material');
  must(!JSON.stringify(values).includes('Handle'), 'the fire\'s material');
  return { base: String(inst.baseMaterial?.DepotPath?.$value ?? ''), values: JSON.parse(JSON.stringify(values)) };
}

/** The scraps' effect cut down to the one paper scrap, at `gamePath`. */
function scrapAlone(scraps: Json, gamePath: string): Json {
  const file = cloneEffect(scraps, gamePath);
  let r = handles(file);
  const all = () => particleSystems(file, r).flatMap(({ system }) => (system.emitters ?? []).map((h: Json) => r(h)));
  must(all().some((e: Json) => e?.editorName === SCRAP), SCRAP);
  for (let at = all().length - 1; at >= 0; at--) if (all()[at]?.editorName !== SCRAP) { removeEmitter(file, at); r = handles(file); }
  for (let at = file.Data.RootChunk.events.length - 1; at >= 0; at--) {
    const t = r(file.Data.RootChunk.events[at])?.$type;
    if (t && t !== 'effectTrackItemParticles' && t !== 'effectTrackItemLoopMarker') { removeItem(file, at); r = handles(file); }
  }
  must(particleSystems(file, r).length === 1 && all().length === 1, 'one paper scrap');
  return file;
}

/**
 * The scraps' effect with `count` copies of the paper scrap, at most PER_SYSTEM to a particle system: as many systems
 * as that takes, all from the start of the effect, the last one with what is left.
 */
export function scrapsFor(scraps: Json, gamePath: string, count: number): Json {
  const file = scrapAlone(scraps, gamePath);
  const seed = scrapAlone(scraps, gamePath);
  const systems = Math.ceil(count / PER_SYSTEM);
  for (let s = 1; s < systems; s++) addPart(file, gamePath, seed, { system: 0 }, { at: 0 });
  const r = handles(file);
  particleSystems(file, r).forEach(({ system }, s) => {
    const want = Math.min(PER_SYSTEM, count - s * PER_SYSTEM);
    const one = system.emitters[0];
    for (let i = 1; i < want; i++) system.emitters.push(piece(one, r, file));
  });
  return file;
}

export interface Built { meshes: string[]; sheet: Omit<Sheet, 'role'>; life: number }

/**
 * The effect, to be at `gamePath`: piece i drawn with meshes[i], starting as starts[i], living `life` seconds and playing
 * the sheet over it. `scraps` and `fire` are the JSON of SCRAPS and FIRE_EFFECT.
 */
export function buildShatter(scraps: Json, fire: Json, gamePath: string, starts: Start[], physics: Physics, b: Built): Json {
  if (starts.length !== b.meshes.length || !starts.length) throw new Error('Each piece needs its mesh.');
  if (!(b.life >= 0.5 && b.life <= 30)) throw new Error('The pieces can live from 0.5 to 30 seconds.');
  const { base, values } = fireSettings(fire);
  const file = scrapsFor(scraps, gamePath, starts.length);
  let r = handles(file);
  let next = 1 + Math.max(...[...print(file).matchAll(/"Handle(?:Ref)?Id":"(\d+)"/g)].map((m) => Number(m[1])));
  const id = () => String(next++);
  const emitters = particleSystems(file, r).flatMap(({ system }) => system.emitters.map((h: Json) => r(h)));
  must(emitters.length === starts.length, 'as many emitters as pieces');
  emitters.forEach((e: Json, i: number) => {
    e.editorName = `piece_${String(i + 1).padStart(2, '0')}`;
    must(r(e.particleDrawer)?.$type === 'CParticleDrawerMesh', 'a mesh drawer');
    r(e.particleDrawer).meshes = [{ DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: b.meshes[i] }, Flags: 'Default' }];
    e.modules = modules(starts[i], physics, b.life, id);
    e.maxParticles = 1;
    e.emitterLoops = 1;
    e.initialParticleCount = 0;
    for (const lod of e.lods) {
      lod.burstList = [{ $type: 'ParticleBurst', burstTime: 0, repeatTime: 0, spawnCount: 1, spawnTimeRange: 0 }];
      lod.emitterDurationSettings.emitterDuration = 1;
    }
  });
  r = handles(file);
  for (const e of emitters) {
    for (const lod of e.lods) {
      const rate = must(r(lod.birthRate), 'birth rate');
      if ('value' in rate) rate.value = 0; else for (const k of rate.curves?.Elements ?? []) k.Value = 0;
    }
    const inst = must(r(e.localMaterialInstance), 'the scrap\'s material');
    must(String(inst.baseMaterial?.DepotPath?.$value ?? '') === base, 'the scrap and the fire on one material');
    inst.values = JSON.parse(JSON.stringify(values));
    setSheet(e, r, b.sheet, b.sheet.columns * b.sheet.rows > 1 ? { how: 'life', pictures: b.sheet.columns * b.sheet.rows } : { how: 'one' });
    repack(e, r);
  }
  const root = file.Data.RootChunk;
  const length = b.life + 0.5;
  root.length = length;
  for (const x of root.events.map(r)) if (x?.$type === 'effectTrackItemParticles') Object.assign(x, { timeBegin: 0, timeDuration: length });
  return file;
}
