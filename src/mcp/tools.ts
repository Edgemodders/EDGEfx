// What EDGEfx's MCP server offers an assistant, as plain functions: the same work as the extension's
// commands, without VS Code, so the server and the tests run them as they are. Each answers JSON-like
// values; a failure throws, in words for the modder.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { type Catalog, type Entry, entryOf, gameStamp, loadCatalog, matches, readCatalog, saveCatalog, wanted } from '../effects/catalog.ts';
import { describeEffect } from '../effects/describe.ts';
import { checkFile, report } from '../particles/check.ts';
import { play, requestFor, stop, swap, whereWords } from '../play.ts';
import { prepare } from '../work/tryIt.ts';
import { applyChanges, colour, mayChange, said } from '../work/changeIt.ts';
import type { Change } from '../particles/change.ts';
import { copyEffect } from '../work/copy.ts';
import { type Item, addToLibrary, deskItems, deskPath, deskRoot, libraryItems, libraryRoot, nameProblem, newOnDesk, safeFolder } from '../work/items.ts';
import { type Image, createOnDesk, emitterSheet, gamePathOf, givePicture } from '../work/makeIt.ts';
import { type Kind, type Made, SIDE, draw, madeBefore, price } from '../work/words.ts';
import type { Play, Sheet } from '../particles/sheet.ts';
import { addFromGame, addFromStart, addOneLight, moveOne, removeOne } from '../work/partIt.ts';
import { shatterOnDesk } from '../work/shatterIt.ts';
import type { Motion } from '../shatter/motion.ts';
import type { ShapeId } from '../shatter/shape.ts';
import { type Project, fileInProject, noteOf, pathInProject, projectFiles, setNote } from '../work/project.ts';
import type { BridgeClient } from './redbridge.ts';

type Json = Record<string, any>;

export interface Host {
  bridge(): Promise<BridgeClient>;
  /** The Cyberpunk 2077 folder, or undefined when it was not found. */
  game(): string | undefined;
  /** Where the server keeps the list of effects. */
  storage: string;
  /** A WolvenKit project: the one named, else the server's own, else none. */
  project(given?: string): (Project & { file: string }) | undefined;
  /** The modder's key for the image service. Throws in words when there is none. Never answered, logged or kept. */
  key(): Promise<string>;
  /** For tests: plays, stops and swaps in the game. */
  player?: { play: typeof play; stop: typeof stop; swap: typeof swap };
  version: string;
}

let reading: Promise<Catalog> | undefined;

/** The game's effects: the kept list, or read from the game once (about 20 s). */
async function catalog(host: Host): Promise<Catalog> {
  const dir = host.game();
  if (!dir) throw new Error('The Cyberpunk 2077 folder was not found. Pass --game or set EDGEFX_GAME_PATH.');
  const file = path.join(host.storage, 'effects.json');
  const stamp = gameStamp(dir);
  const kept = loadCatalog(file, stamp);
  if (kept) return kept;
  reading ??= (async () => {
    try {
      const list = await readCatalog(stamp, await host.bridge());
      saveCatalog(file, list);
      return list;
    } finally {
      reading = undefined;
    }
  })();
  return reading;
}

const line = (e: Entry) => ({ path: e.path, name: e.name, kind: e.kind, place: e.place, loops: e.loops, seconds: e.length, emitters: e.emitters, also: e.also });

/** An effect named by its game path, or a file on disk. */
async function read(host: Host, where: { path?: string; file?: string }): Promise<{ path: string; file?: string; json: Json }> {
  if (!where.path && !where.file) throw new Error('Name an effect: its game path (path), or a file on disk (file).');
  const bridge = await host.bridge();
  const json = JSON.parse((await (where.file ? bridge.fileToJson(where.file) : bridge.toJson(where.path!))).json ?? 'null');
  if (!json) throw new Error(`${where.file ?? where.path} could not be read.`);
  // A file's whole game path, so that the pictures of its own beside it are found.
  return { path: where.path ?? gamePathOf(where.file!) ?? where.file!.split(/[\\/]/).pop()!, file: where.file, json };
}

export async function find(host: Host, a: { query?: string; limit?: number }) {
  const { entries } = await catalog(host);
  const words = wanted(a.query ?? '');
  const found = entries.filter((e) => matches(e, words));
  const limit = a.limit ?? 50;
  return { found: found.length, of: entries.length, shown: Math.min(limit, found.length), effects: found.slice(0, limit).map(line) };
}

export async function describe(host: Host, a: { path?: string; file?: string }) {
  const { path: at, json } = await read(host, a);
  if (json.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${a.file ?? a.path} is not an effect.`);
  let info = describeEffect(at, json);
  if (info.elsewhere.length) {
    const bridge = await host.bridge();
    const others = new Map<string, Json>();
    for (const p of info.elsewhere) await bridge.toJson(p).then((r) => { const j = JSON.parse(r.json ?? 'null'); if (j?.Data?.RootChunk?.emitters) others.set(p, j); }).catch(() => undefined);
    if (others.size) info = describeEffect(at, json, others);
  }
  const entry = entryOf(at, json);
  return {
    path: at, ...(a.file ? { file: a.file } : {}), kind: entry.kind, place: entry.place, summary: info.summary, loops: info.loops, seconds: info.length,
    timeline: info.timeline.map((t) => ({ item: t.at + 1, what: t.label, detail: t.detail, from: t.from, seconds: t.length })),
    particleSystems: info.systems.map((s) => ({ name: s.name, ...(s.at !== undefined ? { item: s.at + 1, startsAt: s.start } : {}), emitters: s.emitters.map((e) => ({ name: e.name, inWords: e.sentences.join(' '), facts: Object.fromEntries(e.facts.map((f) => [f.label, f.value])), picture: e.picture })) })),
    notRead: info.elsewhere,
  };
}

export async function check(host: Host, a: { path?: string; file?: string }) {
  const { path: at, file, json } = await read(host, a);
  const c = checkFile(at, json);
  const count: Record<string, number> = {};
  for (const e of c.emitters) count[e.verdict] = (count[e.verdict] ?? 0) + 1;
  return { verdicts: count, emitters: c.emitters, notChecked: c.elsewhere, report: report(file ?? at, c, `EDGEfx's MCP server ${host.version}`, !!file) };
}

const shownItem = (i: Item) => ({ name: i.asset.name, id: i.asset.id, gamePath: i.asset.main, from: i.asset.from, version: i.asset.version, folder: i.folder, file: i.file, ...(i.place ? { libraryFolder: i.place } : {}) });

export async function desk(host: Host, a: { project?: string }) {
  const root = libraryRoot();
  const p = host.project(a.project);
  return {
    desk: deskItems().map((i) => ({ ...shownItem(i), ...(i.place ? { deskFolder: i.place } : {}) })),
    library: root ? { root, effects: libraryItems(root).map(shownItem) } : { root: null, note: "No EDGE Library is set up yet. Any EDGE tool's Add to Library sets one up." },
    project: p ? { name: p.name, folder: p.dir, effects: projectFiles(p).map((f) => ({ gamePath: f.path, kind: f.kind, file: f.file })) } : null,
    picturesMadeFromWords: madeBefore().slice(0, 50).map(shownMade),
  };
}

export async function clone(host: Host, a: { path: string; name: string }) {
  const problem = nameProblem(a.name);
  if (problem) throw new Error(problem);
  const bridge = await host.bridge();
  const item = await newOnDesk(a.name, a.path, (file) => copyEffect(bridge, { path: a.path }, deskPath(a.name), file));
  return { onDesk: shownItem(item) };
}

/** A Desk or Library effect, by its name, its id or its folder. */
function itemNamed(which: string): { item: Item; from: 'desk' | 'library' } {
  const root = libraryRoot();
  const all = [...deskItems().map((item) => ({ item, from: 'desk' as const })), ...(root ? libraryItems(root).map((item) => ({ item, from: 'library' as const })) : [])];
  const key = which.trim().toLowerCase();
  const hits = all.filter(({ item }) => [item.asset.name, item.asset.id, item.folder].some((x) => x.toLowerCase() === key || path.resolve(x).toLowerCase() === path.resolve(which).toLowerCase()));
  if (!hits.length) throw new Error(`Nothing on the Desk or in the Library is named ${which}. fx_desk lists them.`);
  if (hits.length > 1) throw new Error(`${which} names ${hits.length} effects: ${hits.map(({ item, from }) => `${item.folder} (${from})`).join(', ')}. Name one by its folder.`);
  return hits[0];
}

export async function add(host: Host, a: { effect: string; to: 'project' | 'library'; project?: string; folder?: string; replace?: boolean }) {
  const { item, from } = itemNamed(a.effect);
  const bridge = await host.bridge();
  if (a.to === 'project') {
    const p = host.project(a.project);
    if (!p) throw new Error('No WolvenKit project: name one (project), or start the server in one.');
    const to = pathInProject(p, item.asset.main);
    const file = fileInProject(p, to);
    if (fs.existsSync(file) && !a.replace) throw new Error(`${p.name} already has ${to}. Call again with replace true to write over it.`);
    if (from === 'library') noteOf(p, file); // a note that cannot be read stops this before anything is written
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await copyEffect(bridge, { path: item.asset.main, file: item.file }, to, file);
    setNote(p, file, from === 'library' ? item : undefined);
    return { inProject: { project: p.name, gamePath: to, file } };
  }
  const root = libraryRoot();
  if (!root) throw new Error("No EDGE Library is set up yet: set one up with Add to Library in any EDGE tool in VS Code, which asks where it goes.");
  const there = libraryItems(root).find((i) => i.asset.id === item.asset.id);
  if (there && !a.replace) throw new Error(`The EDGE Library already has ${there.asset.name}, version ${there.asset.version}. Call again with replace true to put this one in its place, with a higher version.`);
  const added = await addToLibrary(root, safeFolder(a.folder ?? ''), { id: item.asset.id, name: item.asset.name, main: item.asset.main, from: item.asset.from }, (file) => copyEffect(bridge, { path: item.asset.main, file: item.file }, item.asset.main, file));
  return { inLibrary: shownItem(added) };
}

export async function playIt(host: Host, a: { path?: string; file?: string; ahead?: number; where?: 'ahead' | 'look'; solo?: { particleSystem?: number; emitter: number } }) {
  const { path: at, file, json } = await read(host, a);
  if (json.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${file ?? at} is not an effect.`);
  const game = host.player ?? { play, stop, swap };
  const request = { ...requestFor(entryOf(at, json), a.ahead), where: a.where ?? 'ahead' };
  let solo: string | undefined;
  if (file || a.solo) {
    // Try in Game: packed into EDGEfx's own archive, edgefx_try.archive, swapped into the running game.
    const keep = a.solo ? { system: (a.solo.particleSystem ?? 1) - 1, emitter: a.solo.emitter - 1 } : undefined;
    const tried = await prepare(await host.bridge(), { path: at, file }, path.join(host.storage, 'try'), keep);
    await game.swap(tried.archive);
    request.path = tried.path;
    solo = tried.kept;
  }
  const played = await game.play(request);
  return { playing: file ?? at, where: whereWords(request, played), ...(solo ? { onlyEmitter: solo } : {}), againEverySeconds: request.again ?? null, ...(file || a.solo ? { swappedIn: 'edgefx_try.archive, in the game\'s archive/pc/mod' } : {}), note: 'It plays until fx_stop.' };
}

/**
 * fx_play's first half, which touches nothing in the game: packs a file of the modder's own (or one emitter alone) into
 * EDGEfx's own archive in EDGEfx's own folder, and answers it with the request that plays it. The owner's yes of
 * 2026-12-29 (EDGEweb's n1229-q1): playing, stopping and swapping then go through EDGEfx's app in the game, which a
 * test session the owner granted there may call; fx_play itself goes on asking.
 */
export async function pack(host: Host, a: { path?: string; file?: string; ahead?: number; where?: 'ahead' | 'look'; solo?: { particleSystem?: number; emitter: number } }) {
  const { path: at, file, json } = await read(host, a);
  if (json.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${file ?? at} is not an effect.`);
  const request = { ...requestFor(entryOf(at, json), a.ahead), where: a.where ?? 'ahead' };
  if (!file && !a.solo) return { archive: null, request, note: "A game effect plays as it is: nothing to pack. Give the request to EDGEfx's app's play." };
  const keep = a.solo ? { system: (a.solo.particleSystem ?? 1) - 1, emitter: a.solo.emitter - 1 } : undefined;
  const tried = await prepare(await host.bridge(), { path: at, file }, path.join(host.storage, 'try'), keep);
  request.path = tried.path;
  return {
    archive: tried.archive, request, ...(tried.kept ? { onlyEmitter: tried.kept } : {}),
    note: "Packed into EDGEfx's own folder; nothing in the game changed. EDGEfx's app in the game plays it: swap(archive), which puts edgefx_try.archive in the game's archive/pc/mod, then play(request). fx_play does both, after asking.",
  };
}

export async function change(host: Host, a: { file: string; changes: { what: 'size' | 'count' | 'life' | 'speed' | 'colour' | 'hue' | 'fix'; times?: number; colour?: string; shift?: number }[]; emitter?: number }) {
  if (!a.changes?.length) throw new Error('Name at least one change.');
  const changes: Change[] = a.changes.map((c) => {
    if (c.what === 'fix') return { what: 'fix' };
    if (c.what === 'colour') { if (!c.colour) throw new Error('A colour change needs colour, such as blue or #3080ff.'); return { what: 'colour', rgb: colour(c.colour) }; }
    if (c.what === 'hue') { if (typeof c.shift !== 'number') throw new Error('A hue change needs shift, from 0 to 1.'); return { what: 'hue', shift: c.shift }; }
    if (!(typeof c.times === 'number' && c.times > 0)) throw new Error(`A ${c.what} change needs times, a number above 0, such as 2 or 0.5.`);
    return { what: c.what, times: c.times };
  });
  const r = await applyChanges(await host.bridge(), a.file, changes, a.emitter === undefined ? undefined : a.emitter - 1, host.game());
  return { saved: r.saved, inWords: said(r.changed), emitters: r.changed };
}

const shownMade = (m: Made) => ({ file: m.file, words: m.words, columns: SIDE[m.kind], rows: SIDE[m.kind], made: m.date });

export interface Given { file: string; columns?: number; rows?: number }
/** The picture an assistant asked for: drawn from words, which costs the modder money, or an image on disk. */
const picture = (host: Host, kind: Kind, words?: string, image?: Given): (() => Promise<Image>) | undefined => {
  if (words?.trim() && image) throw new Error('Give drawFrom or image, not both.');
  if (words !== undefined && !words.trim()) throw new Error('drawFrom is empty: describe the picture.');
  if (image) {
    if (!fs.existsSync(image.file)) throw new Error(`There is no image at ${image.file}.`);
    return async () => ({ file: image.file, columns: image.columns ?? 1, rows: image.rows ?? 1 });
  }
  return words ? async () => ({ file: (await draw(kind, words, await host.key())).file, columns: SIDE[kind], rows: SIDE[kind] }) : undefined;
};

export async function create(host: Host, a: { start?: string; name?: string; colour?: string; metres?: number; seconds?: number; drawFrom?: string; image?: Given }) {
  const make = picture(host, 'sheet', a.drawFrom, a.image);
  const bridge = await host.bridge();
  const { item, image, note } = await createOnDesk(bridge, {
    start: a.start ?? 'once', name: a.name, words: a.drawFrom, metres: a.metres ?? 1.5, seconds: a.seconds ?? 2,
    ...(a.colour ? { rgb: colour(a.colour) } : {}), ...(make ? { draw: make } : {}),
  }, path.join(host.storage, 'making'), host.game());
  return { onDesk: shownItem(item), ...(image ? { picture: image } : {}), ...(a.drawFrom ? { cost: `${price('sheet')}, on the modder's OpenAI key` } : {}), ...(note ? { note } : {}), next: 'fx_play with its file tries it in the game; fx_change and fx_picture change it.' };
}

/** fx_shatter: a shape broken into burning pieces, as the Create view's Shatter makes it. */
export async function shatter(host: Host, a: { shape?: string; glb?: string; motion?: string; strength?: number; metres?: number; seconds?: number; name?: string; colour?: string; drawFrom?: string; image?: Given }) {
  if (a.shape && a.glb) throw new Error('Give shape or glb, not both.');
  const make = picture(host, 'sheet', a.drawFrom, a.image);
  const bridge = await host.bridge();
  const { item, pieces, image, note } = await shatterOnDesk(bridge, {
    shape: a.glb ? { glb: a.glb } : (a.shape ?? 'sphere20') as ShapeId, motion: (a.motion ?? 'burst') as Motion, strength: a.strength ?? 3, metres: a.metres ?? 1, seconds: a.seconds ?? 4, name: a.name,
    ...(a.colour ? { rgb: colour(a.colour) } : {}), ...(make ? { draw: make } : {}),
  }, path.join(host.storage, 'making'), host.game());
  return { onDesk: shownItem(item), pieces, ...(image ? { picture: image } : {}), ...(a.drawFrom ? { cost: `${price('sheet')}, on the modder's OpenAI key` } : {}), ...(note ? { note } : {}), next: 'fx_play with its file tries it in the game; its piece meshes go along.' };
}

export async function givePictureTo(host: Host, a: { file: string; emitter?: number; gameSheet?: string; image?: Given; drawFrom?: string; onePicture?: boolean; columns?: number; rows?: number; plays?: { how: 'life' | 'speed' | 'one'; number?: number } }) {
  if ([a.gameSheet, a.image, a.drawFrom].filter((x) => x !== undefined).length !== 1) throw new Error('Give one of gameSheet, image and drawFrom.');
  const bridge = await host.bridge();
  const at = (a.emitter ?? 1) - 1;
  const gamePath = gamePathOf(a.file);
  if (!a.gameSheet && !gamePath) throw new Error("An image needs an effect on the Desk, in a project or in the Library, so it has a place beside it. fx_desk lists them.");
  mayChange(a.file, host.game(), 'effect or particle'); // before anything is drawn and paid for
  const { sheet: now } = await emitterSheet(bridge, a.file, at); // it has a picture to change: known before anything is paid for
  let from: Image | Omit<Sheet, 'role'>;
  if (a.gameSheet) {
    const known = (await catalog(host)).sheets.find((s) => s.role === now.role && s.path.toLowerCase() === a.gameSheet!.toLowerCase());
    if (!known && !(a.columns && a.rows)) throw new Error(`No emitter of the game with this kind of material (${now.role}) draws from that sheet, so its grid is not known. Give columns and rows, or a sheet fx_describe names for one that does.`);
    from = { path: known?.path ?? a.gameSheet, columns: a.columns ?? known!.columns, rows: a.rows ?? known!.rows, ...(known ? { noAlpha: known.noAlpha, byRow: known.byRow } : {}) };
  } else from = await picture(host, a.onePicture ? 'one' : 'sheet', a.drawFrom, a.image)!();
  const all = from.columns * from.rows;
  const play: Play | undefined = a.plays && (a.plays.how === 'life' ? { how: 'life', pictures: a.plays.number ?? all } : a.plays.how === 'speed' ? { how: 'speed', aSecond: a.plays.number ?? 12 } : { how: 'one' });
  const r = await givePicture(bridge, { file: a.file, gamePath: gamePath ?? '', at, from, play }, path.join(host.storage, 'making'), host.game());
  return { saved: r.saved, inWords: said(r.changed), was: now, now: r.sheet, ...('file' in from ? { picture: from } : {}), ...(a.drawFrom ? { cost: `${price(a.onePicture ? 'one' : 'sheet')}, on the modder's OpenAI key` } : {}) };
}

export async function parts(host: Host, a: { file: string; do: 'add' | 'light' | 'remove' | 'move'; start?: string; from?: string; fromEmitter?: number; name?: string; colour?: string; metres?: number; seconds?: number; image?: Given; drawFrom?: string; at?: number; emitter?: number; item?: number }) {
  const gamePath = gamePathOf(a.file);
  if (!gamePath) throw new Error('Parts need an effect on the Desk, in a project or in the Library. fx_desk lists them.');
  const to = { file: a.file, gamePath };
  const bridge = await host.bridge();
  const dir = host.game();
  let did: string;
  let picked: Image | undefined;
  if ((a.drawFrom !== undefined || a.image !== undefined) && !(a.do === 'add' && !a.from)) throw new Error('drawFrom and image are only for do: add, with a plain start.');
  if (a.do === 'add') {
    if (a.start && a.from) throw new Error('Give start or from, not both.');
    if (a.from) {
      if (a.drawFrom || a.image) throw new Error("A part of the game's comes with its own picture. Add it first, then fx_picture gives it another.");
      did = `${(await addFromGame(bridge, to, a.from, (a.fromEmitter ?? 1) - 1, a.at ?? 0, dir)).name} of ${a.from} added`;
    } else {
      const draw = picture(host, 'sheet', a.drawFrom, a.image);
      const r = await addFromStart(bridge, to, { start: a.start ?? 'once', name: a.name, metres: a.metres, seconds: a.seconds, ...(a.colour ? { rgb: colour(a.colour) } : {}), ...(draw ? { draw } : {}) }, a.at ?? 0, path.join(host.storage, 'making'), dir);
      did = `${r.name} added`;
      picked = r.image;
    }
  } else if (a.do === 'light') {
    await addOneLight(bridge, to, a.colour ? colour(a.colour) : [255, 255, 255], a.at ?? 0, dir);
    did = 'a light added';
  } else if (a.do === 'remove') {
    if ((a.emitter === undefined) === (a.item === undefined)) throw new Error('Name what to take away: emitter for particles, item for a light or anything else on the timeline.');
    await removeOne(bridge, to, a.emitter !== undefined ? { emitter: a.emitter - 1 } : { item: a.item! - 1 }, dir);
    did = 'taken away';
  } else {
    if (a.item === undefined || a.at === undefined) throw new Error('To move something, give its item, from fx_describe, and at, in seconds.');
    await moveOne(bridge, to, a.item - 1, a.at, dir);
    did = `it starts at ${a.at} s`;
  }
  const now = await describe(host, { file: a.file });
  return { saved: true, did, ...(picked ? { picture: picked } : {}), ...(picked && a.drawFrom ? { cost: `${price('sheet')}, on the modder's OpenAI key` } : {}), now: { summary: now.summary, timeline: now.timeline, emitters: now.particleSystems.flatMap((s) => s.emitters.map((e) => e.name)) } };
}

export async function stopIt(host: Host) {
  return { stopped: await (host.player ?? { stop }).stop() };
}

export { deskRoot };
