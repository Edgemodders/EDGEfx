// The colours an emitter's material has, and what a picked colour does to them. An emitter carries a material
// instance of its own, which names only what differs from its base material: the red of the Blackwall is in the
// material (Color 255, 88, 128) and in few of the effects that show it. So a colour the emitter does not name is
// looked for in the base, down to the material template (.mt), and added to the emitter when it is changed. The
// game takes an added one: fires with no HueShift of their own turned green with one (2026-12-19). No VS Code imports.
import { type Rgb, hueOf, ofHue } from './heat.ts';

type Json = Record<string, any>;

/** The colours of each base material by its path in small letters, each by its name, in the material's order. */
export type Materials = Map<string, Record<string, Json>>;

const pathOf = (v: any): string => String(v?.DepotPath?.$value ?? '').toLowerCase();

/** The one a material shows most, when it has several. */
const FIRST = ['Color', 'MainColor', 'Red', 'ColorParam', 'LaserColor', 'Tint', 'EmissiveColor'];

/** Colours a material template gives its settings. */
function ofTemplate(x: any, out: Record<string, Json> = {}): Record<string, Json> {
  if (!x || typeof x !== 'object') return out;
  if (x.$type === 'CMaterialParameterColor' && x.parameterName) { out[String(x.parameterName.$value ?? x.parameterName)] ??= x.color; return out; }
  for (const v of Object.values(x)) ofTemplate(v, out);
  return out;
}

const ofValues = (values: Json[]): Record<string, Json> => Object.fromEntries(values.flatMap((v) => Object.entries<any>(v).filter(([, c]) => c?.Red !== undefined)));

/** Every base material named in an effect or particle file, by its path. */
export function basesIn(x: any, out = new Set<string>()): Set<string> {
  if (!x || typeof x !== 'object') return out;
  const base = x.$type === 'CMaterialInstance' && pathOf(x.baseMaterial);
  if (base) out.add(base);
  for (const v of Object.values(x)) basesIn(v, out);
  return out;
}

const read = new Map<string, Promise<Record<string, Json>>>(); // the game's materials do not change while EDGEfx runs

async function coloursOf(toJson: (path: string) => Promise<{ json: string | null }>, path: string, deep = 0): Promise<Record<string, Json>> {
  const root = JSON.parse((await toJson(path)).json ?? 'null')?.Data?.RootChunk;
  if (!root) return {};
  if (root.$type !== 'CMaterialInstance') return ofTemplate(root);
  const base = pathOf(root.baseMaterial);
  return { ...(base && deep < 5 ? await coloursOf(toJson, base, deep + 1) : {}), ...ofValues(root.values ?? []) };
}

/** Reads the colours of the base materials a file names. One that cannot be read has none. */
export async function readMaterials(bridge: { toJson?(path: string): Promise<{ json: string | null }> }, file: Json): Promise<Materials> {
  const out: Materials = new Map();
  if (!bridge.toJson) return out;
  await Promise.all([...basesIn(file.Data)].map(async (path) => {
    let colours = read.get(path);
    if (!colours) { colours = coloursOf((p) => bridge.toJson!(p), path); read.set(path, colours); }
    try { out.set(path, await colours); } catch { read.delete(path); }
  }));
  return out;
}

export interface Paint { name: string; colour: Json; /** Named by the emitter itself, not only by its base. */ own: boolean }

const rgbOf = (c: Json): Rgb => [c.Red, c.Green, c.Blue];
const dark = (c: Json) => Math.max(c.Red, c.Green, c.Blue) < 8; // black is how a colour is switched off
const plain = (c: Json) => hueOf(rgbOf(c)).strength < 0.1; // white or grey: a brightness, more than a colour

/** The colours an emitter's material shows, the main one first. Those switched off are left out. */
export function paints(instance: Json | null | undefined, materials?: Materials): Paint[] {
  if (!instance) return [];
  const own = ofValues(instance.values ?? []);
  const all = { ...materials?.get(pathOf(instance.baseMaterial)), ...own };
  const rank = (p: Paint) => (FIRST.includes(p.name) ? FIRST.indexOf(p.name) : FIRST.length) + (plain(p.colour) ? 100 : 0);
  return Object.entries(all).map(([name, colour]) => ({ name, colour, own: name in own })).filter((p) => p.colour && !dark(p.colour)).sort((a, b) => rank(a) - rank(b));
}

/**
 * What a picked colour makes of them: the main one becomes it, and each other turns as far round the wheel, so two
 * colours stay as far apart as they were. White and grey stay. A main one that is white and only in the base is
 * left too, since the picture gives that emitter its colour, unless this emitter alone was asked for (`asked`).
 */
export function repaint(all: Paint[], rgb: Rgb, asked: boolean): { name: string; colour: Json }[] {
  const main = all[0];
  if (!main || (!main.own && plain(main.colour) && !asked)) return [];
  const turn = hueOf(rgb).hue - hueOf(rgbOf(main.colour)).hue;
  const grey = hueOf(rgb).strength < 0.1;
  return all.filter((p) => p === main || !plain(p.colour)).map((p) => {
    const { hue, strength } = hueOf(rgbOf(p.colour));
    const high = Math.max(...rgbOf(p.colour)) / 255;
    const to = p === main ? rgb : ofHue((((hue + turn) % 1) + 1) % 1, grey ? 0 : strength).map((x) => Math.round(x * high));
    return { name: p.name, colour: { ...p.colour, Red: to[0], Green: to[1], Blue: to[2] } };
  });
}

/** A light's colour for a picked one: as bright as it was. */
export function relight(c: Json, rgb: Rgb): Json {
  const by = Math.max(...rgbOf(c)) / Math.max(1, ...rgb);
  const [Red, Green, Blue] = rgb.map((x) => Math.round(x * by));
  return { ...c, Red, Green, Blue };
}
