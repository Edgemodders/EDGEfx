// What the Create view, the Picture page and the MCP server do alike: a new effect on the Desk, and another picture for
// one emitter of the modder's own. A picture that costs money is drawn by `draw`, which the caller gives, and only once
// everything that can be checked before has been. No VS Code imports.
import type { Changed } from '../particles/change.ts';
import { cloneStem, particleSystems, print } from '../particles/effect.ts';
import { handles } from '../particles/renderData.ts';
import { type Play, type Sheet, sheetOf } from '../particles/sheet.ts';
import { type Writer as ChangeWriter, applyChanges, said } from './changeIt.ts';
import { copyEffect } from './copy.ts';
import { BASE, PUFF, type Plain, STARTS, makeEffect } from './create.ts';
import { type Item, deskPath, freeName, nameProblem, newOnDesk, onDisk } from './items.ts';
import { type Importer, newPicturePath, readPicture, rootOf, writeTexture } from './ownPicture.ts';
import { nameFrom } from './words.ts';
import * as fs from 'node:fs';

export type Bridge = ChangeWriter & Importer & { toJson(path: string): Promise<{ json: string | null }> };

/** A picture on disk, and its grid. */
export interface Image { file: string; columns: number; rows: number }

export interface NewEffect {
  /** One of STARTS, by its id. */
  start: string;
  /** Empty: picked from the words, or from what it starts from. */
  name?: string;
  words?: string;
  rgb?: [number, number, number];
  metres: number;
  seconds: number;
  /** Its picture: drawn, or an image of the modder's. Only a plain start takes one. */
  draw?: () => Promise<Image>;
}

/**
 * Makes a new effect on the Desk, or in another folder laid out as the Desk is (`root`: EDGEfx's API writes into the
 * caller's own). `note`: something the modder should know, such as a colour that could not be taken.
 */
export async function createOnDesk(bridge: Bridge, w: NewEffect, staging: string, gameDir?: string, root?: string): Promise<{ item: Item; image?: Image; note?: string }> {
  const start = STARTS.find((s) => s.id === w.start);
  if (!start) throw new Error(`There is no start ${w.start}. It can be: ${STARTS.map((s) => s.id).join(', ')}.`);
  const given = w.name?.trim();
  const name = given || freeName(w.words?.trim() ? nameFrom(w.words) : start.path ? start.label.replace(',', '') : 'New Effect', root);
  const wrong = nameProblem(name, root);
  if (wrong) throw new Error(wrong);
  const gamePath = deskPath(name);

  if (start.path) {
    if (w.draw) throw new Error("A copy of the game's effect comes with its own pictures. Make it first, then give one of its emitters another picture.");
    const item = await newOnDesk(name, start.path, (file) => copyEffect(bridge, { path: start.path! }, gamePath, file), root);
    if (!w.rgb) return { item };
    const r = await applyChanges(bridge, item.file, [{ what: 'colour', rgb: w.rgb }], undefined, gameDir);
    return { item, ...(r.saved ? {} : { note: `${name} keeps its colour: ${said(r.changed)}` }) };
  }

  const base = JSON.parse((await bridge.toJson(BASE)).json ?? 'null');
  const build = (sheet: Omit<Sheet, 'role'>) => makeEffect(base, gamePath, { how: start.id as Plain, seconds: w.seconds, metres: w.metres, rgb: w.rgb ?? [255, 255, 255], sheet });
  build(PUFF); // it can be made: known before anything is paid for
  const image = await w.draw?.();
  const item = await newOnDesk(name, undefined, async (file) => {
    let sheet = PUFF;
    if (image) {
      const root = rootOf(file, gamePath);
      if (!root) throw new Error('The Desk has no place for its picture.');
      sheet = { path: `${cloneStem(gamePath)}_picture.xbm`, columns: image.columns, rows: image.rows };
      await writeTexture(bridge, await readPicture(bridge, image.file, staging), 'Diffuse', root, sheet.path, staging);
    }
    await bridge.fromJson(file, { json: print(build(sheet)) });
  }, root).catch((e) => { throw image ? new Error(`${e instanceof Error ? e.message : String(e)} The picture is kept, at ${image.file}`) : e; });
  return { item, image };
}

/** The game path a file on disk has, from the folder every project, Desk and Library item keeps them in. */
export const gamePathOf = (file: string): string | undefined => /^.*[\\/]source[\\/]archive[\\/](.+)$/i.exec(file)?.[1].replaceAll('/', '\\').toLowerCase();

/** The sheet an emitter draws from, by its place among all of the file's. */
export async function emitterSheet(bridge: Pick<Bridge, 'fileToJson'>, file: string, at: number): Promise<{ json: any; sheet: Sheet }> {
  const json = JSON.parse((await bridge.fileToJson(file)).json ?? 'null');
  if (!json) throw new Error(`${file} could not be read.`);
  const r = handles(json);
  const all = (json.Data.RootChunk.$type === 'CParticleSystem' ? [json.Data.RootChunk] : particleSystems(json, r).map((s) => s.system)).flatMap((s: any) => (s.emitters ?? []).map(r));
  if (!all[at]) throw new Error(`It has no emitter ${at + 1}: it has ${all.length}.`);
  const sheet = sheetOf(r(all[at].localMaterialInstance), r);
  if (!sheet) throw new Error('This emitter draws no picture.');
  return { json, sheet };
}

/** Gives one emitter of the modder's own effect another picture, and saves it: a sheet of the game's, or an image on disk. */
export async function givePicture(bridge: Bridge, a: { file: string; gamePath: string; at: number; from: Image | Omit<Sheet, 'role'>; play?: Play }, staging: string, gameDir?: string): Promise<{ changed: Changed[]; saved: boolean; sheet: Omit<Sheet, 'role'> }> {
  let sheet: Omit<Sheet, 'role'>;
  if ('file' in a.from) {
    const { json, sheet: now } = await emitterSheet(bridge, a.file, a.at);
    const root = rootOf(a.file, a.gamePath);
    if (!root) throw new Error('An image needs an effect on the Desk, in a project or in the Library, so it has a place beside it.');
    const to = newPicturePath(json, a.gamePath, root, now.path);
    await writeTexture(bridge, await readPicture(bridge, a.from.file, staging), now.role, root, to, staging);
    sheet = { path: to, columns: a.from.columns, rows: a.from.rows, noAlpha: 0 };
    const r = await applyChanges(bridge, a.file, [{ what: 'picture', sheet, ...(a.play ? { play: a.play } : {}) }], a.at, gameDir);
    if (!r.saved && to !== now.path) fs.rmSync(onDisk(root, to), { force: true }); // nothing names it
    return { ...r, sheet };
  }
  sheet = a.from;
  return { ...(await applyChanges(bridge, a.file, [{ what: 'picture', sheet, ...(a.play ? { play: a.play } : {}) }], a.at, gameDir)), sheet };
}
