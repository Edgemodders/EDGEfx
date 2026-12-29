// Changes in plain terms, the core of X2: bigger, more, longer, faster, colour and hue, on a copy of the
// modder's own. A change is made on an emitter's readable side; sync() then writes it into the packed
// copy, which the game plays (docs/packed-format.md). An emitter whose packed copy EDGEfx cannot first
// reproduce is left as it is, and the answer says why. No VS Code imports.
import { particleSystems, print } from './effect.ts';
import { heatHue, hueOf, turnFor } from './heat.ts';
import { type Materials, paints, relight, repaint } from './paint.ts';
import { type Play, type Sheet, setSheet } from './sheet.ts';
import { type Resolve, handles, howMany, repack, sync } from './renderData.ts';
import { checkEmitter } from './check.ts';

type Json = Record<string, any>;

export type Change =
  | { what: 'size' | 'count' | 'life' | 'speed'; times: number }
  | { what: 'colour'; rgb: [number, number, number] }
  | { what: 'hue'; shift: number }
  | { what: 'fix' }
  | { what: 'picture'; sheet: Omit<Sheet, 'role'>; play?: Play };

export interface Changed {
  emitter: string;
  /** It is the effect's light, not an emitter. */
  light?: boolean;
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
function changeEmitter(e: Json, resolve: Resolve, c: Change, materials: Materials | undefined, asked: boolean): string[] {
  const did: string[] = [];
  const times = 'times' in c ? c.times : 1;
  if ('times' in c && !(c.times > 0)) throw new Error('A change by so many times needs a number above 0.');
  if (c.what === 'fix') {
    // Its packed copy made anew from its readable side, where the two disagree (Check the Packed Copy).
    const { verdict } = checkEmitter(e, resolve);
    if (verdict === 'unsure' || verdict === 'cannot') throw new Error('it is in a format EDGEfx cannot write exactly, or has a module it cannot pack yet.');
    if (verdict !== 'differs') return did;
    repack(e, resolve);
    if (!['same', 'rounding'].includes(checkEmitter(e, resolve).verdict)) throw new Error('EDGEfx could not make the two agree.');
    did.push('the game now plays what the editor shows');
  } else if (c.what === 'picture') {
    if (!asked) throw new Error('A picture is for one emitter: each material reads its own way.');
    did.push(...setSheet(e, resolve, c.sheet, c.play));
  } else if (c.what === 'size') {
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
      const from = heatHue(base);
      if (from !== undefined) { // its colour comes from heat: turned as near to the one picked as it goes
        if (hueOf(c.rgb).strength < 0.15) throw new Error('its colour comes from heat, so it can be turned to another colour but not to white or grey.');
        turn(turnFor(base, c.rgb));
        did.push(`turned to about ${hex(c.rgb)}`);
        return did;
      }
      const to = repaint(paints(resolve(e.localMaterialInstance), materials), c.rgb, asked);
      for (const { name, colour } of to) {
        const at = values.find((v) => name in v);
        if (at) at[name] = colour;
        else values.push({ $type: 'Color', [name]: colour });
      }
      if (to.length) did.push(`colour ${hex(c.rgb)}`);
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
 * (`only`: its place among all the file's emitters, from 0), or on its light alone. A colour for the whole
 * effect is its light's too. `materials`: the colours of the base materials (readMaterials), for those the
 * emitters do not name. Answers, per emitter and for the light, what was done.
 */
export function changeFile(file: Json, changes: Change[], only?: number | 'light', materials?: Materials): Changed[] {
  for (const c of changes) if ('times' in c && !(c.times > 0)) throw new Error('A change by so many times needs a number above 0.');
  const resolve = handles(file);
  const before = JSON.parse(print(file));
  const resolveBefore = handles(before);
  const root = file?.Data?.RootChunk;
  const list = (j: Json, r: Resolve) => (j.Data.RootChunk.$type === 'CParticleSystem' ? [j.Data.RootChunk] : particleSystems(j, r).map((s) => s.system)).flatMap((s: Json) => (s.emitters ?? []).map(r));
  if (root?.$type !== 'worldEffect' && root?.$type !== 'CParticleSystem') throw new Error('Only an effect or a particle system can be changed.');
  const now = list(file, resolve);
  const was = list(before, resolveBefore);
  if (typeof only === 'number' && !now[only]) throw new Error(`It has no emitter ${only + 1}: it has ${now.length}.`);
  const done = now.map((e: Json, i: number): Changed => {
    const name = e.editorName || `emitter ${i + 1}`;
    if (only !== undefined && i !== only) return { emitter: name, did: [] };
    let did: string[];
    try {
      did = changes.flatMap((c) => changeEmitter(e, resolve, c, materials, only === i));
      sync(was[i], e, resolve, resolveBefore);
    } catch (err) {
      // Put it back as it was: half a change would leave its two sides disagreeing.
      Object.assign(e, JSON.parse(JSON.stringify(was[i])));
      return { emitter: name, did: [], skipped: (err as Error).message };
    }
    return { emitter: name, did };
  });
  if (typeof only === 'number') return done;
  for (const light of (root.events ?? []).map(resolve).filter((x: Json | null) => x && /Light$/.test(x.$type) && x.color?.Red !== undefined)) {
    const did: string[] = [];
    for (const c of changes) if (c.what === 'colour') { light.color = relight(light.color, c.rgb); did.push(`colour ${hex([light.color.Red, light.color.Green, light.color.Blue])}`); }
    if (did.length) done.push({ emitter: 'its light', light: true, did });
  }
  return done;
}
