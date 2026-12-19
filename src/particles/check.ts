// Check an effect: does each emitter's packed copy, which the game plays, say what its readable side
// says? A tool that changes the modules and not the packed copy leaves the game playing the old values
// (docs/design.md, "From a modder's questions"). Says where they disagree, by module and value, in words.
// No VS Code imports.
import { describeEffect } from '../effects/describe.ts';
import { particleSystems } from './effect.ts';
import { OTHER_INIT_BITS, type Part, bitsOf, open, packModules } from './packed.ts';
import { type Resolve, alike, alikeBytes, besideData, handles } from './renderData.ts';

type Json = Record<string, any>;

export type Verdict = 'same' | 'rounding' | 'differs' | 'unsure' | 'cannot';

export interface EmitterCheck {
  /** The particle system it is in. */
  system: string;
  name: string;
  /** The packed copy's format version. */
  version?: number;
  verdict: Verdict;
  /** What disagrees, in words. */
  notes: string[];
}

export interface FileCheck {
  emitters: EmitterCheck[];
  /** Particle systems the effect plays from files of their own, which were not checked. */
  elsewhere: string[];
}

/** Versions whose layout is not worked out: packing them again often differs for that alone (docs/packed-format.md). */
const UNSURE_VERSIONS = new Set([1, 2, 3, 5]);
/** Settings that differ in the game's own files of versions 1 to 5 only, which may keep them elsewhere (unverified). */
const OLD_LIGHTING = new Set(['backLightingFactor', 'diffuseWrapFactor']);

/** Every module type the packer knows, for naming a mask's bits. */
const TYPES = [
  'Alpha', 'Color', 'LifeTime', 'Position', 'Rotation', 'Rotation3D', 'RotationRate', 'RotationRate3D', 'Size', 'SpawnBox', 'SpawnCircle', 'SpawnSphere', 'Velocity', 'VelocityInherit', 'VelocitySpread',
].map((n) => `CParticleInitializer${n}`).concat([
  'VelocityOverLife', 'Acceleration', 'AlphaOverLife', 'ColorOverLife', 'RotationOverLife', 'RotationRateOverLife', 'SizeOverLife', 'Rotation3DOverLife', 'RotationRate3DOverLife', 'TextureAnimation',
  'Target', 'VelocityTurbulize', 'AlphaOverEffect', 'Collision', 'AlphaByDistance', 'Noise', 'Force', 'Orbit', 'Drag', 'SizeByDistance',
].map((n) => `CParticleModificator${n}`));

/** A module type in plain words: CParticleInitializerLifeTime is "Life time". */
export const moduleName = (type: string) => {
  const words = type.replace(/^CParticle(Initializer|Modificator)/, '').replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/(\d)([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** The modules a mask's bits can stand for. */
function named(bits: bigint, initializers: boolean): string[] {
  const out: string[] = [];
  for (let b = 0; b < 64; b++) {
    if (!(bits >> BigInt(b) & 1n)) continue;
    const names = TYPES.filter((t) => t.includes(initializers ? 'Initializer' : 'Modificator') && bitsOf(t).includes(b)).map(moduleName);
    out.push(names.length ? names.join(' or ') : `module ${b}`);
  }
  return out;
}

const num = (x: number) => String(Number(x.toPrecision(4)));
const sample = (s: number[]) => s.map(num).join(', ');
/** A value's samples in words: one value, a range, or a curve. */
function value(samples: number[][]): string {
  if (samples.length === 2) return alike(samples[0], samples[1]) ? sample(samples[0]) : `${sample(samples[0])} to ${sample(samples[1])}`;
  return `a curve of ${samples.length} samples`;
}

function read(data: Buffer, at: number): number[][] | null {
  if (at + 4 > data.length) return null;
  const n = data.readUInt16LE(at), size = data.readUInt16LE(at + 2);
  const dims = n ? (size - 4) / 4 / n : 0;
  if (!Number.isInteger(dims) || at + size > data.length) return null;
  return Array.from({ length: n }, (_, i) => Array.from({ length: dims }, (_, d) => data.readFloatLE(at + 4 + 4 * (i * dims + d))));
}

/** What differs in one module between its packing from the readable side and the shipped bytes. */
function partNotes(part: Part, shipped: Buffer, packed: Buffer): string[] {
  const out: string[] = [];
  const name = moduleName(part.type);
  let between = part.from;
  for (const r of part.records) {
    const was = read(shipped, r.at);
    const size = 4 + 4 * r.samples.length * (r.samples[0]?.length ?? 0);
    if (!alikeBytes(shipped.subarray(between, r.at), packed.subarray(between, r.at))) out.push(`${name}: other settings differ`);
    between = r.at + size;
    if (!was || was.length !== r.samples.length) { out.push(`${name}: the packed copy holds a value of another shape`); continue; }
    if (alike(was, r.samples)) continue;
    if (r.samples.length === 2) { out.push(`${name}: the readable side says ${value(r.samples)}; the packed copy says ${value(was)}`); continue; }
    const gaps = r.samples.map((s, i) => Math.max(...s.map((x, d) => Math.abs(x - was[i][d]))));
    const most = gaps.indexOf(Math.max(...gaps));
    out.push(`${name}: the curve differs at ${gaps.filter((g, i) => !alike(r.samples[i], was[i])).length} of ${gaps.length} samples, most at ${Math.round((most / (gaps.length - 1)) * 100)}% of its time: ${sample(r.samples[most])} readable, ${sample(was[most])} packed`);
  }
  if (!alikeBytes(shipped.subarray(between, part.to), packed.subarray(between, part.to))) out.push(UNKNOWN_BYTE.has(part.type) ? `${name}: a byte EDGEfx does not know the meaning of differs${DOUBT}` : `${name}: other settings differ`);
  return [...new Set(out)];
}

/** Modules whose packing ends in a byte EDGEfx writes as 0 without knowing what it holds. */
const UNKNOWN_BYTE = new Set(['CParticleModificatorTextureAnimation']);
/** Marks a note that may not be a disagreement. */
const DOUBT = ' (this may not be a disagreement)';

/** The settings of the levels of detail that differ, in words. */
function lodNotes(mine: Json[], theirs: Json[]): string[] {
  if (!Array.isArray(theirs) || mine.length !== theirs.length) return [`Levels of detail: the readable side has ${mine.length}; the packed copy has ${Array.isArray(theirs) ? theirs.length : 'none'}`];
  const out: string[] = [];
  mine.forEach((lod, i) => {
    for (const [k, v] of Object.entries(lod)) {
      if (alike(v, theirs[i][k])) continue;
      const label = { birthRate: 'birth rate', burstList: 'bursts', emitterDelaySettings: 'delay', emitterDurationSettings: 'how long it runs', lodSwitchDistance: 'distance it switches at', sortingMode: 'sorting', isEnabled: 'on' }[k] ?? k;
      out.push(`Level of detail ${i + 1}, ${label}: the readable side says ${detail(v)}; the packed copy says ${detail(theirs[i][k])}`);
    }
  });
  return out;
}
/** A setting's value in a few words. */
const detail = (v: unknown): string => {
  if (typeof v === 'number') return num(v);
  if (Array.isArray(v)) return v.length ? (v.every((x) => typeof x === 'number') ? (v.length === 2 && alike(v[0], v[1]) ? num(v[0]) : v.map(num).join(', ')) : `${v.length} entries`) : 'none';
  if (v && typeof v === 'object') return Object.entries(v).filter(([k]) => k !== '$type').map(([k, x]) => `${k} ${typeof x === 'number' ? num(x) : String(x)}`).join(', ');
  return String(v);
};

const BESIDE: Record<string, string> = {
  maxParticles: 'The most particles at once', emitterLoops: 'How often it runs', initialParticleCount: 'Particles there from the start', windInfluence: 'Moved by the wind',
  keepSimulationLocal: 'Simulated in its own space', killOnCollision: 'Gone on a collision', useSubFrameEmission: 'Sub-frame emission', backLightingFactor: 'Back lighting',
  diffuseWrapFactor: 'Wrap lighting', lightingMipBias: 'Lighting mip bias', internalPriority: 'Priority', maskAboveWater: 'Masked above water', maskInsideCar: 'Masked in a car',
  maskInsideInterior: 'Masked inside', maskUnderWater: 'Masked under water', lods: 'Levels of detail (rate, bursts, delay, how long)', animFrameInit: 'First frame of its animation',
  turbulenceNoiseInterval: 'Turbulence interval', turbulenceDuration: 'Turbulence time',
};
const shown = (v: unknown) => (typeof v === 'number' ? num(v) : typeof v === 'object' ? 'other values' : String(v));

/** Checks one emitter's packed copy against its readable side. */
export function checkEmitter(emitter: Json, resolve: Resolve = open, system = ''): EmitterCheck {
  const name = emitter.editorName || 'an emitter without a name';
  const blob = resolve(emitter.renderResourceBlob);
  if (!blob?.header?.emitterInfo) return { system, name, verdict: 'cannot', notes: ['It has no packed copy, so the game has nothing to play for it.'] };
  const info = blob.header.emitterInfo;
  const version = blob.header.version;
  const notes: string[] = [];
  let doubt = 0; // notes that may not be a disagreement at all
  for (const [k, v] of Object.entries(besideData(emitter, resolve))) {
    const [side, key] = k.split('.');
    const there = (side === 'info' ? info : blob.updaterData)[key];
    if (alike(v, there)) continue;
    if (key === 'lods') { notes.push(...lodNotes(v as Json[], there)); continue; }
    const old = OLD_LIGHTING.has(key) && version < 6;
    if (old) doubt++;
    notes.push(`${BESIDE[key] ?? key}: the readable side says ${shown(v)}; the packed copy says ${shown(there)}${old ? ` (in version ${version} the game's own files differ here too, so this may be how that version keeps it)` : ''}`);
  }
  let p;
  try {
    p = packModules({ vertexDrawerType: info.vertexDrawerType, modules: emitter.modules });
  } catch (e) {
    return { system, name, version, verdict: 'cannot', notes: [`${(e as Error).message} So its modules were not compared.`, ...notes] };
  }
  const shipped = Buffer.from(blob.updaterData?.data?.Bytes ?? '', 'base64');
  const masks = [[p.initializerSetMask, BigInt(info.initializerSetMask) & ~OTHER_INIT_BITS, true], [p.modifierSetMask, BigInt(info.modifierSetMask), false]] as const;
  let same = true;
  for (const [mine, theirs, initializers] of masks) {
    if (mine === theirs) continue;
    same = false;
    const only = (a: bigint, b: bigint) => named(a & ~b, initializers);
    const ours = only(mine, theirs), shippedOnly = only(theirs, mine);
    // One module in another of its kinds (one value, a range, flat or mesh, replacing or multiplying) is on both sides.
    const both = ours.filter((m) => shippedOnly.includes(m));
    const says = (m: string): string => { const part = p!.parts.find((x) => moduleName(x.type) === m); return part?.records[0] ? `: the readable side says ${value(part.records[0].samples)}` : ''; };
    for (const m of both) notes.push(`${m}: the packed copy holds another kind of it (one value, a range, or another way of applying it)${says(m)}`);
    for (const m of ours.filter((x) => !both.includes(x))) notes.push(`${m}: on in the readable side, not in the packed copy`);
    for (const m of shippedOnly.filter((x) => !both.includes(x))) notes.push(`${m}: in the packed copy, not on in the readable side`);
  }
  let verdict: Verdict;
  if (same && shipped.length === p.data.length) {
    for (const part of p.parts) notes.push(...partNotes(part, shipped, p.data));
    doubt += notes.filter((n) => n.endsWith(DOUBT)).length;
    verdict = notes.length > doubt ? 'differs' : notes.length ? 'unsure' : p.data.equals(shipped) ? 'same' : 'rounding';
  } else {
    if (same) notes.push(`The packed modules are laid out differently: ${shipped.length} bytes, where the readable side packs to ${p.data.length}.`);
    verdict = 'differs';
  }
  if (verdict === 'differs' && UNSURE_VERSIONS.has(version)) verdict = 'unsure';
  return { system, name, version, verdict, notes };
}

/** Checks every emitter of an effect (.effect) or a particle system (.particle), as WolvenKit's JSON gives it. */
export function checkFile(path: string, file: Json): FileCheck {
  const resolve = handles(file);
  const root = file?.Data?.RootChunk;
  if (root?.$type === 'CParticleSystem') return { emitters: (root.emitters ?? []).map((h: unknown) => checkEmitter(resolve(h), resolve, path.split('\\').pop() ?? path)), elsewhere: [] };
  if (root?.$type !== 'worldEffect') throw new Error(`${path} is not an effect or a particle system.`);
  const emitters = particleSystems(file, resolve).flatMap(({ name, system }) => (system.emitters ?? []).map((h: unknown) => checkEmitter(resolve(h), resolve, name.split('\\').pop() ?? name)));
  return { emitters, elsewhere: describeEffect(path, file).elsewhere };
}

export const VERDICT: Record<Verdict, string> = {
  same: 'agrees, byte for byte',
  rounding: 'agrees, but for the last bits of some numbers',
  differs: '**disagrees**',
  unsure: 'differs, but this is an older format version EDGEfx cannot write exactly, so it may agree',
  cannot: 'not checked',
};

/** A check in Markdown, to read or to pass on. */
export function report(path: string, check: FileCheck, made: string): string {
  const e = check.emitters;
  const count = (v: Verdict[]) => e.filter((x) => v.includes(x.verdict)).length;
  const bad = count(['differs']);
  const lines = [
    `# Packed copy check: ${path.split(/[\\/]/).pop()}`,
    '',
    `\`${path}\`, checked by ${made}.`,
    '',
    !e.length ? 'It has no emitters.' : bad ? `**${bad} of ${e.length} emitters disagree** with their packed copy. The game plays the packed copy, so for those it plays other values than the readable side shows.` : `${count(['same', 'rounding'])} of ${e.length} emitters agree with their packed copy.${count(['unsure', 'cannot']) ? ` ${count(['unsure', 'cannot'])} could not be told for sure: see below.` : ''}`,
    '',
    'Each emitter keeps its settings twice: the readable modules that editors show, and a packed copy in its render data. The game plays the packed copy. A change made to the modules alone does not show in the game.',
    '',
    '| Emitter | Particle system | Version | Packed copy |',
    '|---|---|---|---|',
    ...e.map((x) => `| ${x.name} | ${x.system} | ${x.version ?? ''} | ${VERDICT[x.verdict]} |`),
  ];
  for (const x of e.filter((y) => y.notes.length)) lines.push('', `## ${x.name}`, '', ...x.notes.map((n) => `- ${n}`));
  if (check.elsewhere.length) lines.push('', '## Not checked', '', 'It plays particle systems from files of their own. Check those files too:', '', ...check.elsewhere.map((p) => `- \`${p}\``));
  return `${lines.join('\n')}\n`;
}
