// The list of the game's effects: what kind each is, where it belongs, and the words it is found by.
// Built once by reading every effect, then kept until the game's files change. No VS Code imports.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { particleSystems } from '../particles/effect.ts';
import { handles } from '../particles/renderData.ts';
import { type Sheet, sheetOf } from '../particles/sheet.ts';

type Json = Record<string, any>;

export interface Entry {
  path: string;
  name: string;
  kind: string;
  place: string;
  loops: boolean;
  length: number;
  emitters: number;
  /** Besides particles: light, sound, decal, screen. */
  also: string[];
  beams: boolean;
  /** Lower-case words to search in, besides the path's own. */
  words: string;
}

/** A picture sheet the game's effects use, with the grid and the switches most of them give it. */
export interface SheetUse extends Sheet {
  /** How many emitters draw from it. */
  uses: number;
  /** The kind of effect it is in most. */
  kind: string;
}

export interface Catalog {
  /** Every sheet, the most used first. */
  sheets: SheetUse[];
  /** Raised when an entry changes shape, so an old list is read anew. */
  format: number;
  /** The game's files this list was read from. */
  game: string;
  entries: Entry[];
}

export const FORMAT = 2;

// ---- Kinds -----------------------------------------------------------------------------------

/** Kinds in the order the view shows them, each with the beginnings of words that mean it and what a modder may type. */
const KINDS: { kind: string; means: RegExp; also?: string }[] = [
  { kind: 'Explosions', means: /^(explo|grenade|detonat|blast)/, also: 'explosion boom blast' },
  { kind: 'Muzzle flashes', means: /^(muzzle)/, also: 'gun shot weapon flash' },
  { kind: 'Bullet trails', means: /^(tracer|ricochet)/, also: 'trail tracer bullet' },
  { kind: 'Blood', means: /^(blood|gore|flesh|cyberflesh|bleed)/, also: 'blood gore' },
  { kind: 'Breaking things', means: /^(dest|destr\w*|debris|shatter|crumple)$/, also: 'break destruction destroyed debris' },
  { kind: 'Impacts', means: /^(imp|impact|hit)/, also: 'impact hit bullet' },
  { kind: 'Electricity', means: /^(electr|electic|lightning|zap|emp$|arc$|shock|tesla)/, also: 'electricity electric lightning arc' },
  { kind: 'Sparks', means: /^(spark|weld)/, also: 'sparks welding' },
  { kind: 'Fire', means: /^(fire|flame|burn|torch|incendiary|thermal|lighter|ember|firework)/, also: 'fire flame burning' },
  { kind: 'Smoke and steam', means: /^(smoke|steam|fog|mist|vapou?r|exhaust|dust|gas|nitrogen|cigar|cigarette|incense|breath|kickup|thruster)/, also: 'smoke steam fog vapour vapor dust haze' },
  { kind: 'Water and liquids', means: /^(water|liquid|rain|drip|splash|puddle|pour|hydrant|wet|fluid|bubble|leak|waterfall|chemical|bottle)/, also: 'water liquid wet drops' },
  { kind: 'Holograms and glitches', means: /^(holo|glitch|hack|scan|blackwall|braindance|malfunction|hud|ping|connection|hallucination|projection|cyberspace)/, also: 'hologram glitch digital' },
  { kind: 'Lights and lasers', means: /^(light|laser|beam|flare|glow|neon|lamp|led$|lens|headlight)/, also: 'light laser beam glow' },
  { kind: 'Marks and decals', means: /^(decal|mark|skid|stain|scorch|crack)/, also: 'decal mark stain' },
  { kind: 'Nature', means: /^(fl(y|ies)$|insect|leaf|leaves|bird|paper|trash|feather|confetti|wind|snow|pollen|motes)/, also: 'insects leaves wind paper' },
  { kind: 'On the screen', means: /^(onscreen|screen|exposure|fullscreen|vignette)/, also: 'screen overlay' },
];
export const OTHER = 'Other';
export const KIND_ORDER = [...KINDS.map((k) => k.kind), OTHER];
const ALSO = new Map(KINDS.map((k) => [k.kind, k.also ?? '']));

const split = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** An effect's kind, from its own name first, then its folders from the last up, then what its emitters are called, then what it plays. */
export function kindOf(file: string, also: string[] = [], emitters: string[] | null = null): string {
  const folders = file.toLowerCase().split('\\');
  const name = folders.pop()!.replace(/\.effect$/, '');
  for (const words of [split(name), ...folders.slice(2).reverse().map(split)]) {
    const hit = KINDS.find((k) => words.some((w) => k.means.test(w)));
    if (hit) return hit.kind;
  }
  const votes = new Map<string, number>();
  for (const e of emitters ?? []) { const hit = KINDS.find((k) => split(e).some((w) => k.means.test(w))); if (hit) votes.set(hit.kind, (votes.get(hit.kind) ?? 0) + 1); }
  const most = [...votes].sort((a, b) => b[1] - a[1])[0];
  if (most && most[1] * 2 >= emitters!.length) return most[0];
  if (emitters?.length === 0) for (const [what, kind] of [['screen', 'On the screen'], ['decal', 'Marks and decals'], ['light', 'Lights and lasers']]) if (also.includes(what)) return kind;
  return OTHER;
}

const PLACES: [RegExp, string][] = [
  [/\\_library\\/, "The game's effect library"], [/\\weapons\\/, 'Weapons'], [/\\(quest|street_stories|mini_world_\w+|openworld|open_world)\\/, 'Quests'], [/\\enviro\w+\\/, 'Environment'],
  [/\\(characters|animals)\\/, 'Characters'], [/\\vehicles\\/, 'Vehicles'], [/\\devices\\/, 'Devices'], [/\\(player|camera)\\/, 'V and the camera'], [/\\gameplay\\/, 'Gameplay'], [/\\blackwall\\/, 'Blackwall'],
];
/** Where an effect belongs, from its folder. */
export function placeOf(file: string): string {
  const f = file.toLowerCase();
  const place = PLACES.find(([re]) => re.test(f))?.[1] ?? 'Elsewhere';
  return f.startsWith('ep1\\') ? `${place} (Phantom Liberty)` : place;
}

// ---- Search ----------------------------------------------------------------------------------

const SMALL = new Set(['a', 'an', 'the', 'of', 'from', 'in', 'on', 'at', 'to', 'with', 'and', 'some', 'like', 'effect', 'effects']);

/** The words a search asks for, without the small ones. */
export const wanted = (text: string): string[] => split(text).filter((w) => !SMALL.has(w));

/**
 * Whether an effect has every word asked for: each has to begin one of its words, a plural also its singular.
 * Up to three letters have to be a whole word: "lib" is not Phantom Liberty, nor the Liberty pistol.
 */
export function matches(entry: Entry, words: string[]): boolean {
  if (!words.length) return true;
  const has = ` ${split(entry.path).join(' ')} ${entry.words} `;
  return words.every((w) => (w.length <= 3 ? has.includes(` ${w} `) : has.includes(` ${w}`) || (w.endsWith('s') && has.includes(` ${w.slice(0, -1)}`))));
}

// ---- Reading ---------------------------------------------------------------------------------

/** An effect's line in the list, from its file. */
export function entryOf(file: string, json: Json): Entry {
  const resolve = handles(json);
  const root = json.Data.RootChunk;
  const types = (root.events ?? []).map((e: any) => String(resolve(e)?.$type ?? '').replace('effectTrackItem', ''));
  const emitters = particleSystems(json, resolve).flatMap(({ system }) => (system.emitters ?? []).map(resolve).filter(Boolean)) as Json[];
  const also = [
    types.some((t: string) => /Light/.test(t)) && 'light', types.includes('Sound') && 'sound', types.some((t: string) => /Decal$/.test(t)) && 'decal',
    types.some((t: string) => /^(ChromaticAberration|ExposureScale|MotionBlurScale|ColorGrade|ColorGradeV2|Bloom|Vignette|FilmGrain|DataMosh|FOV|HudParameter)$/.test(t)) && 'screen',
  ].filter((x): x is string => !!x);
  const loops = types.includes('LoopMarker') || (root.effectLoops ?? []).length > 0;
  const kind = kindOf(file, also, emitters.map((e) => e.editorName ?? ''));
  const own = new Set([...split(kind), ...split(ALSO.get(kind) ?? ''), ...split(placeOf(file)), ...also, loops ? 'loops looping' : 'once', ...emitters.flatMap((e) => split(e.editorName ?? '')).filter((w) => w.length > 2 && !/\d/.test(w))]);
  return {
    path: file, name: file.split('\\').pop()!.replace(/\.effect$/, ''), kind, place: placeOf(file), loops, length: root.length, emitters: emitters.length, also,
    beams: emitters.some((e) => /Beam$/.test(resolve(e.particleDrawer)?.$type ?? '')), words: [...own].join(' '),
  };
}

/** The sheets an effect's emitters draw from. */
export function sheetsOf(json: Json): Sheet[] {
  const resolve = handles(json);
  return particleSystems(json, resolve).flatMap(({ system }) => (system.emitters ?? []).map(resolve).filter(Boolean)).map((e: Json) => sheetOf(resolve(e.localMaterialInstance), resolve)).filter((s): s is Sheet => !!s);
}

/** One line for each sheet, as most of its emitters have it. */
export function gatherSheets(all: { sheet: Sheet; kind: string }[]): SheetUse[] {
  const by = new Map<string, { sheet: Sheet; kind: string }[]>();
  for (const x of all) { const k = `${x.sheet.role}|${x.sheet.path.toLowerCase()}`; const l = by.get(k); if (l) l.push(x); else by.set(k, [x]); }
  const most = <T>(list: T[], key: (x: T) => string): T => { const n = new Map<string, number>(); for (const x of list) n.set(key(x), (n.get(key(x)) ?? 0) + 1); return list.reduce((a, b) => (n.get(key(b))! > n.get(key(a))! ? b : a)); };
  return [...by.values()].map((l): SheetUse => ({ ...most(l, (x) => JSON.stringify([x.sheet.columns, x.sheet.rows, x.sheet.noAlpha, x.sheet.byRow])).sheet, uses: l.length, kind: most(l, (x) => x.kind).kind })).sort((a, b) => b.uses - a.uses || a.path.localeCompare(b.path));
}

export interface Reader {
  /** `total` says how many there are: REDbridge gives 5,000 at most, however many are asked for. */
  search(query: string, limit: number): Promise<{ total?: number; items: { name?: string | null }[] }>;
  toJson(path: string): Promise<{ json: string | null }>;
}

/**
 * Every game file whose name ends in `ending`, in small letters, such as ".effect". An answer that is cut short is
 * asked for again in parts, by the letter before the ending, and the letter before that where it has to.
 */
export async function filesEnding(reader: Pick<Reader, 'search'>, ending: string): Promise<string[]> {
  const found = new Set<string>();
  const ask = async (query: string): Promise<void> => {
    const { items, total } = await reader.search(query, 5000);
    for (const { name } of items) if (name?.toLowerCase().endsWith(query)) found.add(name);
    if ((total ?? 0) > items.length && query.length < ending.length + 4) for (const c of 'abcdefghijklmnopqrstuvwxyz0123456789_-.() \\') await ask(c + query);
  };
  await ask(ending);
  return [...found].sort();
}

/** Reads every effect of the game. An effect that cannot be read stays in the list by its name alone. */
export async function readCatalog(game: string, reader: Reader, progress: (done: number, of: number) => void = () => {}, stopped: () => boolean = () => false): Promise<Catalog> {
  const files = await filesEnding(reader, '.effect');
  const entries: Entry[] = new Array(files.length);
  const sheets: { sheet: Sheet; kind: string }[] = [];
  let next = 0;
  let done = 0;
  await Promise.all([1, 2, 3, 4].map(async () => {
    while (next < files.length && !stopped()) {
      const i = next++;
      try {
        const json = JSON.parse((await reader.toJson(files[i])).json ?? 'null');
        entries[i] = entryOf(files[i], json);
        for (const sheet of sheetsOf(json)) sheets.push({ sheet, kind: entries[i].kind });
      } catch {
        entries[i] = { path: files[i], name: files[i].split('\\').pop()!.replace(/\.effect$/, ''), kind: kindOf(files[i]), place: placeOf(files[i]), loops: false, length: 0, emitters: 0, also: [], beams: false, words: 'unread' };
      }
      if (++done % 50 === 0 || done === files.length) progress(done, files.length);
    }
  }));
  if (stopped()) throw new Error('Reading the effects was stopped.');
  return { format: FORMAT, game, entries, sheets: gatherSheets(sheets) };
}

/** What tells one state of the game's files from another: the archives' names, sizes and times. */
export function gameStamp(gameDir: string): string {
  const parts: string[] = [];
  for (const dir of ['content', 'ep1']) {
    const at = path.join(gameDir, 'archive', 'pc', dir);
    let names: string[] = [];
    try { names = fs.readdirSync(at); } catch { /* a game without Phantom Liberty */ }
    for (const n of names.filter((x) => x.endsWith('.archive')).sort()) { const s = fs.statSync(path.join(at, n)); parts.push(`${n}:${s.size}:${Math.round(s.mtimeMs)}`); }
  }
  return `${gameDir}|${parts.join('|')}`;
}

/** The kept list, or undefined when there is none for this game's files. */
export function loadCatalog(file: string, game: string): Catalog | undefined {
  try {
    const c = JSON.parse(fs.readFileSync(file, 'utf8')) as Catalog;
    return c.format === FORMAT && c.game === game && Array.isArray(c.entries) ? c : undefined;
  } catch {
    return undefined;
  }
}

export function saveCatalog(file: string, catalog: Catalog): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(catalog));
  fs.renameSync(`${file}.tmp`, file);
}
