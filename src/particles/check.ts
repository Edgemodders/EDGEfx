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
/** What a module's numbers are in, where it is known. */
const UNIT: Record<string, string> = { CParticleInitializerLifeTime: ' s' };
/** A value's samples in words: one value, a range, or a curve. */
function value(samples: number[][], unit = ''): string {
  if (samples.length === 2) return `${alike(samples[0], samples[1]) ? sample(samples[0]) : `${sample(samples[0])} to ${sample(samples[1])}`}${unit}`;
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
    if (!alikeBytes(shipped.subarray(between, r.at), packed.subarray(between, r.at))) out.push(`${name}: one of its other settings differs, which EDGEfx cannot name yet`);
    between = r.at + size;
    if (!was || was.length !== r.samples.length) { out.push(`${name}: the game has a value of another kind here`); continue; }
    if (alike(was, r.samples)) continue;
    if (r.samples.length === 2) { out.push(`${name}: the editor shows ${value(r.samples, UNIT[part.type])}; the game plays ${value(was, UNIT[part.type])}`); continue; }
    const gaps = r.samples.map((s, i) => Math.max(...s.map((x, d) => Math.abs(x - was[i][d]))));
    const most = gaps.indexOf(Math.max(...gaps));
    out.push(`${name}: the editor shows another curve than the game plays. They differ most ${Math.round((most / (gaps.length - 1)) * 100)}% of the way along it: ${sample(r.samples[most])} in the editor, ${sample(was[most])} in the game`);
  }
  if (!alikeBytes(shipped.subarray(between, part.to), packed.subarray(between, part.to))) out.push(UNKNOWN_BYTE.has(part.type) ? `${name}: a byte EDGEfx does not know the meaning of differs${DOUBT}` : `${name}: one of its other settings differs, which EDGEfx cannot name yet`);
  return [...new Set(out)];
}

/** Modules whose packing ends in a byte EDGEfx writes as 0 without knowing what it holds. */
const UNKNOWN_BYTE = new Set(['CParticleModificatorTextureAnimation']);
/** Marks a note that may not be a disagreement. */
const DOUBT = ' (this may not be a disagreement)';

/** The settings of the levels of detail that differ, in words. */
function lodNotes(mine: Json[], theirs: Json[]): string[] {
  if (!Array.isArray(theirs) || mine.length !== theirs.length) return [`Levels of detail: the editor shows ${mine.length}; the game plays ${Array.isArray(theirs) ? theirs.length : 'none'}`];
  const out: string[] = [];
  mine.forEach((lod, i) => {
    for (const [k, v] of Object.entries(lod)) {
      if (alike(v, theirs[i][k])) continue;
      const label = { birthRate: 'birth rate', burstList: 'bursts', emitterDelaySettings: 'delay', emitterDurationSettings: 'how long it runs', lodSwitchDistance: 'distance it switches at', sortingMode: 'sorting', isEnabled: 'on' }[k] ?? k;
      out.push(`Level of detail ${i + 1}, ${label}: the editor shows ${detail(v)}; the game plays ${detail(theirs[i][k])}`);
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
  if (!blob?.header?.emitterInfo) return { system, name, verdict: 'cannot', notes: ['The file has nothing for the game to play for this emitter: its packed copy is missing.'] };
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
    notes.push(`${BESIDE[key] ?? key}: the editor shows ${shown(v)}; the game plays ${shown(there)}${old ? ` (in version ${version} the game's own files differ here too, so this may be how that version keeps it)` : ''}`);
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
    const says = (m: string): string => { const part = p!.parts.find((x) => moduleName(x.type) === m); return part?.records[0] ? `. The editor shows ${value(part.records[0].samples, UNIT[part.type])}` : ''; };
    for (const m of both) notes.push(`${m}: the game has another kind of it (one value, a range, or another way of applying it)${says(m)}`);
    for (const m of ours.filter((x) => !both.includes(x))) notes.push(`${m}: on in the editor, but the game does not have it`);
    for (const m of shippedOnly.filter((x) => !both.includes(x))) notes.push(`${m}: off in the editor, but the game still plays it`);
  }
  let verdict: Verdict;
  if (same && shipped.length === p.data.length) {
    for (const part of p.parts) notes.push(...partNotes(part, shipped, p.data));
    doubt += notes.filter((n) => n.endsWith(DOUBT)).length;
    verdict = notes.length > doubt ? 'differs' : notes.length ? 'unsure' : p.data.equals(shipped) ? 'same' : 'rounding';
  } else {
    if (same) notes.push(`Its modules are laid out another way for the game: ${shipped.length} bytes, where those in the editor make ${p.data.length}.`);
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
  same: 'plays what the editor shows',
  rounding: 'plays what the editor shows, but for rounding',
  differs: '**plays other values**',
  unsure: 'may play what the editor shows: an older format EDGEfx cannot read exactly',
  cannot: 'not checked',
};

/** One value that differs, where a difference is two values. */
export function sides(note: string): { setting: string; editor: string; game: string } | undefined {
  const m = /^(.+?): the editor shows (.+?); the game plays (.+)$/.exec(note);
  return m ? { setting: m[1], editor: m[2], game: m[3] } : undefined;
}

/** What a check comes to, why, and what to do about it. `own`: it is a file of the modder's, not the game's. */
export function inShort(check: FileCheck, own: boolean): { sum: string; bad: boolean; fix?: boolean; why?: string; todo: string[] } {
  const e = check.emitters;
  // A whole module on one side only: the one difference Fix cannot write yet.
  const module = (x: EmitterCheck) => x.notes.some((n) => /but the game (does not have it|still plays it)$/.test(n));
  const stuck = e.filter((x) => x.verdict === 'differs' && module(x)).map((x) => x.name);
  const count = (...v: Verdict[]) => e.filter((x) => v.includes(x.verdict)).length;
  const [bad, unsure] = [count('differs'), count('unsure', 'cannot')];
  if (!e.length) return { sum: 'It has no emitters.', bad: false, todo: [] };
  if (!bad) return { sum: `The game plays what the editor shows, for ${count('same', 'rounding') === e.length ? (e.length === 1 ? 'its one emitter' : `all ${e.length} emitters`) : `${count('same', 'rounding')} of ${e.length} emitters`}.${unsure ? ` ${unsure} could not be told for sure: see below.` : ''}`, bad: false, todo: [] };
  return {
    sum: `The game does not play what the editor shows, for ${bad} of ${e.length} emitter${e.length === 1 ? '' : 's'}.`,
    bad: true,
    fix: own && stuck.length < bad,
    why: 'An effect file holds each setting twice. One is for editors: WolvenKit and EDGEfx show it. The other, the packed copy, is for the game, and it is the only one the game plays. They differ when a program changes the first and leaves the second as it was. Some of the game\'s own files were also shipped this way.',
    todo: own
      ? [...(stuck.length ? [`**Fix cannot do ${stuck.join(', ')} yet:** a whole module is on in one and off in the other, and EDGEfx cannot add or take away a module. In your editor, set that module as the game has it, or start again from a fresh clone.`] : []), ...(stuck.length === bad ? [] : ['**If you changed these values in an editor:** press **Fix**. It writes what the editor shows into the game\'s copy, so your change shows in the game.', '**If you did not change them:** it was copied from the game like this, and plays as the game\'s own does. Leave it, or press **Fix** to have the game play the values the editor shows.'])]
      : ['**Nothing is broken.** This is the game\'s own file, and it was shipped like this. The game plays the values under "In the game".', '**To change it:** clone it to the Desk and check the copy. There, **Fix** has the game play what the editor shows.'],
  };
}

/** A check in Markdown, to read or to pass on. */
export function report(path: string, check: FileCheck, made: string, own = false): string {
  const e = check.emitters;
  const s = inShort(check, own);
  const lines = [`# Does the game play what the editor shows? ${path.split(/[\\/]/).pop()}`, '', `\`${path}\`, checked by ${made}.`, '', s.bad ? `**${s.sum}**` : s.sum];
  for (const x of e.filter((y) => y.notes.length)) {
    const rows = x.notes.map(sides);
    lines.push('', `## ${x.name}`, '');
    if (x.verdict !== 'differs') lines.push(`It ${VERDICT[x.verdict]}.`, '');
    if (rows.some(Boolean)) lines.push('| Setting | In the editor | In the game |', '|---|---|---|', ...rows.flatMap((r) => (r ? [`| ${r.setting} | ${r.editor} | ${r.game} |`] : [])), '');
    lines.push(...x.notes.filter((_, i) => !rows[i]).map((n) => `- ${n}`));
  }
  if (s.why) lines.push('', '## Why', '', s.why, '', '## What to do', '', ...s.todo.map((x) => `- ${x}`));
  if (e.length) lines.push('', '## Every emitter', '', '| Emitter | Particle system | Format version | In the game it |', '|---|---|---|---|', ...e.map((x) => `| ${x.name} | ${x.system} | ${x.version ?? ''} | ${VERDICT[x.verdict]} |`));
  if (check.elsewhere.length) lines.push('', '## Not checked', '', 'It plays particle systems from files of their own. Check those files too:', '', ...check.elsewhere.map((p) => `- \`${p}\``));
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n')}\n`;
}
