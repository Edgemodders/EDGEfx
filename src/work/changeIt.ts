// A change in plain terms, saved: an effect or particle file of the modder's own is read through REDbridge,
// changed (src/particles/change.ts) and written back in its place, and a Desk or Library item's version is
// raised. Never a file in the game's folder. No VS Code imports.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { type Change, type Changed, changeFile } from '../particles/change.ts';
import { print } from '../particles/effect.ts';
import { readMaterials } from '../particles/paint.ts';
import { COLOURS } from '../effects/colours.ts';
import { changedItem, isInside } from './items.ts';

export interface Writer {
  /** For the colours of the game's materials. */
  toJson?(path: string): Promise<{ json: string | null }>;
  fileToJson(file: string): Promise<{ json: string | null }>;
  fromJson(outFile: string, source: { json: string }): Promise<unknown>;
}

export { COLOURS };

/** A colour as the modder wrote it: a name above, or #rrggbb. */
export function colour(text: string): [number, number, number] {
  const named = COLOURS[text.trim().toLowerCase()];
  if (named) return named;
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text.trim());
  if (!m) throw new Error(`Not a colour: "${text}". Name one (${Object.keys(COLOURS).join(', ')}) or write it as #3080ff.`);
  return [1, 2, 3].map((i) => parseInt(m[i], 16)) as [number, number, number];
}

/** Changes a file in place. Answers what was done to each emitter; writes nothing when nothing was done. */
export async function applyChanges(bridge: Writer, file: string, changes: Change[], only?: number | 'light', gameDir?: string): Promise<{ changed: Changed[]; saved: boolean }> {
  if (!/\.(effect|particle)$/i.test(file)) throw new Error('Only an .effect or .particle file can be changed.');
  if (gameDir && isInside(path.resolve(file), path.resolve(gameDir))) throw new Error("EDGEfx does not change files in the game's folder. Clone the effect to the Desk, and change the copy.");
  const json = JSON.parse((await bridge.fileToJson(file)).json ?? 'null');
  if (!json) throw new Error(`${file} could not be read.`);
  const changed = changeFile(json, changes, only, changes.some((c) => c.what === 'colour') ? await readMaterials(bridge, json) : undefined);
  if (!changed.some((c) => c.did.length)) return { changed, saved: false };
  await save(bridge, file, json);
  return { changed, saved: true };
}

/** Writes a changed file in its place, whole or not at all, and raises its item's version. */
async function save(bridge: Writer, file: string, json: unknown): Promise<void> {
  const temp = `${file}.edgefx-${process.pid}.tmp`;
  try {
    await bridge.fromJson(temp, { json: print(json as Record<string, any>) });
    if (!fs.existsSync(temp)) throw new Error('REDbridge did not write the changed file.');
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  changedItem(file);
}

/** Reads an effect of the modder's own, changes it and saves it. Nothing is saved when `change` throws. */
export async function rewrite(bridge: Writer, file: string, change: (json: Record<string, any>) => void, gameDir?: string): Promise<void> {
  if (!/\.effect$/i.test(file)) throw new Error('Only an .effect has parts.');
  if (gameDir && isInside(path.resolve(file), path.resolve(gameDir))) throw new Error("EDGEfx does not change files in the game's folder. Clone the effect to the Desk, and change the copy.");
  const json = JSON.parse((await bridge.fileToJson(file)).json ?? 'null');
  if (!json) throw new Error(`${file} could not be read.`);
  change(json);
  await save(bridge, file, json);
}

/** What was done, in a sentence or two. */
export function said(changed: Changed[]): string {
  const light = changed.find((c) => c.light && c.did.length);
  const all = changed.filter((c) => !c.light);
  const done = all.filter((c) => c.did.length);
  const left = changed.filter((c) => c.skipped);
  const what = [...new Set(done.flatMap((c) => c.did))];
  return [
    done.length ? `${done.length} of ${all.length} emitters changed: ${what.join(', ')}.` : light ? '' : 'Nothing it has fits that change.',
    light ? `Its light: ${light.did.join(', ')}.` : '',
    ...left.map((c) => `${c.emitter} was left as it is: ${c.skipped}`),
  ].filter(Boolean).join(' ');
}
