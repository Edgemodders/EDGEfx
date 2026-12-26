// An effect kept outside a project: on EDGEfx's Desk (%LOCALAPPDATA%\EDGEfx\desk), where work in hand
// waits, or in the EDGE Library, one folder of the modder's that every EDGE tool shares. Both hold the
// same shape, so Add to Library is a copy: a folder <name>.effect.asset\ with asset.json and the effect at
// its game path under source\archive. The Library's rules are EDGEbuilder's (docs/library.md, "Shared
// rules", the kind effect), and the root and the folders are handled as EDGEhack's library.ts does (MIT).
// No VS Code imports.
import { execFileSync } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { isGames } from '../particles/effect.ts';

const SUFFIX = '.effect.asset';
const ANY_ITEM = /\.(asset|bake)$/i;

export interface Asset {
  format: 1;
  /** Made once, kept through a rename or a move. */
  id: string;
  name: string;
  kind: 'effect';
  /** The effect's game path. */
  main: string;
  /** Raised when the item is replaced by a newer one. */
  version: number;
  /** The game path of the effect it was copied from. */
  from?: string;
  [more: string]: unknown;
}

export interface Item {
  folder: string;
  /** The folder it sits in under the root, with `/`; '' for the root itself. */
  place: string;
  /** The .effect on disk. */
  file: string;
  asset: Asset;
  /** When the effect was last written. */
  modified: number;
}

/** Writes an effect's file at the place given. */
export type Write = (file: string) => Promise<void>;

export const newId = () => crypto.randomBytes(8).toString('hex');

/** A name as the game's paths allow: small letters, digits and `_`. */
export const safeId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

const byName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });

export function isInside(child: string, parent: string): boolean {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/** A game path under a folder on disk. */
export const onDisk = (folder: string, gamePath: string) => path.join(folder, ...gamePath.split('\\'));

const effectIn = (folder: string, main: string) => onDisk(path.join(folder, 'source', 'archive'), main);

function readItem(root: string, folder: string): Item | undefined {
  try {
    const asset = JSON.parse(fs.readFileSync(path.join(folder, 'asset.json'), 'utf8')) as Asset;
    if (asset.kind !== 'effect' || typeof asset.id !== 'string' || typeof asset.main !== 'string') return undefined;
    const file = effectIn(folder, asset.main);
    if (!isInside(file, folder)) return undefined;
    const name = typeof asset.name === 'string' && asset.name ? asset.name : path.basename(folder).slice(0, -SUFFIX.length);
    return { folder, place: path.relative(root, path.dirname(folder)).split(path.sep).join('/'), file, asset: { ...asset, name, version: Number(asset.version) || 1 }, modified: fs.statSync(file).mtimeMs };
  } catch {
    return undefined; // half written, or not an effect's
  }
}

/** Puts an item in a folder that is its own: the effect first, then what says it is one, so a half-written item is never listed. */
async function writeItem(root: string, folder: string, asset: Asset, write: Write): Promise<Item> {
  const fresh = path.join(folder, 'source.new');
  try {
    const file = onDisk(path.join(fresh, 'archive'), asset.main);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await write(file);
    if (!fs.existsSync(file)) throw new Error(`${asset.name} could not be written.`);
    fs.rmSync(path.join(folder, 'source'), { recursive: true, force: true });
    fs.renameSync(fresh, path.join(folder, 'source'));
    fs.writeFileSync(path.join(folder, 'asset.json'), `${JSON.stringify(asset, null, 2)}\n`);
  } catch (e) {
    fs.rmSync(fresh, { recursive: true, force: true });
    if (!fs.existsSync(path.join(folder, 'asset.json'))) fs.rmSync(folder, { recursive: true, force: true });
    throw e;
  }
  return readItem(root, folder)!;
}

// ---- The Desk --------------------------------------------------------------------------------

/** The Desk's folder. EDGEFX_DESK for tests. */
export const deskRoot = () => process.env.EDGEFX_DESK ?? path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'EDGEfx', 'desk');

/** The folder of the game's paths an effect has on the Desk. A project's own name takes its place there. */
export const DESK_FOLDER = 'edgefx\\';

/** The folders the modder made on the Desk, one deep, by name. Only a way to keep things together: a Desk needs none. */
export function deskFolders(root = deskRoot()): string[] {
  let all: fs.Dirent[] = [];
  try { all = fs.readdirSync(root, { withFileTypes: true }); } catch { /* nothing was on it yet */ }
  return all.filter((e) => e.isDirectory() && !e.name.endsWith('.asset')).map((e) => e.name).sort(byName);
}

/** What is wrong with a name for a Desk folder, in words. */
export function folderProblem(name: string): string | undefined {
  if (!safeId(name)) return 'The folder needs a name with at least one letter from A to Z or a digit.';
  if (/[<>:"/\\|?*]|[. ]$|\.asset$/i.test(name.trim())) return 'A folder name cannot have < > : " / \\ | ? *, or end in a dot.';
  return undefined;
}

/** What is on the Desk, its folders' effects too, newest first. An item's `place` is its folder, '' for none. */
export function deskItems(root = deskRoot()): Item[] {
  const inside = (dir: string): string[] => { try { return fs.readdirSync(dir).filter((n) => n.endsWith(SUFFIX)).map((n) => path.join(dir, n)); } catch { return []; } };
  return ['', ...deskFolders(root)].flatMap((f) => inside(path.join(root, f))).map((f) => readItem(root, f)).filter((x): x is Item => !!x)
    .sort((a, b) => b.modified - a.modified || byName(a.asset.name, b.asset.name));
}

/** Takes a Desk folder away once nothing is in it. */
export function tidyFolder(folder: string, root = deskRoot()): void {
  if (folder) try { fs.rmdirSync(path.join(root, folder)); } catch { /* it still has something, or is gone */ }
}

/** What is wrong with a name for something new on the Desk, in words, or undefined when it can be used. */
export function nameProblem(name: string, root = deskRoot(), folder = ''): string | undefined {
  if (!name.trim()) return 'It needs a name.';
  if (!safeId(name)) return "The name needs at least one letter from A to Z or a digit: the file's name comes from them.";
  if (fs.existsSync(path.join(root, folder, `${safeId(name)}${SUFFIX}`))) return `${folder ? `${folder} on the Desk` : 'The Desk'} already has ${safeId(name)}. Choose another name.`;
  return undefined;
}

/**
 * The name, or the first free one after it: "<name> 2", then 3 and so on. A name with no letter from A to Z or digit
 * comes back as it is, for nameProblem to refuse in words: its number alone would become the file's name ("名前 2" is
 * 2.effect.asset), which EDGEfactory found by reading.
 */
export function freeName(name: string, root = deskRoot(), folder = ''): string {
  if (!safeId(name)) return name;
  for (let n = 1; ; n++) { const to = n === 1 ? name : `${name} ${n}`; if (!nameProblem(to, root, folder)) return to; }
}

/** A free name for a copy: "<name> copy", then "copy 2" and so on. A name with nothing usable in it: as freeName. */
export function copyName(name: string, root = deskRoot(), folder = ''): string {
  if (!safeId(name)) return name;
  for (let n = 1; ; n++) { const to = `${name} copy${n === 1 ? '' : ` ${n}`}`; if (!nameProblem(to, root, folder)) return to; }
}

/** The game path something has on the Desk. */
export const deskPath = (name: string, folder = '') => `${DESK_FOLDER}${folder ? `${safeId(folder)}\\` : ''}${safeId(name)}.effect`;

/** Puts a new effect on the Desk. `write` is given the file to write, whose game path is deskPath(name, folder). */
export async function newOnDesk(name: string, from: string | undefined, write: Write, root = deskRoot(), folder = ''): Promise<Item> {
  const problem = nameProblem(name, root, folder);
  if (problem) throw new Error(problem);
  return writeItem(root, path.join(root, folder, `${safeId(name)}${SUFFIX}`), { format: 1, id: newId(), name: name.trim(), kind: 'effect', main: deskPath(name, folder), version: 1, ...(from ? { from } : {}) }, write);
}

/** What is wrong with a new name for something on the Desk: its own file name is free to it. */
export const renameProblem = (item: Item, name: string, root = deskRoot(), folder = item.place): string | undefined => (safeId(name) && path.join(root, folder, `${safeId(name)}${SUFFIX}`) === item.folder ? undefined : nameProblem(name, root, folder));

/** Gives something on the Desk another name, or another folder: its file and its game path follow. `write` is given the file to write, whose game path is deskPath(name, folder). */
export async function renameOnDesk(item: Item, name: string, write: Write, root = deskRoot(), place = item.place): Promise<Item> {
  const problem = renameProblem(item, name, root, place);
  if (problem) throw new Error(problem);
  const asset = { ...item.asset, name: name.trim(), main: deskPath(name, place) };
  const folder = path.join(root, place, `${safeId(name)}${SUFFIX}`);
  if (folder === item.folder && asset.main === item.asset.main) { // only how it is written changes, such as its capitals
    fs.writeFileSync(path.join(folder, 'asset.json'), `${JSON.stringify(asset, null, 2)}\n`);
    return readItem(root, folder)!;
  }
  const renamed = await writeItem(root, folder, asset, write);
  if (folder !== item.folder) fs.rmSync(item.folder, { recursive: true, force: true }); // only once the new one is whole
  if (place !== item.place) tidyFolder(item.place, root);
  return renamed;
}

/**
 * Puts a game effect's copy in a Desk folder, under the effect's own name. One already there from the same effect is
 * written over, its version raised, so a group made again does not pile up. `write` is also given the game path.
 */
export async function intoDeskFolder(folder: string, name: string, from: string, write: (file: string, gamePath: string) => Promise<void>, root = deskRoot()): Promise<Item> {
  const there = deskItems(root).find((i) => i.place === folder && i.asset.from === from);
  if (there) return writeItem(root, there.folder, { ...there.asset, version: there.asset.version + 1 }, (file) => write(file, there.asset.main));
  const free = nameProblem(name, root, folder) ? copyName(name, root, folder) : name;
  return newOnDesk(free, from, (file) => write(file, deskPath(free, folder)), root, folder);
}

/** The Desk's copy of a Library item, when it has one. */
export const onDesk = (id: string, root = deskRoot()) => deskItems(root).find((i) => i.asset.id === id);

/** Copies a Library item to the Desk, in place of the Desk's copy of it when there is one. */
export async function libraryToDesk(item: Item, root = deskRoot()): Promise<Item> {
  const there = onDesk(item.asset.id, root);
  const id = path.basename(item.folder).slice(0, -SUFFIX.length);
  let folder = there?.folder ?? path.join(root, `${id}${SUFFIX}`);
  for (let n = 2; !there && fs.existsSync(folder); n++) folder = path.join(root, `${id}_${n}${SUFFIX}`);
  // Its whole archive side: the effect, and the pictures of its own beside it.
  return writeItem(root, folder, item.asset, async (file) => {
    const depth = item.asset.main.split('\\').length;
    const up = (f: string) => Array.from({ length: depth }).reduce<string>((d) => path.dirname(d), f);
    fs.cpSync(up(item.file), up(file), { recursive: true });
  });
}

/** After a change to an item's effect: its version is raised, as the Library's rules ask for each change. Quiet for a file that is no item's. */
export function changedItem(file: string): void {
  for (let dir = path.dirname(path.resolve(file)); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    if (!dir.toLowerCase().endsWith(SUFFIX)) continue;
    const at = path.join(dir, 'asset.json');
    try { const asset = JSON.parse(fs.readFileSync(at, 'utf8')) as Asset; asset.version = (Number(asset.version) || 0) + 1; fs.writeFileSync(at, `${JSON.stringify(asset, null, 2)}\n`); } catch { /* not readable: the effect itself was saved */ }
    return;
  }
}

// ---- The Library -----------------------------------------------------------------------------

/**
 * The game path whose folders "Use the game path" makes. A copy's own path (edgefx\\...) says nothing of where it
 * belongs, so a copy of one of the game's effects goes by the one it came from (the owner, 2026-12-19).
 */
export const homePath = (asset: Pick<Asset, 'main'> & { from?: string }): string => (asset.main.startsWith(DESK_FOLDER) && asset.from && isGames(asset.from) ? asset.from : asset.main);

/** Where every EDGE tool finds the Library's root: %APPDATA%\EDGE\library.json. EDGE_LIBRARY_CONFIG for tests. */
export const libraryConfig = () => process.env.EDGE_LIBRARY_CONFIG ?? path.join(process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'), 'EDGE', 'library.json');

export function libraryRoot(file = libraryConfig()): string | undefined {
  try {
    const { root } = JSON.parse(fs.readFileSync(file, 'utf8')) as { root?: unknown };
    return typeof root === 'string' && root.trim() ? root.trim() : undefined;
  } catch {
    return undefined;
  }
}

/** Makes the root and records it for every EDGE tool. What else the file holds stays. */
export function setLibraryRoot(root: string, file = libraryConfig()): string {
  const at = path.resolve(root);
  fs.mkdirSync(at, { recursive: true });
  let data: Record<string, unknown> = {};
  if (fs.existsSync(file)) data = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>; // a file that cannot be read is not written over
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ ...data, root: at }, null, 2));
  return at;
}

/** The folder offered the first time: `Documents\EDGE Library`, wherever Windows keeps Documents. */
export function suggestedRoot(): string {
  let documents = path.join(os.homedir(), 'Documents');
  try {
    const out = execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'Personal'], { encoding: 'utf8', windowsHide: true, timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] });
    const said = /Personal\s+REG_(?:EXPAND_)?SZ\s+(.+)/.exec(out)?.[1].trim();
    if (said) documents = said.replace(/%([^%]+)%/g, (all, name: string) => process.env[name] ?? all);
  } catch { /* the usual place */ }
  return path.join(documents, 'EDGE Library');
}

/** Goes through the modder's folders under the root. Items of any kind are not folders. */
function walk(root: string, folder: (rel: string) => void, item: (dir: string) => void): void {
  const into = (dir: string, rel: string, depth: number): void => {
    let entries: fs.Dirent[] = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith('.')) continue;
      const at = path.join(dir, e.name);
      if (ANY_ITEM.test(e.name)) { item(at); continue; }
      const child = rel ? `${rel}/${e.name}` : e.name;
      folder(child);
      if (depth < 16) into(at, child, depth + 1);
    }
  };
  into(root, '', 0);
}

/** The modder's folders in the Library, with `/`. */
export function libraryFolders(root: string): string[] {
  const out: string[] = [];
  walk(root, (rel) => out.push(rel), () => {});
  return out.sort(byName);
}

/** The Library's effects, by folder, then by name. What other tools keep there is passed over. */
export function libraryItems(root: string): Item[] {
  const out: Item[] = [];
  walk(root, () => {}, (dir) => { const i = dir.toLowerCase().endsWith(SUFFIX) ? readItem(root, dir) : undefined; if (i) out.push(i); });
  return out.sort((a, b) => byName(a.place, b.place) || byName(a.asset.name, b.asset.name));
}

/** A folder as the modder typed it, with `/`. Throws on one that could leave the root or that Windows does not allow. */
export function safeFolder(typed: string): string {
  const parts = typed.split(/[\\/]+/).filter(Boolean);
  for (const p of parts) {
    if (/^\.+$/.test(p) || /[<>:"|?*\u0000-\u001f]/.test(p) || /[. ]$/.test(p)) throw new Error(`Not a folder's name: "${p}"`);
    if (ANY_ITEM.test(p)) throw new Error(`"${p}" would be a Library item, not a folder.`);
  }
  return parts.join('/');
}

/**
 * Puts an effect into the Library. One whose id is there already takes that item's place, where it is, with
 * its version raised; else it goes into `place`, under a free name.
 */
export async function addToLibrary(root: string, place: string, effect: { id?: string; name: string; main: string; from?: string }, write: Write): Promise<Item> {
  const there = effect.id ? libraryItems(root).find((i) => i.asset.id === effect.id) : undefined;
  if (there) return writeItem(root, there.folder, { ...there.asset, name: effect.name, main: effect.main, version: there.asset.version + 1, ...(effect.from ? { from: effect.from } : {}) }, write);
  const parent = path.join(root, ...safeFolder(place).split('/').filter(Boolean));
  const id = effect.main.split('\\').pop()!.replace(/\.effect$/, '');
  let folder = path.join(parent, `${id}${SUFFIX}`);
  for (let n = 2; fs.existsSync(folder); n++) folder = path.join(parent, `${id}_${n}${SUFFIX}`);
  return writeItem(root, folder, { format: 1, id: effect.id ?? newId(), name: effect.name, kind: 'effect', main: effect.main, version: 1, ...(effect.from ? { from: effect.from } : {}) }, write);
}
