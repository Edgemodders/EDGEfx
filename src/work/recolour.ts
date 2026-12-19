// One colour for a group of effects: the game's, each written as a new file (in a project in place of the game's own,
// or on the Desk), or the modder's own, changed in place. Each starts from what it is, so the same colour again gives
// the same file. One that has no colour to change is not written. No VS Code imports.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { type Changed, changeFile } from '../particles/change.ts';
import { print } from '../particles/effect.ts';
import type { Rgb } from '../particles/heat.ts';
import { readMaterials } from '../particles/paint.ts';
import { applyChanges } from './changeIt.ts';
import { type Writer, type Source, readClone } from './copy.ts';

/** Writes an effect to `file` in another colour, to be at `path` in the game's files. Writes nothing when no colour of it changes. */
export async function recolouredCopy(bridge: Writer, from: Source, gamePath: string, file: string, rgb: Rgb): Promise<Changed[]> {
  const copy = await readClone(bridge, from, gamePath);
  const changed = changeFile(copy, [{ what: 'colour', rgb }], undefined, await readMaterials(bridge, copy));
  if (!changed.some((c) => c.did.length)) return changed;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.edgefx-${process.pid}.tmp`;
  try {
    await bridge.fromJson(temp, { json: print(copy) });
    if (!fs.existsSync(temp)) throw new Error('REDbridge did not write it.');
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  return changed;
}

/** Changes one of the modder's own in place. */
export const recolourInPlace = async (bridge: Writer, file: string, rgb: Rgb, gameDir?: string): Promise<Changed[]> => (await applyChanges(bridge, file, [{ what: 'colour', rgb }], undefined, gameDir)).changed;

/** What became of one, short enough for a list. */
export function inShort(changed: Changed[]): { ok: boolean; text: string } {
  const all = changed.filter((c) => !c.light);
  const done = all.filter((c) => c.did.length).length;
  const light = changed.some((c) => c.light && c.did.length);
  const left = all.filter((c) => c.skipped).length;
  if (!done && !light) return { ok: false, text: all.length ? 'Left as it is: no colour to change' : 'Left as it is: no particles of its own' };
  return { ok: true, text: [done ? `${done} of ${all.length} emitters` : '', light ? 'its light' : ''].filter(Boolean).join(' and ') + (left ? `; ${left} could not be changed` : '') };
}
