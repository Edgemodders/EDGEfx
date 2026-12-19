// Changes in plain terms, the core of X2: bigger, more, longer, faster, colour and hue, on a copy of the
// modder's own. A change is made on an emitter's readable side; sync() then writes it into the packed
// copy, which the game plays (docs/packed-format.md). An emitter whose packed copy EDGEfx cannot first
// reproduce is left as it is, and the answer says why. No VS Code imports.
import { particleSystems, print } from './effect.ts';
import { heatHue, hueOf, turnTo } from './heat.ts';
import { type Resolve, handles, howMany, sync } from './renderData.ts';

type Json = Record<string, any>;

export type Change =
  | { what: 'size' | 'count' | 'life' | 'speed'; times: number }
  | { what: 'colour'; rgb: [number, number, number] }
  | { what: 'hue'; shift: number };

export interface Changed {
  emitter: string;
  /** What was changed, in words. Empty when nothing it has fits the change. */
  did: string[];
  /** Why it was left as it is, when it was. */
  skipped?: string;
}

const scaleValue = (v: Json | null, times: number, key: string) => {
  if (!v) return false;
  let done = false;
  for (const k of ['value', 'min', 'max', 'start', 'end']) {
    if (typeof v[k] === 'number') { v[k] *= times; done = true; }
    else if (v[k] && typeof v[k] === 'object' && 'X' in v[k]) { for (const a of ['X', 'Y', 'Z']) v[k][a] *= times; done = true; }
  }
  if (v.curves?.Elements) { for (const e of v.curves.Elements) { if (typeof e.Value === 'number') e.Value *= times; else for (const a of ['X', 'Y', 'Z']) e.Value[a] *= times; } done = true; }
  if (!done) throw new Error(`EDGEfx cannot change ${key} of the kind ${v.$type} yet.`);
  return true;
};

const enabled = (e: Json, resolve: Resolve, type: string): Json[] => (e.modules ?? []).map(resolve).filter((m: Json | null) => m?.isEnabled && m.$type === `CParticle${type}`);
const hex = ([r, g, b]: number[]) => `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;

/** Makes one change to one emitter's readable side, and says what it did. */
function changeEmitter(e: Json, resolve: Resolve, c: Change): string[] {
  const did: string[] = [];
  const times = 'times' in c ? c.times : 1;
  if ('times' in c && !(c.times > 0)) throw new Error('A change by so many times needs a number above 0.');
  if (c.what === 'size') {
    for (const m of enabled(e, resolve, 'InitializerSize')) { m.scale = (m.scale ?? 1) * times; did.push(`size times ${times}`); }
  } else if (c.what === 'count') {
    howMany(e, times, resolve);
    did.push(`${times} times as many`);
  } else if (c.what === 'life') {
    for (const m of enabled(e, resolve, 'InitializerLifeTime')) if (scaleValue(resolve(m.lifeTime), times, 'its life')) did.push(`lives ${times} times as long`);
  } else if (c.what === 'speed') {
    for (const m of enabled(e, resolve, 'InitializerVelocity')) { m.scale = (m.scale ?? 1) * times; did.push(`speed times ${times}`); }
  } else {
    // Colour is in the material: its own instance, embedded in the emitter, which is not in the packed copy.
    const values: Json[] | undefined = resolve(e.localMaterialInstance)?.values;
    if (!values) return did;
    const base = String(resolve(e.localMaterialInstance)?.baseMaterial?.DepotPath?.$value ?? '');
    const turn = (shift: number) => {
      const at = values.find((v) => 'HueShift' in v);
      if (at) at.HueShift = shift;
      else values.push({ $type: 'Float', HueShift: shift });
    };
    if (c.what === 'colour') {
      for (const key of ['Color', 'Tint', 'EmissiveColor']) {
        const at = values.find((v) => key in v && v[key]?.Red !== undefined);
        if (!at) continue;
        at[key] = { ...at[key], Red: c.rgb[0], Green: c.rgb[1], Blue: c.rgb[2] };
        did.push(`${key === 'Color' ? 'colour' : key === 'Tint' ? 'tint' : 'glow colour'} ${hex(c.rgb)}`);
      }
      // No colour of its own, but one that comes from heat: turned as near to the one picked as it goes.
      const from = heatHue(base);
      if (!did.length && from !== undefined) {
        if (hueOf(c.rgb).strength < 0.15) throw new Error('its colour comes from heat, so it can be turned to another colour but not to white or grey.');
        turn(turnTo(from, c.rgb));
        did.push(`turned to about ${hex(c.rgb)}`);
      }
    } else if (c.what === 'hue' && heatHue(base) !== undefined) {
      const shift = ((c.shift % 1) + 1) % 1;
      turn(shift);
      did.push(`hue shifted by ${Number(shift.toFixed(3))}`);
    }
  }
  return did;
}

/**
 * Makes changes to an effect or particle system file (WolvenKit's JSON), on every emitter or on one
 * (`only`: its place among all the file's emitters, from 0). Answers, per emitter, what was done.
 */
export function changeFile(file: Json, changes: Change[], only?: number): Changed[] {
  for (const c of changes) if ('times' in c && !(c.times > 0)) throw new Error('A change by so many times needs a number above 0.');
  const resolve = handles(file);
  const before = JSON.parse(print(file));
  const resolveBefore = handles(before);
  const root = file?.Data?.RootChunk;
  const list = (j: Json, r: Resolve) => (j.Data.RootChunk.$type === 'CParticleSystem' ? [j.Data.RootChunk] : particleSystems(j, r).map((s) => s.system)).flatMap((s: Json) => (s.emitters ?? []).map(r));
  if (root?.$type !== 'worldEffect' && root?.$type !== 'CParticleSystem') throw new Error('Only an effect or a particle system can be changed.');
  const now = list(file, resolve);
  const was = list(before, resolveBefore);
  if (only !== undefined && !now[only]) throw new Error(`It has no emitter ${only + 1}: it has ${now.length}.`);
  return now.map((e: Json, i: number): Changed => {
    const name = e.editorName || `emitter ${i + 1}`;
    if (only !== undefined && i !== only) return { emitter: name, did: [] };
    let did: string[];
    try {
      did = changes.flatMap((c) => changeEmitter(e, resolve, c));
      sync(was[i], e, resolve, resolveBefore);
    } catch (err) {
      // Put it back as it was: half a change would leave its two sides disagreeing.
      Object.assign(e, JSON.parse(JSON.stringify(was[i])));
      return { emitter: name, did: [], skipped: (err as Error).message };
    }
    return { emitter: name, did };
  });
}
