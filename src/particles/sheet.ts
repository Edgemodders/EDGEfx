// The picture sheet an emitter draws its particles from: which of its material's textures it is, its grid, the switches
// that belong with it, and how its pictures are played. The sheet is in the emitter's own material instance, which is
// not in the packed copy; how it plays is a module, which is. Sheets are shared by role: a fire, smoke or spark
// material reads FireScatterAlpha (red the fire, green what light catches, alpha the shape), others a plain picture,
// so a sheet fits where another of its role was. No VS Code imports.
import type { Resolve } from './renderData.ts';

type Json = Record<string, any>;

/** A sheet with what a material has to be told about it. */
export interface Sheet {
  /** The material's setting that names it, such as FireScatterAlpha or Diffuse. */
  role: string;
  path: string;
  columns: number;
  rows: number;
  /** The texture has no alpha, so the shape comes from the fire (NoAlphaOnTexture). Only where the role has it. */
  noAlpha?: number;
  /** Each particle keeps to one row of it (EnableRowAnimation). */
  byRow?: number;
}

/** How its pictures play, as seen in the game (docs/testing.md, "Picture sheets in the game"). */
export type Play =
  | { how: 'life'; pictures: number }
  | { how: 'speed'; aSecond: number }
  | { how: 'one' };

const pathOf = (v: any): string | undefined => { const p = v?.DepotPath?.$value; return typeof p === 'string' && p.toLowerCase().endsWith('.xbm') ? p : undefined; };
/** The ones a particle is drawn with, before the ones that bend or light it. */
const ROLES = /^(FireScatterAlpha|Diffuse|BaseColor|MainTexture|AlphaMask)$/;
export const FIRE = 'FireScatterAlpha';

const named = (values: Json[], key: RegExp): [Json, string] | undefined => {
  for (const v of values) for (const k of Object.keys(v)) if (key.test(k)) return [v, k];
  return undefined;
};
const number = (values: Json[], key: RegExp): number | undefined => { const at = named(values, key); const n = at && Number(at[0][at[1]]); return n === undefined || Number.isNaN(n) ? undefined : n; };

/** The sheet of a material instance, or its one picture as a sheet of 1 by 1. Some materials write SubUVWidth, others subUVWidth. */
export function sheetOf(instance: Json | null | undefined, resolve: Resolve): Sheet | undefined {
  const values: Json[] = instance?.values ?? [];
  const textures = values.flatMap((v) => Object.entries<any>(v).map(([k, x]) => [k, pathOf(resolve(x))] as const)).filter((x): x is readonly [string, string] => !!x[1]);
  const best = textures.find(([k]) => ROLES.test(k)) ?? textures[0];
  if (!best) return undefined;
  const side = (key: RegExp) => Math.max(1, Math.round(Math.abs(number(values, key) ?? 1)) || 1);
  const noAlpha = best[0] === FIRE ? number(values, /^NoAlphaOnTexture$/) : undefined;
  const byRow = number(values, /^EnableRowAnimation$/);
  return { role: best[0], path: best[1], columns: side(/^subuvwidth$/i), rows: side(/^subuvheight$/i), ...(noAlpha !== undefined ? { noAlpha } : {}), ...(byRow ? { byRow } : {}) };
}

const animationOf = (e: Json, resolve: Resolve): Json | undefined => (e.modules ?? []).map(resolve).find((m: Json | null) => m?.isEnabled && m.$type === 'CParticleModificatorTextureAnimation');

/** How an emitter plays its sheet now. Nothing when it plays none: it then shows the first picture. */
export function playOf(e: Json, resolve: Resolve): Play | undefined {
  const m = animationOf(e, resolve);
  if (!m) return undefined;
  const speed = resolve(m.animationSpeed);
  const pace = Number(speed?.value ?? speed?.max ?? NaN);
  if (Number.isNaN(pace)) return undefined;
  if (m.animationMode === 'TAM_LifeTime') return { how: 'life', pictures: Math.round(pace) };
  return pace > 0 ? { how: 'speed', aSecond: pace } : { how: 'one' };
}

/** Gives an evaluator another kind and value in place: other parts of the file may name it. */
function become(at: Json, to: Json): void { for (const k of Object.keys(at)) delete at[k]; Object.assign(at, to); }
const fixed = (value: number): Json => ({ $type: 'CEvaluatorFloatConst', value });

/** Gives an emitter another sheet, and says what it did. `play`: how it plays, left as it is when not given. */
export function setSheet(e: Json, resolve: Resolve, sheet: Omit<Sheet, 'role'>, play?: Play): string[] {
  const instance = resolve(e.localMaterialInstance);
  const now = sheetOf(instance, resolve);
  if (!instance || !now) throw new Error('it draws no picture.');
  const { columns, rows } = sheet;
  for (const n of [columns, rows]) if (!Number.isInteger(n) || n < 1 || n > 64) throw new Error('A sheet has from 1 to 64 columns and rows.');
  const values: Json[] = instance.values;
  const at = values.find((v) => now.role in v)!;
  at[now.role] = { DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: sheet.path }, Flags: 'Default' };
  const set = (key: RegExp, name: string, value: number, add = true): void => {
    const there = named(values, key);
    if (there) there[0][there[1]] = value;
    else if (add) values.push({ $type: 'Float', [name]: value });
  };
  const small = now.role === FIRE ? 's' : 'S';
  set(/^subuvwidth$/i, `${small}ubUVWidth`, columns, columns > 1);
  set(/^subuvheight$/i, `${small}ubUVHeight`, rows, rows > 1);
  if (now.role === FIRE && sheet.noAlpha !== undefined) set(/^NoAlphaOnTexture$/, 'NoAlphaOnTexture', sheet.noAlpha, !!sheet.noAlpha);
  set(/^EnableRowAnimation$/, 'EnableRowAnimation', sheet.byRow ?? 0, !!sheet.byRow);
  const did = [`picture ${sheet.path.split('\\').pop()}${columns * rows > 1 ? `, ${columns} by ${rows}` : ''}`];
  if (!play) return did;
  const m = animationOf(e, resolve);
  if (!m) throw new Error('it plays no pictures one after another, and EDGEfx cannot add that yet. It shows the first one.');
  const [speed, first] = [resolve(m.animationSpeed), resolve(m.initialFrame)];
  if (!speed || !first) throw new Error('EDGEfx cannot read how it plays its pictures.');
  const all = columns * rows;
  if (play.how === 'life') {
    if (!(play.pictures >= 1)) throw new Error('It has to play at least one picture.');
    m.animationMode = 'TAM_LifeTime'; become(speed, fixed(play.pictures)); become(first, fixed(0));
    did.push(play.pictures >= all ? 'all of them over its life' : `${play.pictures} of them over its life`);
  } else if (play.how === 'speed') {
    if (!(play.aSecond > 0)) throw new Error('Pictures a second have to be above 0.');
    m.animationMode = 'TAM_Speed'; become(speed, fixed(play.aSecond)); become(first, fixed(0));
    did.push(`${play.aSecond} a second`);
  } else {
    m.animationMode = 'TAM_Speed'; become(speed, fixed(0)); become(first, all > 1 ? { $type: 'CEvaluatorFloatRandomUniform', min: 0, max: all } : fixed(0));
    did.push('one of them at random');
  }
  return did;
}
