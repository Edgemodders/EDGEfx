// Try in Game, the part without VS Code: an effect the game does not have (a copy of the modder's own),
// or one of the game's with every emitter but one silenced (Solo), is packed into EDGEfx's own archive,
// edgefx_try.archive, for EDGEfx's app in the game to swap in and play. All of them play under one game
// path, edgefx\try\playing.effect: it never meets a mod's file, and a swap is known to show the new version
// of a path the archive already had (P-P, docs/testing.md). With a path for each, a whole copy played after a
// Solo looked like the Solo still (the owner's run, 2026-12-19); why the game did that is not known.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { cloneEffect, particleSystems, print } from '../particles/effect.ts';
import { handles, sync } from '../particles/renderData.ts';
import { onDisk } from './items.ts';
import { carryTextures, rootOf } from './ownPicture.ts';

type Json = Record<string, any>;

export const TRY_ARCHIVE = 'edgefx_try';
/** The game path of whatever is tried. */
export const TRY_PATH = 'edgefx\\try\\playing.effect';

export interface Packer {
  toJson(path: string): Promise<{ json: string | null }>;
  fileToJson(file: string): Promise<{ json: string | null }>;
  fromJson(outFile: string, source: { json: string }): Promise<unknown>;
  pack(dir: string, outDir: string, modName: string): Promise<unknown>;
}

/** One emitter, by its particle system's place in the effect and its own place in that system. */
export interface Which { system: number; emitter: number }

/** Makes an emitter make no particles: no rate, no bursts, none at the start. */
function silence(e: Json, resolve: (h: unknown) => any): void {
  e.initialParticleCount = 0;
  for (const lod of e.lods ?? []) {
    for (const b of lod.burstList ?? []) b.spawnCount = 0;
    const rate = resolve(lod.birthRate);
    if (!rate) continue;
    if ('value' in rate) rate.value = 0;
    else if ('min' in rate) rate.min = rate.max = 0;
    else if (rate.curves?.Elements) for (const k of rate.curves.Elements) k.Value = 0;
    else throw new Error(`EDGEfx cannot silence ${e.editorName}: its birth rate is a ${rate.$type}.`);
  }
}

/**
 * Silences every emitter of an effect but one, on both sides of each (the packed copy is what plays).
 * Answers the one kept and those silenced, by name.
 */
export function solo(file: Json, keep: Which): { kept: string; silenced: string[] } {
  const resolve = handles(file);
  const before = JSON.parse(print(file));
  const resolveBefore = handles(before);
  const now = particleSystems(file, resolve);
  const was = particleSystems(before, resolveBefore);
  const kept = now[keep.system] && resolve(now[keep.system].system.emitters?.[keep.emitter]);
  if (!kept) throw new Error(`The effect has no emitter ${keep.emitter + 1} in its particle system ${keep.system + 1}.`);
  const silenced: string[] = [];
  now.forEach(({ system }, s) => (system.emitters ?? []).forEach((h: unknown, i: number) => {
    if (s === keep.system && i === keep.emitter) return;
    const e = resolve(h);
    silence(e, resolve);
    sync(resolveBefore(was[s].system.emitters[i]), e, resolve, resolveBefore);
    silenced.push(e.editorName || `emitter ${i + 1}`);
  }));
  return { kept: kept.editorName || `emitter ${keep.emitter + 1}`, silenced };
}

/** The archive the packing wrote. */
function archiveIn(dir: string): string {
  for (const e of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (e.isFile() && e.name === `${TRY_ARCHIVE}.archive`) return path.join(e.parentPath, e.name);
  }
  throw new Error('REDbridge packed no archive.');
}

/**
 * Packs an effect for Try in Game: a game effect by its path, or a file on disk, made Solo when asked.
 * `staging` is a folder of EDGEfx's own, emptied each time. Answers the archive and the game path to play.
 */
export async function prepare(bridge: Packer, from: { path: string; file?: string }, staging: string, keep?: Which): Promise<{ archive: string; path: string; kept?: string; silenced?: string[] }> {
  const json = JSON.parse((await (from.file ? bridge.fileToJson(from.file) : bridge.toJson(from.path))).json ?? 'null');
  if (json?.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${from.file ?? from.path} could not be read as an effect.`);
  const copy = cloneEffect(json, TRY_PATH);
  const own = from.file ? rootOf(from.file, from.path) : undefined;
  const said = keep ? solo(copy, keep) : {};
  fs.rmSync(staging, { recursive: true, force: true });
  const work = path.join(staging, 'archive');
  const file = onDisk(work, TRY_PATH);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  carryTextures(copy, own, TRY_PATH, work);
  await bridge.fromJson(file, { json: print(copy) });
  if (!fs.existsSync(file)) throw new Error('REDbridge did not write the effect to try.');
  const out = path.join(staging, 'packed');
  await bridge.pack(work, out, TRY_ARCHIVE);
  return { archive: archiveIn(out), path: TRY_PATH, ...said };
}
