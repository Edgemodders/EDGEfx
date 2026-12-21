// Parts of an effect of the modder's own, added, taken away and moved, and saved: for the page, its commands and the MCP
// server. What costs money is drawn by `draw`, only once everything that can be checked before has been. No VS Code imports.
import * as fs from 'node:fs';
import { particleSystems } from '../particles/effect.ts';
import { addLight, addPart, removeEmitter, removeItem, setStart } from '../particles/parts.ts';
import { handles } from '../particles/renderData.ts';
import type { Sheet } from '../particles/sheet.ts';
import { describeEffect, layoutOf, timelineItem } from '../effects/describe.ts';
import { mayChange, rewrite } from './changeIt.ts';
import { BASE, PUFF, type Plain, STARTS, makeEffect } from './create.ts';
import { onDisk } from './items.ts';
import type { Bridge, Image } from './makeIt.ts';
import { newPicturePath, readPicture, rootOf, writeTexture } from './ownPicture.ts';

type Json = Record<string, any>;
type Rgb = [number, number, number];

/** An effect of the modder's own. */
export interface Own { file: string; gamePath: string }

const FIRE = 'base\\fx\\_library\\fire\\lib_fire_medium.effect';
const SPARKS = 'base\\fx\\_library\\sparks\\lib_sparks_impact_small_02.effect';

async function gameEffect(bridge: Bridge, path: string): Promise<Json> {
  const json = JSON.parse((await bridge.toJson(path)).json ?? 'null');
  if (json?.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${path} could not be read as an effect.`);
  return json;
}

/** The place of a part of an effect, counted over the whole effect, as its particle system and its place there. */
export function placeOf(file: Json, emitter: number): { system: number; emitter: number } {
  const r = handles(file);
  let n = 0;
  for (const [s, { system }] of particleSystems(file, r).entries()) { const here = (system.emitters ?? []).length; if (emitter < n + here) return { system: s, emitter: emitter - n }; n += here; }
  throw new Error(`It has no emitter ${emitter + 1}: it has ${n}.`);
}

export interface FromStart { start: string; name?: string; rgb?: Rgb; metres?: number; seconds?: number; draw?: () => Promise<Image> }

/** Adds a part from one of Create's starts. A plain one may get a picture: drawn, or an image on disk. */
export async function addFromStart(bridge: Bridge, to: Own, w: FromStart, at: number, staging: string, gameDir?: string): Promise<{ name: string; image?: Image }> {
  const start = STARTS.find((s) => s.id === w.start);
  if (!start) throw new Error(`There is no start ${w.start}. It can be: ${STARTS.map((s) => s.id).join(', ')}.`);
  mayChange(to.file, gameDir, 'effect'); // before anything is made, or drawn and paid for
  const label = start.label.split(',')[0].toLowerCase();
  const name = w.name?.trim() || label;
  if (start.path) {
    if (w.draw) throw new Error("A part of the game's comes with its own picture. Add it first, then give it another.");
    const from = await gameEffect(bridge, start.path);
    // A name goes on a part of one emitter; one of many keeps the game's names, and is called by its start.
    const named = await rewrite(bridge, to.file, (json) => {
      const s = addPart(json, to.gamePath, from, { system: 0 }, { at, name: w.name?.trim() || undefined });
      return (particleSystems(json, handles(json))[s].system.emitters ?? []).length === 1;
    }, gameDir);
    return { name: named ? name : label };
  }
  const base = await gameEffect(bridge, BASE);
  const make = (sheet: Omit<Sheet, 'role'>) => makeEffect(base, 'edgefx\\part.effect', { how: start.id as Plain, seconds: w.seconds ?? 2, metres: w.metres ?? 1.5, rgb: w.rgb ?? [255, 255, 255], sheet });
  // It can be made and added: known before anything is paid for.
  const now = JSON.parse((await bridge.fileToJson(to.file)).json ?? 'null');
  addPart(JSON.parse(JSON.stringify(now)), to.gamePath, make(PUFF), { system: 0 }, { at, name });
  const root = rootOf(to.file, to.gamePath);
  if (w.draw && !root) throw new Error('A picture needs an effect on the Desk, in a project or in the Library, so it has a place beside it.');
  const image = await w.draw?.();
  let sheet = PUFF;
  if (image) {
    sheet = { path: newPicturePath(now, to.gamePath, root!), columns: image.columns, rows: image.rows };
    await writeTexture(bridge, await readPicture(bridge, image.file, staging), 'Diffuse', root!, sheet.path, staging);
  }
  try {
    await rewrite(bridge, to.file, (json) => { addPart(json, to.gamePath, make(sheet), { system: 0 }, { at, name }); }, gameDir);
  } catch (e) {
    if (!image) throw e;
    fs.rmSync(onDisk(root!, sheet.path), { force: true });
    throw new Error(`${e instanceof Error ? e.message : String(e)} The picture is kept, at ${image.file}`);
  }
  return { name, image };
}

/** Adds one part of an effect of the game's, counted over that whole effect from 0. */
export async function addFromGame(bridge: Bridge, to: Own, path: string, emitter: number, at: number, gameDir?: string): Promise<{ name: string }> {
  const from = await gameEffect(bridge, path);
  const place = placeOf(from, emitter);
  const r = handles(from);
  const name = r(particleSystems(from, r)[place.system].system.emitters[place.emitter])?.editorName || `emitter ${emitter + 1}`;
  await rewrite(bridge, to.file, (json) => { addPart(json, to.gamePath, from, place, { at }); }, gameDir);
  return { name };
}

/** Adds a light: a flickering one to an effect that loops, as a fire's, and a flash to one that plays once, as sparks'. */
export async function addOneLight(bridge: Bridge, to: Own, rgb: Rgb, at: number, gameDir?: string): Promise<void> {
  const [fire, sparks] = await Promise.all([gameEffect(bridge, FIRE), gameEffect(bridge, SPARKS)]);
  await rewrite(bridge, to.file, (json) => addLight(json, json.Data.RootChunk.effectLoops?.length ? fire : sparks, rgb, { at }), gameDir);
}

/** The name the page gives what is at a place: an emitter's, or a timeline item's. */
function nameAt(json: Json, which: { emitter: number } | { item: number }): string | undefined {
  const r = handles(json);
  if ('emitter' in which) {
    const place = placeOf(json, which.emitter);
    return r(particleSystems(json, r)[place.system].system.emitters[place.emitter])?.editorName || 'No name';
  }
  const x = r(json.Data.RootChunk.events?.[which.item]);
  return x ? timelineItem(x, r)?.label : undefined;
}

/**
 * Takes away an emitter, counted over the whole file from 0, or something else on the timeline by its place there.
 * With `expect`, what the page showed: the name the modder was asked about, what the effect was made of (layoutOf), and
 * a timeline item's own id. An item with an id is found by it; otherwise, when the effect is made of something else
 * now, or that place holds something else, nothing is taken.
 */
export async function removeOne(bridge: Bridge, to: Own, which: { emitter: number } | { item: number }, gameDir?: string, expect?: { name?: string; layout?: string; ruid?: string }): Promise<void> {
  const stale = 'The page was out of date, and is shown again as the effect is now. Nothing was removed.';
  await rewrite(bridge, to.file, (json) => {
    if ('item' in which && expect?.ruid !== undefined) { // found by its own id, when that is the only one with it
      const at = byId(json, expect.ruid, stale);
      if (at !== undefined) { removeItem(json, at); return; }
    }
    if (expect?.layout !== undefined && layoutOf(describeEffect('x', json)) !== expect.layout) throw new Error(stale);
    if (expect?.name !== undefined) {
      let now: string | undefined;
      try { now = nameAt(json, which); } catch { now = undefined; }
      if (now !== expect.name) throw new Error(stale);
    }
    if ('emitter' in which) removeEmitter(json, which.emitter); else removeItem(json, which.item);
  }, gameDir);
}

/**
 * Where an item with this id is on the timeline now, wherever that is. Some of the game's effects give one id to items
 * that play different particle systems, so `system`, the file name of the one the page meant, tells those apart. When
 * none has it, the page was out of date and nothing is done; when more than one still does, it answers undefined.
 */
function byId(json: Json, ruid: string, stale: string, system?: string): number | undefined {
  const r = handles(json);
  const events: Json[] = json.Data.RootChunk.events ?? [];
  const plays = (x: Json | undefined) => String(x?.particleSystem?.DepotPath?.$value ?? '').split(/[\\/]/).pop();
  let all = events.map((h, i) => (String(r(h)?.ruid) === ruid ? i : -1)).filter((i) => i >= 0);
  if (all.length > 1 && system !== undefined) all = all.filter((i) => plays(r(events[i])) === system);
  if (!all.length) throw new Error(stale);
  return all.length === 1 ? all[0] : undefined;
}

/**
 * Moves something on the timeline to another start, in seconds. With its id (and, for particles, the file name of the
 * system), it is found by that, wherever it is now.
 */
export async function moveOne(bridge: Bridge, to: Own, item: number, at: number, gameDir?: string, ruid?: string, system?: string): Promise<void> {
  const stale = 'The page was out of date, and is shown again as the effect is now. Nothing was moved.';
  await rewrite(bridge, to.file, (json) => {
    const found = ruid === undefined ? item : byId(json, ruid, stale, system);
    if (found === undefined) throw new Error(stale); // more than one with that id and that system: which is not known
    setStart(json, found, at);
  }, gameDir);
}
