// A change in plain terms, saved: an effect or particle file of the modder's own is read through REDbridge,
// changed (src/particles/change.ts) and written back in its place, and a Desk or Library item's version is
// raised. Never a file in the game's folder. No VS Code imports.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { type Change, type Changed, changeFile } from '../particles/change.ts';
import { print } from '../particles/effect.ts';
import { changedItem, isInside } from './items.ts';

export interface Writer {
  fileToJson(file: string): Promise<{ json: string | null }>;
  fromJson(outFile: string, source: { json: string }): Promise<unknown>;
}

/** The colours a modder can name, as the game's own particles often are. */
export const COLOURS: Record<string, [number, number, number]> = {
  red: [255, 40, 30], orange: [255, 120, 20], yellow: [255, 220, 40], green: [40, 230, 80], cyan: [20, 220, 255],
  blue: [40, 110, 255], purple: [150, 60, 255], pink: [255, 60, 190], white: [255, 255, 255],
};

/** A colour as the modder wrote it: a name above, or #rrggbb. */
export function colour(text: string): [number, number, number] {
  const named = COLOURS[text.trim().toLowerCase()];
  if (named) return named;
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text.trim());
  if (!m) throw new Error(`Not a colour: "${text}". Name one (${Object.keys(COLOURS).join(', ')}) or write it as #3080ff.`);
  return [1, 2, 3].map((i) => parseInt(m[i], 16)) as [number, number, number];
}

/** Changes a file in place. Answers what was done to each emitter; writes nothing when nothing was done. */
export async function applyChanges(bridge: Writer, file: string, changes: Change[], only?: number, gameDir?: string): Promise<{ changed: Changed[]; saved: boolean }> {
  if (!/\.(effect|particle)$/i.test(file)) throw new Error('Only an .effect or .particle file can be changed.');
  if (gameDir && isInside(path.resolve(file), path.resolve(gameDir))) throw new Error("EDGEfx does not change files in the game's folder. Clone the effect to the Desk, and change the copy.");
  const json = JSON.parse((await bridge.fileToJson(file)).json ?? 'null');
  if (!json) throw new Error(`${file} could not be read.`);
  const changed = changeFile(json, changes, only);
  if (!changed.some((c) => c.did.length)) return { changed, saved: false };
  const temp = `${file}.edgefx-${process.pid}.tmp`;
  try {
    await bridge.fromJson(temp, { json: print(json) });
    if (!fs.existsSync(temp)) throw new Error('REDbridge did not write the changed file.');
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  changedItem(file);
  return { changed, saved: true };
}

/** What was done, in a sentence or two. */
export function said(changed: Changed[]): string {
  const done = changed.filter((c) => c.did.length);
  const left = changed.filter((c) => c.skipped);
  const what = [...new Set(done.flatMap((c) => c.did))];
  return [
    done.length ? `${done.length} of ${changed.length} emitters changed: ${what.join(', ')}.` : 'Nothing it has fits that change.',
    ...left.map((c) => `${c.emitter} was left as it is: ${c.skipped}`),
  ].join(' ');
}
