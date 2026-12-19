// An effect file (.effect) as WolvenKit's JSON gives it: its particle systems, and a copy under a new name.
// No VS Code imports.
import { type Resolve, handles } from './renderData.ts';

type Json = Record<string, any>;

const text = (name: any): string => String(name && typeof name === 'object' ? name.$value : name);

/** The particle systems an effect carries inside, each with its name in the file. */
export function particleSystems(file: Json, resolve: Resolve = handles(file)): { name: string; system: Json }[] {
  return (file.Data.EmbeddedFiles ?? [])
    .map((f: Json) => ({ name: text(f.FileName), system: resolve(f.Content) }))
    .filter((x: { system: Json | null }) => x.system?.$type === 'CParticleSystem');
}

/** The JSON to write a file from. JSON.stringify alone drops the sign of -0, which the game's files have. */
export const print = (file: Json): string => JSON.stringify(file, (_, v) => (Object.is(v, -0) ? '\u0000-0' : v)).replaceAll('"\\u0000-0"', '-0');

/** Whether a game path is one of the game's own, which a mod's file takes the place of. */
export const isGames = (path: string): boolean => /^(base|ep1)\\/i.test(path);

/** What the files a copy carries are named from: its own path, or a place of EDGEfx's for one at the game's own path. */
export const cloneStem = (path: string): string => {
  const stem = path.replace(/\.effect$/i, '');
  return isGames(path) ? `edgefx\\own\\${stem.toLowerCase().replace(/[^a-z0-9]+/g, '_')}` : stem;
};

/**
 * A copy of an effect to save at `path`. The particle systems it carries get names beside it, so the
 * game does not take its own loaded one for ours; what else it carries keeps its name. At one of the game's own
 * paths they go under edgefx\own\, since other effects of the game may carry the same ones under the old names.
 */
export function cloneEffect(file: Json, path: string): Json {
  if (!isGames(path) && !/^[a-z0-9_\-\\.]+\.effect$/.test(path)) throw new Error(`An effect's path needs small letters, digits, _ and -, and ends in .effect: ${path}`);
  const copy = JSON.parse(print(file));
  const systems = particleSystems(copy);
  const at = cloneStem(path);
  const names = new Map(systems.map(({ name }, i) => [name, `${at}${systems.length > 1 ? `_${i + 1}` : ''}.particle`]));
  const rename = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries<any>(v)) {
      const to = (k === 'FileName' || k === 'DepotPath') && x !== null ? names.get(text(x)) : undefined;
      if (to === undefined) rename(x);
      else if (typeof x === 'object') v[k] = { ...x, $storage: 'string', $value: to };
      else v[k] = to;
    }
  };
  rename(copy.Data);
  return copy;
}
