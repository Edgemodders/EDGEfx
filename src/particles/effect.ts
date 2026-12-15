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

/**
 * A copy of an effect to save at `path`. The particle systems it carries get names beside it, so the
 * game does not take its own loaded one for ours; what else it carries keeps its name.
 */
export function cloneEffect(file: Json, path: string): Json {
  if (!/^[a-z0-9_\-\\.]+\.effect$/.test(path)) throw new Error(`An effect's path needs small letters, digits, _ and -, and ends in .effect: ${path}`);
  const copy = JSON.parse(JSON.stringify(file, (_, v) => (Object.is(v, -0) ? '-0' : v)), (_, v) => (v === '-0' ? -0 : v));
  const systems = particleSystems(copy);
  const names = new Map(systems.map(({ name }, i) => [name, path.replace(/\.effect$/, `${systems.length > 1 ? `_${i + 1}` : ''}.particle`)]));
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
