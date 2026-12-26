// EDGEfx's API for other extensions, returned by activate(): make, change and play an effect (issue #1, for
// EDGEfactory's blocks; the owner's go, 2026-12-26). A caller finds it with vscode.extensions.getExtension and checks
// apiVersion. What it does is what the Create view, Change..., Try in Game and From Words do, with three differences
// the caller asked for:
// - create and change write only into the caller's folder `into`, laid out as the Desk is (<name>.effect.asset\source\
//   archive\...), and add nothing to EDGEfx's Desk. A result is never written over: a taken name gets a number.
// - Nothing in it costs money: the caller asks an image service itself, with sheetPrompt's words, then readySheet.
// - Errors are in words a modder can read, as EDGEfx's own are.
// Documented in docs/api.md.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { entryOf } from './effects/catalog.ts';
import { type Change, type Changed } from './particles/change.ts';
import { NotPlayed, type PlayRequest, type Played, requestFor, whereWords } from './play.ts';
import { applyChanges, colour, said } from './work/changeIt.ts';
import { copyEffect } from './work/copy.ts';
import { STARTS } from './work/create.ts';
import { deskPath, freeName, nameProblem, newOnDesk } from './work/items.ts';
import { type Bridge, createOnDesk, gamePathOf } from './work/makeIt.ts';
import { readPng, writePng } from './work/png.ts';
import { prepare } from './work/tryIt.ts';
import { type Kind, SIDE, promptFor, ready } from './work/words.ts';

export const API_VERSION = 1;

/** A picture sheet: its file, its grid, the order its pictures play in, and how long they last when not at a set speed. */
export interface SheetInfo { file: string; columns: number; rows: number; order: 'rows from the top left'; perSecond?: number; lasts?: { min: number; max: number } }
export interface Made { file: string; gamePath: string; sheet?: SheetInfo; note?: string }
export interface ChangeWanted { what: 'size' | 'count' | 'life' | 'speed' | 'colour' | 'hue'; times?: number; colour?: string; shift?: number }

export interface EdgefxApi {
  readonly apiVersion: number;
  readonly version: string;
  /** The words to send to an image service: a sheet of 8 by 8 pictures ('sheet') or one picture ('one'). */
  sheetPrompt(words: string, kind: Kind): string;
  /** Makes the picture an image service sent back (a PNG) into one an effect can use, written into `into`. */
  readySheet(file: string, kind: Kind, into: string): Promise<{ file: string; columns: number; rows: number }>;
  /** What an effect can start from: four plain ones, which take a picture, and ten of the game's. */
  starts(): { id: string; label: string; takesPicture: boolean }[];
  /** A new effect in `into`. */
  create(a: { name: string; start: string; colour?: string; metres?: number; seconds?: number; picture?: { file: string; columns: number; rows: number }; into: string }): Promise<Made>;
  /** A changed copy of `file` in `into`; `file` stays as it is. */
  change(file: string, changes: ChangeWanted[], into: string): Promise<Made & { said: string }>;
  /** Plays a file in the running game (Try in Game), in front of V or where V looks. Answers where, in words. */
  play(file: string, where?: { where?: 'ahead' | 'look'; ahead?: number }): Promise<string>;
  /** Stops what plays. Answers whether anything did. */
  stop(): Promise<boolean>;
}

const ORDER = 'rows from the top left' as const;

type Packing = Bridge & { pack?: (dir: string, outDir: string, modName: string) => Promise<unknown>; imageToPng?: (file: string, outFile: string) => Promise<unknown> };

/**
 * What the API needs, given by the extension (REDcode's bridge, the game's app through REDnode) or by a test: so this
 * file has no VS Code in it.
 */
export interface Needs {
  /** REDbridge and the game folder. */
  game(): Promise<{ bridge: Packing; dir: string }>;
  /** A folder of EDGEfx's own, emptied for each try. */
  staging: string;
  swap(archive: string): Promise<unknown>;
  play(request: PlayRequest): Promise<Played>;
  stop(): Promise<boolean>;
}

const folderOf = (into: string): string => {
  if (!into || !path.isAbsolute(into)) throw new Error(`The folder to write into must be a full path: ${into || 'none was given'}.`);
  fs.mkdirSync(into, { recursive: true });
  return into;
};

/** How long a sheet's pictures last: once over each particle's life, which a plain start sets from `seconds`. */
const lasts = (start: string, seconds: number) => ({ min: start === 'many' ? Math.round(seconds * 0.7 * 100) / 100 : seconds, max: seconds });

/** A full sentence for any error: NotPlayed already has one. */
const inWords = (e: unknown): Error => (e instanceof NotPlayed ? new Error(e.message) : e instanceof Error ? e : new Error(String(e)));

export function makeApi(needs: Needs, version: string): EdgefxApi {
  /** The bridge and the game folder, in words when they are not there. */
  const reach = async () => {
    try { return await needs.game(); } catch (e) { throw new Error(`EDGEfx cannot read the game's files: ${e instanceof Error ? e.message : String(e)}`); }
  };
  return {
    apiVersion: API_VERSION,
    version,

    sheetPrompt(words, kind) {
      if (kind !== 'sheet' && kind !== 'one') throw new Error(`kind is 'sheet' or 'one', not ${kind}.`);
      return promptFor(kind, words);
    },

    async readySheet(file, kind, into) {
      if (kind !== 'sheet' && kind !== 'one') throw new Error(`kind is 'sheet' or 'one', not ${kind}.`);
      if (!fs.existsSync(file)) throw new Error(`There is no picture at ${file}.`);
      let bytes = fs.readFileSync(file);
      if (bytes.subarray(1, 4).toString('latin1') !== 'PNG') {
        const { bridge } = await reach();
        const png = path.join(folderOf(into), `${path.parse(file).name}.as-png.png`);
        if (!bridge.imageToPng) throw new Error('The picture is not a PNG, and this REDcode cannot turn it into one. Update REDcode, or give a PNG.');
        await bridge.imageToPng(file, png);
        bytes = fs.readFileSync(png);
        fs.rmSync(png, { force: true });
      }
      const side = SIDE[kind];
      const out = path.join(folderOf(into), `${path.parse(file).name.replace(/_\d+x\d+$/, '')}_${side}x${side}.png`);
      fs.writeFileSync(out, writePng(ready(readPng(bytes), side)));
      return { file: out, columns: side, rows: side };
    },

    starts() {
      return STARTS.map((s) => ({ id: s.id, label: s.label, takesPicture: !s.path }));
    },

    async create(a) {
      const into = folderOf(a.into);
      const start = STARTS.find((s) => s.id === a.start);
      if (!start) throw new Error(`There is no start ${a.start}. It can be: ${STARTS.map((s) => s.id).join(', ')}.`);
      if (a.picture && start.path) throw new Error(`${start.label} is a copy of the game's effect, with its own pictures: a picture goes with a plain start (${STARTS.filter((s) => !s.path).map((s) => s.id).join(', ')}).`);
      if (a.picture && !fs.existsSync(a.picture.file)) throw new Error(`There is no picture at ${a.picture.file}.`);
      const seconds = a.seconds ?? 2;
      const name = freeName(a.name?.trim() || start.label.replace(',', ''), into); // a result is never written over
      const wrong = nameProblem(name, into); // a name with nothing usable in it, said before the game is asked
      if (wrong) throw new Error(wrong);
      const { bridge, dir } = await reach();
      try {
        const picture = a.picture;
        const { item, note } = await createOnDesk(bridge, {
          start: start.id, name, metres: a.metres ?? 1.5, seconds,
          ...(a.colour ? { rgb: colour(a.colour) } : {}), ...(picture ? { draw: async () => picture } : {}),
        }, path.join(needs.staging, 'making'), dir, into);
        return {
          file: item.file, gamePath: item.asset.main,
          ...(picture ? { sheet: { ...picture, order: ORDER, lasts: lasts(start.id, seconds) } } : {}),
          ...(note ? { note } : {}),
        };
      } catch (e) { throw inWords(e); }
    },

    async change(file, changes, into) {
      if (!changes?.length) throw new Error('Name at least one change.');
      const wanted: Change[] = changes.map((c) => {
        if (c.what === 'colour') { if (!c.colour) throw new Error('A colour change needs colour, such as blue or #3080ff.'); return { what: 'colour', rgb: colour(c.colour) }; }
        if (c.what === 'hue') { if (typeof c.shift !== 'number') throw new Error('A hue change needs shift, from 0 to 1.'); return { what: 'hue', shift: c.shift }; }
        if (!(typeof c.times === 'number' && c.times > 0)) throw new Error(`A ${c.what} change needs times, a number above 0, such as 2 or 0.5.`);
        return { what: c.what, times: c.times };
      });
      const from = gamePathOf(file);
      if (!fs.existsSync(file) || !from) throw new Error(`${file} is not an effect EDGEfx made: give the file create or change answered.`);
      const dest = folderOf(into);
      const { bridge, dir } = await reach();
      const name = freeName(`${path.parse(file).name} changed`, dest);
      try {
        const item = await newOnDesk(name, from, (target) => copyEffect(bridge, { path: from, file }, deskPath(name), target), dest);
        const r = await applyChanges(bridge, item.file, wanted, undefined, dir);
        const words = said(r.changed as Changed[]);
        return { file: item.file, gamePath: item.asset.main, said: words, ...(r.saved ? {} : { note: `Nothing could be changed: ${words}` }) };
      } catch (e) { throw inWords(e); }
    },

    async play(file, where = {}) {
      const at = gamePathOf(file);
      if (!fs.existsSync(file) || !at) throw new Error(`${file} is not an effect EDGEfx made: give the file create or change answered.`);
      const { bridge } = await reach();
      if (!bridge.pack) throw new Error('Playing it needs a REDcode that can pack. Update REDcode in the Extensions view.');
      try {
        const json = JSON.parse((await bridge.fileToJson(file)).json ?? 'null');
        if (json?.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${file} could not be read as an effect.`);
        const request = { ...requestFor(entryOf(at, json), where.ahead), where: where.where ?? 'ahead' };
        const tried = await prepare(bridge as unknown as Parameters<typeof prepare>[0], { path: at, file }, needs.staging);
        await needs.swap(tried.archive);
        request.path = tried.path;
        const played = await needs.play(request);
        return `It plays ${whereWords(request, played)}${request.again ? ', again and again' : ''}, until stop.`;
      } catch (e) { throw inWords(e); }
    },

    async stop() {
      try { return await needs.stop(); } catch (e) { throw inWords(e); }
    },
  };
}
