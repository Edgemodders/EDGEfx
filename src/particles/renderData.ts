// Keeps an emitter's render data, which the game plays, in step with its readable side
// (docs/packed-format.md). A change is made on the readable side; sync() then writes what it changed,
// and only that. Where the shipped render data did not say what the readable side said before the
// change, the game's own file disagrees with itself, and sync() refuses instead of guessing.
// No VS Code imports.
import { OTHER_INIT_BITS, type Packed, open, packModules, samples } from './packed.ts';

type Json = Record<string, any>;

/** Finds what a WolvenKit handle reference points at: a value used twice in a file is written once. */
export type Resolve = (handle: any) => any;

/** A Resolve for a whole file's JSON. */
export function handles(file: unknown): Resolve {
  const byId = new Map<string, any>();
  const walk = (v: any) => {
    if (!v || typeof v !== 'object') return;
    if ('HandleId' in v && 'Data' in v) byId.set(String(v.HandleId), v.Data);
    for (const x of Object.values(v)) walk(x);
  };
  walk(file);
  return (h) => (h && typeof h === 'object' && 'HandleRefId' in h ? byId.get(String(h.HandleRefId)) ?? null : open(h));
}

/** The same but for what 32-bit floats round away. Types and handle numbers are not compared. */
export function alike(a: any, b: any): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 2e-5 * Math.max(Math.abs(a), Math.abs(b), 1e-2);
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    keys.delete('$type');
    return [...keys].every((k) => alike(a[k], b[k]));
  }
  return a === b;
}

/** The same bytes but for floats that differ in their last bits. */
export function alikeBytes(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length;) {
    if (a[i] === b[i]) { i++; continue; }
    let next = 0;
    for (let o = Math.max(0, i - 3); o <= i && o + 4 <= a.length && !next; o++) if (alike(a.readFloatLE(o), b.readFloatLE(o))) next = o + 4;
    if (!next) return false;
    i = next;
  }
  return true;
}

// Copied as they are, under the same name.
const COPIED = [
  'maxParticles', 'emitterLoops', 'initialParticleCount', 'windInfluence', 'keepSimulationLocal', 'killOnCollision', 'useSubFrameEmission',
  'backLightingFactor', 'diffuseWrapFactor', 'lightingMipBias', 'internalPriority', 'maskAboveWater', 'maskInsideCar', 'maskInsideInterior', 'maskUnderWater',
];
const LOD_COPIED = ['isEnabled', 'lodSwitchDistance', 'sortingMode', 'burstList', 'emitterDelaySettings', 'emitterDurationSettings'];

/** What the render data beside `data` should say, from the readable side. info.* and updater.*, as the file names them. */
export function besideData(emitter: Json, resolve: Resolve = open): Json {
  const out: Json = {};
  for (const k of COPIED) out[`info.${k}`] = emitter[k];
  out['info.lods'] = (emitter.lods ?? []).map((lod: Json) => {
    const rate = resolve(lod.birthRate);
    return { ...Object.fromEntries(LOD_COPIED.map((k) => [k, lod[k]])), birthRate: rate ? samples(rate).map((s) => s[0]) : [] };
  });
  const on = emitter.modules.map(resolve).filter((m: Json | null) => m?.isEnabled);
  const find = (type: string) => on.find((m: Json) => m.$type === `CParticleModificator${type}`);
  const texture = find('TextureAnimation');
  out['updater.animFrameInit'] = texture ? samples(texture.initialFrame).map((s) => s[0]) : [];
  const turbulence = find('VelocityTurbulize');
  out['updater.turbulenceNoiseInterval'] = turbulence?.noiseInterval ?? 0;
  out['updater.turbulenceDuration'] = turbulence?.duration ?? 0;
  return out;
}

export class Disagrees extends Error {}

const shipped = (blob: Json, field: string) => {
  const [side, key] = field.split('.');
  return side === 'info' ? blob.header.emitterInfo[key] : blob.updaterData[key];
};

/** The modules as the game ships them packed, or null where packing them again does not give the same. */
export function reproduces(emitter: Json, resolve: Resolve = open): Packed | null {
  const blob = resolve(emitter.renderResourceBlob);
  const info = blob.header.emitterInfo;
  const p = packModules({ vertexDrawerType: info.vertexDrawerType, modules: emitter.modules });
  const same = p.initializerSetMask === (BigInt(info.initializerSetMask) & ~OTHER_INIT_BITS) && p.modifierSetMask === BigInt(info.modifierSetMask)
    && p.modifOffset === blob.updaterData.modifOffset && alikeBytes(p.data, Buffer.from(blob.updaterData.data?.Bytes ?? '', 'base64'));
  return same ? p : null;
}

/** What writes one setting beside the modules into render data. Throws now when it could not be written. */
function besideWriter(blob: Json, field: string, value: any): () => void {
  if (field !== 'info.lods') {
    const [side, key] = field.split('.');
    return () => { (side === 'info' ? blob.header.emitterInfo : blob.updaterData)[key] = value; };
  }
  const lods = blob.header.emitterInfo.lods as Json[];
  if (lods.length !== value.length) throw new Error('EDGEfx cannot add or remove a level of detail yet.');
  return () => value.forEach((lod: Json, i: number) => {
    for (const [k, v] of Object.entries<any>(lod)) {
      if (k === 'burstList') lods[i][k] = v.map((x: Json) => ({ ...x, $type: 'rendParticleBurst' }));
      else if (v && typeof v === 'object' && !Array.isArray(v)) lods[i][k] = { ...v, $type: lods[i][k].$type };
      else lods[i][k] = v;
    }
  });
}

/**
 * Writes the whole of an emitter's readable side into its packed copy, whatever that said before: for a file whose
 * modules were changed by a tool that does not write it. Nothing is written unless all of it can be.
 */
export function repack(emitter: Json, resolve: Resolve = open): void {
  const blob = resolve(emitter.renderResourceBlob);
  const writes = Object.entries(besideData(emitter, resolve)).filter(([field, v]) => !alike(v, shipped(blob, field))).map(([field, v]) => besideWriter(blob, field, v));
  const packed = packModules({ vertexDrawerType: blob.header.emitterInfo.vertexDrawerType, modules: emitter.modules });
  writePacked(blob, packed); // first: it can still refuse, and has then written nothing
  for (const write of writes) write();
}

/**
 * Writes into `after`'s render data what differs between `before` and `after`, the same emitter before
 * and after a change on its readable side. Each may come from a copy of the file of its own, with its
 * own Resolve. Answers the names of what it wrote.
 */
export function sync(before: Json, after: Json, resolve: Resolve = open, resolveBefore: Resolve = resolve): string[] {
  const blob = resolve(after.renderResourceBlob);
  const name = after.editorName || 'this emitter';
  const written: string[] = [];
  const was = besideData(before, resolveBefore);
  const now = besideData(after, resolve);
  const pending: (() => void)[] = []; // nothing is written unless everything can be
  for (const field of Object.keys(now)) {
    if (alike(was[field], now[field])) continue;
    if (!alike(was[field], shipped(blob, field))) throw new Disagrees(`The game's own file does not agree with itself about ${field.split('.')[1]} in ${name}, so EDGEfx leaves it alone.`);
    pending.push(besideWriter(blob, field, now[field]));
    written.push(field);
  }
  const type = blob.header.emitterInfo.vertexDrawerType;
  const packedBefore = JSON.stringify(before.modules) === JSON.stringify(after.modules) ? null : packModules({ vertexDrawerType: type, modules: before.modules });
  const packedNow = packedBefore && packModules({ vertexDrawerType: type, modules: after.modules });
  if (packedBefore && packedNow && !(packedBefore.data.equals(packedNow.data) && packedBefore.initializerSetMask === packedNow.initializerSetMask && packedBefore.modifierSetMask === packedNow.modifierSetMask)) {
    if (!reproduces(before, resolveBefore)) throw new Disagrees(`EDGEfx cannot write ${name}'s modules the way the game ships them, so it leaves them alone.`);
    pending.push(() => writePacked(blob, packedNow));
    written.push('data');
  }
  for (const write of pending) write();
  return written;
}

/** Puts packed modules into render data. The mask bits that stand for nothing in `data` are kept. */
export function writePacked(blob: Json, p: Packed): void {
  const info = blob.header.emitterInfo;
  const count = (mask: bigint) => mask.toString(2).replaceAll('0', '').length;
  const other = BigInt(info.initializerSetMask) & OTHER_INIT_BITS;
  if (count(p.initializerSetMask | other) !== count(BigInt(info.initializerSetMask)) || count(p.modifierSetMask) !== count(BigInt(info.modifierSetMask))) throw new Error('EDGEfx cannot add or remove a module yet.');
  info.initializerSetMask = String(p.initializerSetMask | other);
  info.modifierSetMask = String(p.modifierSetMask);
  blob.updaterData.modifOffset = p.modifOffset;
  blob.updaterData.data.Bytes = p.data.toString('base64');
}

/**
 * "How many": makes an emitter's particles `times` as many, on the readable side. Its bursts, its birth
 * rate and the most it may hold at once all grow, since each of them alone can be what limits it.
 */
export function howMany(emitter: Json, times: number, resolve: Resolve = open): void {
  if (!(times > 0)) throw new Error('How many must be more than 0 times.');
  const whole = (n: number, most: number) => (n > 0 ? Math.min(most, Math.max(1, Math.round(n * times))) : n);
  emitter.maxParticles = whole(emitter.maxParticles, 0xffff);
  emitter.initialParticleCount = whole(emitter.initialParticleCount, 0xff);
  for (const lod of emitter.lods ?? []) {
    for (const burst of lod.burstList ?? []) burst.spawnCount = whole(burst.spawnCount, 0xffff);
    const rate = resolve(lod.birthRate);
    if (!rate) continue;
    const grown = JSON.parse(JSON.stringify(rate)); // a rate can be shared with another level of detail
    for (const k of ['value', 'min', 'max', 'start', 'end']) if (typeof grown[k] === 'number') grown[k] *= times;
    if (/Curve$/.test(grown.$type)) {
      if (!grown.curves?.Elements) throw new Error(`EDGEfx cannot change a birth rate of the kind ${grown.$type} yet.`);
      for (const e of grown.curves.Elements) e.Value *= times;
    }
    if (lod.birthRate.HandleId) lod.birthRate.Data = grown;
    else throw new Error('EDGEfx cannot change a birth rate that two parts of the file share yet.');
  }
}
