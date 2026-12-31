// What the Create view's Shatter and the MCP server's fx_shatter do alike: a shape broken into pieces that each carry a
// picture, as a new effect on the Desk. Each piece's mesh is made by REDbridge's import from a GLB written here, and
// kept beside the effect (<effect>_piece01.mesh and on), as its own pictures are. No VS Code imports.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { cloneStem, print } from '../particles/effect.ts';
import { FIRE } from '../particles/sheet.ts';
import { FIRE_EFFECT, FIRE_SHEET, PIECE_TEMPLATE, SCRAPS, buildShatter } from '../shatter/build.ts';
import { type Motion, startsOf } from '../shatter/motion.ts';
import { pieceGlb, piecesOf } from '../shatter/pieces.ts';
import { type ShapeId, SHAPES, type Tri, fit, plainShape, readGlb } from '../shatter/shape.ts';
import { applyChanges, said } from './changeIt.ts';
import { type Item, deskPath, freeName, nameProblem, newOnDesk, onDisk } from './items.ts';
import { type Bridge, type Image } from './makeIt.ts';
import { readPicture, rootOf, writeTexture } from './ownPicture.ts';

export interface NewShatter {
  /** A plain shape, or a GLB file of the modder's. */
  shape: ShapeId | { glb: string };
  motion: Motion;
  /** How fast a burst pushes, metres a second. */
  strength: number;
  /** How wide the shape is, metres, and how long its pieces live, seconds. */
  metres: number;
  seconds: number;
  name?: string;
  rgb?: [number, number, number];
  /** Its picture, drawn or an image of the modder's; the game's fire when none. */
  draw?: () => Promise<Image>;
}

/** The game path of piece n (from 1) of an effect: beside it, as its pictures are. */
export const piecePath = (gamePath: string, n: number) => `${cloneStem(gamePath)}_piece${String(n).padStart(2, '0')}.mesh`;

/** The shape's triangles, fitted to its size. */
export function shapeOf(w: Pick<NewShatter, 'shape' | 'metres'>): Tri[] {
  if (!(w.metres >= 0.05 && w.metres <= 20)) throw new Error('The shape can be from 0.05 to 20 metres across.');
  if (typeof w.shape === 'string') {
    if (!SHAPES.some((s) => s.id === w.shape)) throw new Error(`There is no shape ${w.shape}. It can be: ${SHAPES.map((s) => s.id).join(', ')}, or a GLB file.`);
    return fit(plainShape(w.shape), w.metres);
  }
  if (!fs.existsSync(w.shape.glb)) throw new Error(`${w.shape.glb} is not there.`);
  return fit(readGlb(fs.readFileSync(w.shape.glb)), w.metres);
}

/** Makes each piece's mesh at its game path under `root`, through REDbridge's import over the game's own particle mesh. */
async function writeMeshes(bridge: Bridge, glbs: Uint8Array[], gamePath: string, root: string, staging: string, progress?: (done: number, of: number) => void): Promise<string[]> {
  if (!bridge.importFile) throw new Error('Shatter needs a newer REDcode, which makes meshes. Update it in the Extensions view.');
  fs.rmSync(staging, { recursive: true, force: true });
  const [raw, archive] = [path.join(staging, 'raw'), path.join(staging, 'archive')];
  fs.mkdirSync(archive, { recursive: true });
  const paths: string[] = [];
  for (let i = 0; i < glbs.length; i++) {
    const at = piecePath(gamePath, i + 1);
    const glb = onDisk(raw, at.replace(/\.mesh$/i, '.glb'));
    fs.mkdirSync(path.dirname(glb), { recursive: true });
    fs.writeFileSync(glb, glbs[i]);
    await bridge.importFile(glb, raw, archive, true, PIECE_TEMPLATE);
    const made = onDisk(archive, at);
    if (!fs.existsSync(made)) throw new Error(`REDbridge did not make piece ${i + 1}'s mesh.`);
    const to = onDisk(root, at);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(made, to);
    paths.push(at);
    progress?.(i + 1, glbs.length);
  }
  return paths;
}

/**
 * Makes a shattered shape on the Desk, or in another folder laid out as the Desk is (`root`). `note`: something the
 * modder should know, such as a colour that could not be taken.
 */
export async function shatterOnDesk(bridge: Bridge, w: NewShatter, staging: string, gameDir?: string, root?: string, progress?: (done: number, of: number) => void): Promise<{ item: Item; pieces: number; image?: Image; note?: string }> {
  const pieces = piecesOf(shapeOf(w));
  if (!(w.seconds >= 0.5 && w.seconds <= 30)) throw new Error('The pieces can live from 0.5 to 30 seconds.');
  const { starts, physics } = startsOf(pieces, w.motion, w.strength);
  const label = typeof w.shape === 'string' ? SHAPES.find((s) => s.id === w.shape)!.label.split(',')[0] : path.basename(w.shape.glb).replace(/\.glb$/i, '');
  const name = w.name?.trim() || freeName(`${label} ${w.motion}`, root);
  const wrong = nameProblem(name, root);
  if (wrong) throw new Error(wrong);
  const gamePath = deskPath(name);
  const [scraps, fire] = await Promise.all([SCRAPS, FIRE_EFFECT].map(async (g) => {
    const json = JSON.parse((await bridge.toJson(g)).json ?? 'null');
    if (json?.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${g} could not be read from the game.`);
    return json;
  }));
  // It can be made: known before anything is paid for.
  buildShatter(scraps, fire, gamePath, starts, physics, { meshes: starts.map((_, i) => piecePath(gamePath, i + 1)), sheet: FIRE_SHEET, life: w.seconds });
  const image = await w.draw?.();
  const item = await newOnDesk(name, SCRAPS, async (file) => {
    const at = rootOf(file, gamePath);
    if (!at) throw new Error('The Desk has no place for the pieces.');
    const meshes = await writeMeshes(bridge, pieces.map(pieceGlb), gamePath, at, path.join(staging, 'pieces'), progress);
    let sheet = FIRE_SHEET;
    if (image) {
      sheet = { path: `${cloneStem(gamePath)}_picture.xbm`, columns: image.columns, rows: image.rows, noAlpha: 0 };
      await writeTexture(bridge, await readPicture(bridge, image.file, staging), FIRE, at, sheet.path, path.join(staging, 'picture'));
    }
    await bridge.fromJson(file, { json: print(buildShatter(scraps, fire, gamePath, starts, physics, { meshes, sheet, life: w.seconds })) });
  }, root).catch((e) => { throw image ? new Error(`${e instanceof Error ? e.message : String(e)} The picture is kept, at ${image.file}`) : e; });
  if (!w.rgb) return { item, pieces: pieces.length, image };
  const r = await applyChanges(bridge, item.file, [{ what: 'colour', rgb: w.rgb }], undefined, gameDir);
  return { item, pieces: pieces.length, image, ...(r.saved ? {} : { note: `${name} keeps the fire's colour: ${said(r.changed)}` }) };
}
