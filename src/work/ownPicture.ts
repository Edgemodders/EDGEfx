// Pictures of the modder's own that an effect carries: its sheet made from an image, and the textures that go along
// when the effect is copied, tried, or taken into a project or the Library. They are beside the effect, at game paths
// made from its own (<effect>_picture.xbm). No VS Code imports.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { cloneStem, print } from '../particles/effect.ts';
import { FIRE } from '../particles/sheet.ts';
import { onDisk } from './items.ts';
import { type Picture, readPng, resize, textureSide, writePng } from './png.ts';

type Json = Record<string, any>;

/** The folder a file's game path starts from, or nothing when the file is not at that path. */
export function rootOf(file: string, gamePath: string): string | undefined {
  const tail = path.sep + gamePath.split('\\').join(path.sep);
  return file.toLowerCase().endsWith(tail.toLowerCase()) ? file.slice(0, -tail.length) : undefined;
}

const PICTURE = /_picture\d*\.xbm$/i;
/** A shattered shape's piece meshes (src/work/shatterIt.ts), beside it as its pictures are. */
const PIECE = /_piece\d+\.mesh$/i;

/** The textures and meshes an effect names that are beside it on disk, and so are the modder's own, in the order it names them. */
export function ownTextures(json: Json, root: string | undefined): string[] {
  if (!root) return [];
  const found = new Set<string>();
  const walk = (x: any): void => {
    if (!x || typeof x !== 'object') return;
    const p = x.DepotPath?.$value;
    if (typeof p === 'string' && /\.(xbm|mesh)$/i.test(p) && !found.has(p) && fs.existsSync(onDisk(root, p))) found.add(p);
    for (const v of Object.values(x)) walk(v);
  };
  walk(json.Data);
  return [...found];
}

/**
 * Takes an effect's own textures and meshes along: copies each from `from` to `to`, under a name made from the effect's
 * new game path, and names it so in the effect (`json` is changed). Does nothing for an effect with none.
 */
export function carryTextures(json: Json, from: string | undefined, gamePath: string, to: string | undefined): void {
  const own = ownTextures(json, from);
  if (!own.length || !from || !to) return;
  const stem = cloneStem(gamePath);
  const textures = own.filter((p) => /\.xbm$/i.test(p));
  const meshes = own.filter((p) => /\.mesh$/i.test(p));
  const names = new Map([
    ...textures.map((p, i) => [p, `${stem}_picture${i ? i + 1 : ''}.xbm`] as const),
    ...meshes.map((p, i) => [p, `${stem}_piece${String(i + 1).padStart(2, '0')}.mesh`] as const),
  ]);
  for (const [was, now] of names) {
    const [source, target] = [onDisk(from, was), onDisk(to, now)];
    if (path.resolve(source) === path.resolve(target)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
  }
  const walk = (x: any): void => {
    if (!x || typeof x !== 'object') return;
    const now = names.get(x.DepotPath?.$value);
    if (now) x.DepotPath = { $type: 'ResourcePath', $storage: 'string', $value: now };
    for (const v of Object.values(x)) walk(v);
  };
  walk(json.Data);
}

/** An effect's own pictures and piece meshes beside a file of it, by their names: what goes when the effect is removed from a project. */
export function picturesBeside(file: string): string[] {
  const stem = path.basename(file).replace(/\.effect$/i, '').toLowerCase();
  let names: string[] = [];
  try { names = fs.readdirSync(path.dirname(file)); } catch { /* it is gone already */ }
  return names.filter((n) => [PICTURE, PIECE].some((x) => x.test(n) && n.toLowerCase().replace(x, '') === stem)).map((n) => path.join(path.dirname(file), n));
}

/** A picture as a material of this role reads it. Fire, smoke and sparks read brightness, for the fire and for what light catches, and alpha, for the shape. */
export function forRole(p: Picture, role: string): Picture {
  if (role !== FIRE) return p;
  const data = new Uint8Array(p.data);
  let clear = false;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) { clear = true; break; }
  for (let i = 0; i < data.length; i += 4) {
    const light = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
    data[i] = data[i + 1] = data[i + 2] = light;
    if (!clear) data[i + 3] = light; // a picture on black, with nothing clear in it: the dark is what is clear
  }
  return { ...p, data };
}

export interface Importer {
  imageToPng?(file: string, outFile: string): Promise<unknown>;
  importFile?(file: string, rawDir: string, archiveDir: string, keep?: boolean, template?: string, texture?: string): Promise<{ ok?: boolean }>;
}

/** Any picture REDbridge reads, as a PNG EDGEfx can work on. */
export async function readPicture(bridge: Importer, file: string, staging: string): Promise<Picture> {
  if (/\.png$/i.test(file)) try { return readPng(fs.readFileSync(file)); } catch (e) { if (!bridge.imageToPng) throw e; }
  if (!bridge.imageToPng) throw new Error('This REDcode cannot read that picture. Save it as a PNG.');
  fs.mkdirSync(staging, { recursive: true });
  const png = path.join(staging, 'picture.png');
  fs.rmSync(png, { force: true });
  await bridge.imageToPng(file, png);
  if (!fs.existsSync(png)) throw new Error(`${path.basename(file)} could not be read as a picture.`);
  return readPng(fs.readFileSync(png));
}

/** Makes a texture (.xbm) of a picture at a game path under `root`. `staging` is a folder of EDGEfx's own, emptied. */
export async function writeTexture(bridge: Importer, picture: Picture, role: string, root: string, gamePath: string, staging: string): Promise<void> {
  if (!bridge.importFile) throw new Error('An image of your own needs a newer REDcode. Update it in the Extensions view.');
  fs.rmSync(staging, { recursive: true, force: true });
  const [raw, archive] = [path.join(staging, 'raw'), path.join(staging, 'archive')];
  const png = onDisk(raw, gamePath.replace(/\.xbm$/i, '.png'));
  fs.mkdirSync(path.dirname(png), { recursive: true });
  fs.mkdirSync(archive, { recursive: true });
  fs.writeFileSync(png, writePng(resize(forRole(picture, role), textureSide(picture.width), textureSide(picture.height))));
  await bridge.importFile(png, raw, archive, true, undefined, 'color');
  const made = onDisk(archive, gamePath);
  if (!fs.existsSync(made)) throw new Error('REDbridge did not make a texture of the picture.');
  const to = onDisk(root, gamePath);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(made, to);
}

/** A name for a new picture of an effect: one the effect does not use, so another emitter keeps its own. */
export function newPicturePath(json: Json, gamePath: string, root: string, over?: string): string {
  const stem = cloneStem(gamePath);
  if (over && PICTURE.test(over) && fs.existsSync(onDisk(root, over)) && print(json).split(JSON.stringify(over)).length === 2) return over; // this emitter's own one, and only its
  for (let n = 1; ; n++) { const p = `${stem}_picture${n > 1 ? n : ''}.xbm`; if (!fs.existsSync(onDisk(root, p))) return p; }
}
