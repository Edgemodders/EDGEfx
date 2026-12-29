// Reads an effect file (.effect, as WolvenKit's JSON) into what it plays, in plain words: its timeline
// and its emitters. Only what the file says is said here: what a value looks like in the game is not
// guessed, so a colour that comes out of a material's temperature is named as that.
// No VS Code imports.
import { particleSystems } from '../particles/effect.ts';
import { samples } from '../particles/packed.ts';
import { type Resolve, handles } from '../particles/renderData.ts';
import { heatHue, ofHue, shownHue } from '../particles/heat.ts';
import { type Materials, paints } from '../particles/paint.ts';
import { type Play, playOf, sheetOf } from '../particles/sheet.ts';

type Json = Record<string, any>;

/** What a timeline entry is, for its colour and its icon. */
export type ItemKind = 'particles' | 'light' | 'sound' | 'decal' | 'screen' | 'material';

export interface TimelineItem {
  kind: ItemKind;
  label: string;
  detail: string;
  from: number;
  /** How long, in seconds. */
  length: number;
  /** Its place in the file's own list, to move it or take it away by. */
  at: number;
  /** Its own id in the file, which stays when others move: so a page that is out of date moves nothing else. */
  ruid?: string;
}

export interface Fact { label: string; value: string }

export interface Picture {
  /** The texture's game path. */
  path: string;
  columns: number;
  rows: number;
  /** The material's setting it is in: a sheet of the same role fits in its place. */
  role: string;
}

export interface EmitterInfo {
  name: string;
  /** Plain sentences, in reading order. */
  sentences: string[];
  facts: Fact[];
  /** Size and strength over a particle's life, 0 to 1 each way, where the emitter has them. */
  curves: { label: string; points: number[] }[];
  /** The colours its colour setting gives, as 0 to 255, where it has one. */
  colours: [number, number, number][];
  /** The colour a change of colour would start from, and whether it is the material's own or comes from heat. Nothing when it has neither. */
  paint?: { rgb: [number, number, number]; heat: boolean };
  picture?: Picture;
  /** How it plays its sheet, when it does. */
  play?: Play;
}

export interface EffectInfo {
  path: string;
  /** In seconds. */
  length: number;
  loops: boolean;
  /** One line for the top of the page. */
  summary: string;
  timeline: TimelineItem[];
  /** `inside`: the effect carries it in its own file, so Solo can silence its emitters. */
  /** `at`, `start`: its place in the file's timeline list, and when it starts. */
  systems: { name: string; hideDistance: number; inside: boolean; at?: number; start?: number; ruid?: string; emitters: EmitterInfo[] }[];
  /** Particle systems it plays that are in files of their own, not read here. */
  elsewhere: string[];
  /** It draws beams, which need a place to point at. */
  beams: boolean;
  /** The colour of the light it gives. */
  light?: [number, number, number];
}

// ---- Words for numbers -----------------------------------------------------------------------

/** Three figures at most, and no tail of zeros. */
export const num = (x: number): string => String(Number(x.toPrecision(3)) + 0);
export const seconds = (x: number): string => `${num(x)} s`;
export function metres(x: number): string {
  const a = Math.abs(x);
  if (a >= 1 || a === 0) return `${num(x)} m`;
  return a >= 0.01 ? `${num(x * 100)} cm` : `${num(x * 1000)} mm`;
}
/** "2 to 5 cm": the unit once where both sides share it. */
export function between(lo: number, hi: number, words: (x: number) => string): string {
  const [a, b] = [words(lo), words(hi)];
  if (a === b) return a;
  const [ua, ub] = [a, b].map((t) => t.replace(/^[-\d.e+]+/, ''));
  return `${ua === ub ? a.slice(0, a.length - ua.length) : a} to ${b}`;
}
const many = (n: number, one: string, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;
const list = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---- Values ----------------------------------------------------------------------------------

/** The lowest and highest of each number a value can have. */
function spread(evaluator: any): { lo: number[]; hi: number[] } | null {
  if (!evaluator) return null;
  const s = samples(evaluator);
  return { lo: s[0].map((_, i) => Math.min(...s.map((v) => v[i]))), hi: s[0].map((_, i) => Math.max(...s.map((v) => v[i]))) };
}
const single = (evaluator: any) => { const s = spread(evaluator); return s && { lo: s.lo[0], hi: s.hi[0] }; };
const isCurve = (evaluator: any) => /Curve$|StartEnd$/.test(evaluator?.$type ?? '');

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}
const pathOf = (ref: any): string | null => {
  const v = ref?.DepotPath;
  return v && v.$storage !== 'uint64' && v.$value && v.$value !== '0' ? String(v.$value) : null;
};

// ---- Emitters --------------------------------------------------------------------------------

const DRAWN: Record<string, string> = {
  Billboard: 'flat pictures that face the camera',
  MotionBlur: 'streaks along their path',
  Mesh: '3D objects',
  EmitterOrientation: 'flat pictures that lie as the effect is turned',
  SphereAligned: 'flat pictures set round a ball',
  Screen: 'a picture over the whole screen',
  Trail: 'one ribbon, from each to the next',
  FacingTrail: 'one ribbon that faces the camera, from each to the next',
  Beam: 'a beam to the place the effect points at',
  FacingBeam: 'a beam to the place the effect points at',
};

function howMany(e: Json, resolve: Resolve, setOff: boolean): string {
  const lod = e.lods?.[0];
  const bursts = (lod?.burstList ?? []).filter((b: Json) => b.spawnCount > 0);
  const parts = bursts.map((b: Json) => `${bursts.length > 1 || b.burstTime > 0 ? num(b.spawnCount) : `a burst of ${num(b.spawnCount)}`}${b.burstTime > 0 ? ` at ${seconds(b.burstTime)}` : bursts.length > 1 ? ' at once' : ''}${b.repeatTime > 0 ? `, again every ${seconds(b.repeatTime)}` : ''}`);
  const rateOf = resolve(lod?.birthRate);
  const rate = single(rateOf);
  if (rate && rate.hi > 0) parts.push(`${isCurve(rateOf) && rate.lo !== rate.hi ? `up to ${num(rate.hi)}` : between(rate.lo, rate.hi, num)} a second`);
  if (e.initialParticleCount > 0) parts.push(`${num(e.initialParticleCount)} there from the start`);
  if (!parts.length) return setOff ? 'Set off by the particles of another emitter' : 'Makes no particles by itself';
  // A burst that fits says itself how many there are.
  const burst = bursts.reduce((n: number, b: Json) => n + b.spawnCount, 0);
  const told = parts.length === bursts.length && burst <= e.maxParticles && !bursts.some((b: Json) => b.repeatTime > 0);
  return `${capital(list(parts))}${told ? '' : `, at most ${num(e.maxParticles)} at a time`}`;
}

/** Which way, from the lowest and highest speed along x, y and z (z is up). */
export function direction(lo: number[], hi: number[], world: boolean): { words: string; top: number } {
  const mean = lo.map((l, i) => (l + hi[i]) / 2);
  const top = Math.hypot(...lo.map((l, i) => Math.max(Math.abs(l), Math.abs(hi[i]))));
  const along = Math.hypot(...mean);
  if (top < 1e-6) return { words: '', top: 0 };
  if (along < top * 0.25) return { words: 'in all directions', top };
  const up = mean[2] / along;
  if (up > 0.6) return { words: 'upwards', top };
  if (up < -0.6) return { words: 'downwards', top };
  return { words: world ? 'sideways' : 'forwards or sideways, as the effect is turned', top };
}

function movement(get: (name: string) => Json | undefined, resolve: Resolve): string[] {
  const out: string[] = [];
  let launch = '';
  const places: string[] = [];
  const v = get('InitializerVelocity');
  const speed = v && spread(resolve(v.velocity));
  if (v && speed) {
    const d = direction(speed.lo.slice(0, 3).map((x) => x * v.scale), speed.hi.slice(0, 3).map((x) => x * v.scale), !!v.worldSpace);
    if (d.top > 0) launch = `starts ${d.words} at up to ${num(d.top)} m/s`;
  }
  for (const [name, shape] of [['InitializerSpawnSphere', 'ball'], ['InitializerSpawnCircle', 'circle']]) {
    const m = get(name);
    const r = m && single(resolve(m.outerRadius));
    if (!m || !r) continue;
    const force = single(resolve(m.forceScale));
    if (r.hi === 0) continue; // from one spot
    const across = `a ${shape} ${metres(2 * r.hi)} across`;
    if (m.velocity && force && force.hi > 0) places.push(`thrown out from ${across} (force ${between(force.lo, force.hi, num)})`);
    else places.push(`from ${across}`);
  }
  const box = get('InitializerSpawnBox');
  const ext = box && spread(resolve(box.extents));
  if (ext) places.push(`inside a box of ${ext.hi.slice(0, 3).map((x) => metres(Math.abs(x))).join(' by ')}`);
  if (launch || places.length) out.push(`${launch || 'starts'}${places.length ? `${launch ? ', ' : ' '}${list(places)}` : ''}`);
  const pull = get('ModificatorAcceleration');
  const way = pull && spread(resolve(pull.direction));
  const by = pull && single(resolve(pull.scale));
  if (way && by) {
    const z = ((way.lo[2] + way.hi[2]) / 2) * by.hi;
    const rest = Math.hypot((way.lo[0] + way.hi[0]) / 2, (way.lo[1] + way.hi[1]) / 2) * by.hi;
    if (Math.abs(z) > Math.max(rest, 1e-6)) out.push(z < 0 ? `is pulled down (${num(-z)} m/s²)` : `is pushed up (${num(z)} m/s²)`);
    else if (rest > 1e-6) out.push(`is pushed sideways (${num(rest)} m/s²)`);
  }
  if (get('ModificatorDrag')) out.push('is slowed by the air');
  if (get('ModificatorNoise') || get('ModificatorVelocityTurbulize')) out.push('is blown about');
  if (get('ModificatorOrbit')) out.push('circles');
  if (get('ModificatorForce')) out.push('is drawn to or pushed from a point');
  if (get('ModificatorCollision') || get('ModificatorDepthCollision')) out.push('hits walls and floors');
  return out;
}

/** A curve's values for a picture, each against the highest. */
function drawn(evaluator: any): number[] | null {
  if (!isCurve(evaluator)) return null;
  const s = samples(evaluator).map((v) => (v.length > 1 ? Math.max(v[0], v[1]) : v[0]));
  const top = Math.max(...s.map(Math.abs));
  return top > 0 ? s.map((x) => Math.min(1, Math.max(0, x / top))) : null;
}

export function describeEmitter(e: Json, resolve: Resolve, materials?: Materials): EmitterInfo {
  const on: Json[] = (e.modules ?? []).map(resolve).filter((m: Json | null) => m?.isEnabled);
  const get = (name: string) => on.find((m) => m.$type === `CParticle${name}`);
  const setOff = !!get('EventReceiverSpawn');
  const drawer = String(resolve(e.particleDrawer)?.$type ?? '').replace('CParticleDrawer', '') || 'Billboard';
  const mesh = drawer === 'Mesh';
  const sentences = [`${howMany(e, resolve, setOff)}.`];
  const facts: Fact[] = [];
  const curves: EmitterInfo['curves'] = [];
  const colours: EmitterInfo['colours'] = [];

  const life = single(resolve(get('InitializerLifeTime')?.lifeTime));
  const sizeModule = get('InitializerSize');
  const size = sizeModule && spread(resolve(sizeModule.size));
  const bits: string[] = [];
  if (life) bits.push(`lives ${between(life.lo, life.hi, seconds)}`);
  if (sizeModule && size && drawer !== 'Screen') {
    const [w, h] = [0, 1].map((i) => [Math.abs(size.lo[i] * sizeModule.scale), Math.abs(size.hi[i] * sizeModule.scale)].sort((a, b) => a - b));
    const square = resolve(sizeModule.size).freeAxes === 'FVA_One' || (w[0] === h[0] && w[1] === h[1]);
    if (mesh) bits.push(`is ${between(w[0], w[1], num)} times its object's size`);
    else if (/Beam|Trail/.test(drawer)) bits.push(`is ${between(w[0], w[1], metres)} wide`);
    else bits.push(square ? `is ${between(w[0], w[1], metres)} across` : `is ${between(w[0], w[1], metres)} wide and ${between(h[0], h[1], metres)} high`);
  }
  if (bits.length) sentences.push(`Each ${list(bits)}.`);
  const moves = movement(get, resolve);
  if (moves.length) sentences.push(`It ${list(moves)}.`);

  const fade = resolve(get('ModificatorAlphaOverLife')?.alpha);
  const grow = resolve(get('ModificatorSizeOverLife')?.size);
  const strength = drawn(fade);
  const scale = drawn(grow);
  const change: string[] = [];
  if (strength) {
    curves.push({ label: 'Strength over its life', points: strength });
    if (strength[0] < 0.1) change.push('fades in');
    if (strength[strength.length - 1] < 0.1) change.push('fades out');
  }
  if (scale) {
    curves.push({ label: 'Size over its life', points: scale });
    const [a, b] = [scale[0], scale[scale.length - 1]];
    if (b > a * 1.3 + 0.02) change.push('grows');
    else if (b < a * 0.7) change.push('shrinks');
  }
  if (change.length) sentences.push(`Over its life it ${list(change)}.`);

  const own = resolve(e.localMaterialInstance);
  const values: Json = Object.assign({}, ...(own?.values ?? []));
  const found = sheetOf(own, resolve);
  const sheet = found && { path: found.path, columns: found.columns, rows: found.rows, role: found.role };
  const frames = sheet && sheet.columns * sheet.rows > 1;
  const animated = get('ModificatorTextureAnimation');
  sentences.push(`Drawn as ${DRAWN[drawer] ?? `"${drawer}"`}${frames ? `, from a sheet of ${sheet.columns} by ${sheet.rows} pictures` : ''}.`);
  if (frames && animated) {
    const first = single(resolve(animated.initialFrame));
    const pace = single(resolve(animated.animationSpeed));
    const starts = first && first.hi - first.lo >= 1 ? ', from a picture picked at random' : '';
    // Seen in the game on 2026-12-19 (docs/testing.md, "Picture sheets in the game"): over its life the speed is how
    // many pictures it goes through, whatever its life is; by speed, it is pictures a second.
    if (animated.animationMode === 'TAM_LifeTime') {
      const all = sheet ? sheet.columns * sheet.rows : 0;
      const from = first && !starts && first.lo >= 1 ? `, starting ${num(Math.round(first.lo))} in` : '';
      if (!pace) sentences.push(`It plays the pictures over its life${starts}.`);
      else if (pace.hi < 2) sentences.push(starts ? 'Each keeps one picture, picked at random.' : 'It keeps one picture.');
      else if (all > 1 && pace.lo >= all - 1) sentences.push(`It plays all ${all} pictures over its life${starts}${from}.`);
      else sentences.push(`It plays ${between(Math.round(pace.lo), Math.round(pace.hi), num)}${all > 1 ? ` of its ${all}` : ''} pictures over its life${starts}${from}.`);
    }
    else if (pace && pace.hi > 0) sentences.push(`It plays ${between(pace.lo, pace.hi, num)} pictures a second${starts}.`);
    else if (starts) sentences.push('Each keeps one picture, picked at random.');
  }
  if (get('EventGenerator')) sentences.push('Its particles set off another emitter.');

  const colour = resolve((get('InitializerColor') ?? get('ModificatorColorOverLife'))?.color);
  if (colour && get('InitializerColor')) {
    const s = samples(colour);
    for (const c of s[0].join() === s[s.length - 1].join() ? [s[0]] : [s[0], s[s.length - 1]]) colours.push([0, 1, 2].map((i) => Math.round(Math.min(1, Math.max(0, c[i])) * 255)) as [number, number, number]);
  }
  const base = pathOf(own?.baseMaterial) ?? pathOf(e.material);
  if (base) facts.push({ label: 'Material', value: fileName(base) });
  if (typeof values.Temperature === 'number') facts.push({ label: 'Colour, in the material', value: `temperature ${num(values.Temperature)}${typeof values.HueShift === 'number' ? `, hue ${num(values.HueShift)}` : ''}` });
  const main = paints(own, materials)[0]?.colour;
  const heat = base ? heatHue(base) : undefined;
  const paint: EmitterInfo['paint'] = heat !== undefined && own && base ? { rgb: ofHue(shownHue(base, typeof values.HueShift === 'number' ? values.HueShift : 0)), heat: true } : main ? { rgb: [main.Red, main.Green, main.Blue], heat: false } : undefined;
  if (sheet) facts.push({ label: 'Picture', value: fileName(sheet.path) });
  const lod = e.lods?.[0];
  const delay = lod?.emitterDelaySettings?.emitterDelay;
  if (delay > 0) facts.push({ label: 'Starts after', value: lod.emitterDelaySettings.useEmitterDelayRange ? between(lod.emitterDelaySettings.emitterDelayLow, delay, seconds) : seconds(delay) });
  const runs = lod?.emitterDurationSettings?.emitterDuration;
  if (e.emitterLoops > 0 && runs > 0) facts.push({ label: 'Runs', value: `${seconds(runs)}${e.emitterLoops > 1 ? `, ${num(e.emitterLoops)} times` : ', once'}` });
  else facts.push({ label: 'Runs', value: 'as long as the effect plays' });
  if (e.lods?.length > 1) facts.push({ label: 'Levels of detail', value: num(e.lods.length) });
  const where = [['maskInsideCar', 'inside a car'], ['maskInsideInterior', 'inside interiors'], ['maskAboveWater', 'above water'], ['maskUnderWater', 'under water']].filter(([k]) => e[k]).map(([, w]) => w);
  if (where.length) facts.push({ label: 'Masked', value: list(where) });
  if (e.windInfluence > 0) facts.push({ label: 'Moved by the wind', value: num(e.windInfluence) });
  return { name: e.editorName || 'No name', sentences, facts, curves, colours, ...(paint ? { paint } : {}), ...(sheet ? { picture: sheet } : {}), ...(playOf(e, resolve) ? { play: playOf(e, resolve) } : {}) };
}

// ---- The timeline ----------------------------------------------------------------------------

const SCREEN: Record<string, string> = {
  ChromaticAberration: 'Colour fringes', ExposureScale: 'Brightness', MotionBlurScale: 'Motion blur', ColorGrade: 'Colour grading', ColorGradeV2: 'Colour grading',
  Bloom: 'Bloom', Vignette: 'Vignette', FilmGrain: 'Film grain', DataMosh: 'Data mosh glitch', FOV: 'Field of view', HudParameter: 'HUD glitch',
};

export function timelineItem(x: Json, resolve: Resolve): Omit<TimelineItem, 'at'> | null {
  const type = String(x.$type).replace('effectTrackItem', '');
  const at = { from: x.timeBegin ?? 0, length: x.timeDuration ?? 0, ...(x.ruid !== undefined ? { ruid: String(x.ruid) } : {}) };
  const inner = (v: any) => resolve(v)?.evaluator && resolve(resolve(v).evaluator);
  if (type === 'LoopMarker') return null;
  if (type === 'Particles') { const p = pathOf(x.particleSystem); return { kind: 'particles', label: 'Particles', detail: p ? fileName(p) : 'a particle system the file does not name', ...at }; }
  if (type === 'Sound') return { kind: 'sound', label: 'Sound', detail: x.eventName?.$value && x.eventName.$value !== 'None' ? x.eventName.$value : 'no event', ...at };
  if (type === 'PointLight') {
    const r = single(inner(x.radius));
    const c = x.color;
    return { kind: 'light', label: 'Light', detail: [c && `red ${c.Red}, green ${c.Green}, blue ${c.Blue}`, r && `reaches ${between(r.lo, r.hi, metres)}`, x.flicker?.flickerStrength > 0 && 'flickers'].filter(Boolean).join('; '), ...at };
  }
  if (type === 'LightParameter') return { kind: 'light', label: "The object's own lights", detail: 'changed by the effect', ...at };
  if (type === 'MaterialParameter') return { kind: 'material', label: "The object's own material", detail: 'changed by the effect', ...at };
  if (/Decal$/.test(type)) {
    const p = pathOf(x.material) ?? pathOf(x.mesh);
    return { kind: 'decal', label: 'Decal', detail: [p && fileName(p), x.fadeOutTime > 0 && `fades over ${seconds(x.fadeOutTime)}`].filter(Boolean).join('; '), ...at };
  }
  return { kind: 'screen', label: SCREEN[type] ?? type, detail: 'on the whole screen', ...at };
}

const NAMES: [ItemKind, string, string][] = [['light', 'light', 'lights'], ['sound', 'sound', 'sounds'], ['decal', 'decal', 'decals'], ['screen', 'screen effect', 'screen effects'], ['material', 'material change', 'material changes']];

/**
 * What an effect file plays. A particle system in a file of its own is named in `elsewhere`; given its
 * JSON in `others`, by its path, it is read as the ones inside are.
 */
/**
 * What an effect is made of, as one string: its own particle systems with their emitters' names, and what is on its
 * timeline with each item's own id, in the file's order. It changes when a part is added, taken away or put in another
 * place, and not when one only starts at another time: so a page can tell whether it still shows the effect as it is.
 */
export function layoutOf(info: EffectInfo): string {
  return JSON.stringify([
    info.systems.filter((s) => s.inside).map((s) => [s.name, s.emitters.map((e) => e.name)]),
    [...info.timeline].sort((a, b) => a.at - b.at).map((t) => [t.at, t.kind, t.ruid ?? '']),
  ]);
}

export function describeEffect(path: string, file: Json, others: Map<string, Json> = new Map(), materials?: Materials): EffectInfo {
  const resolve = handles(file);
  const root = file.Data.RootChunk;
  const events: Json[] = (root.events ?? []).map(resolve).filter(Boolean);
  const timeline: TimelineItem[] = (root.events ?? []).map((h: Json, at: number): TimelineItem | null => { const x = resolve(h); const item = x && timelineItem(x, resolve); return item ? { ...item, at } : null; }).filter((x: TimelineItem | null): x is TimelineItem => !!x).sort((a: TimelineItem, b: TimelineItem) => a.from - b.from || a.kind.localeCompare(b.kind));
  const inside: { name: string; system: Json; resolve: Resolve }[] = particleSystems(file, resolve).map((s) => ({ ...s, resolve }));
  for (const [name, json] of others) inside.push({ name, system: json.Data.RootChunk, resolve: handles(json) });
  const own = inside.length - others.size;
  // Where it is on the timeline, and when it starts: what its parts share.
  const startOf = (name: string) => { const at = (root.events ?? []).findIndex((h: Json) => { const x = resolve(h); return x?.$type === 'effectTrackItemParticles' && pathOf(x.particleSystem) === name; }); if (at < 0) return {}; const x = resolve(root.events[at]); return { at, start: x.timeBegin ?? 0, ...(x.ruid !== undefined ? { ruid: String(x.ruid) } : {}) }; };
  const systems = inside.map(({ name, system, resolve: r }, n) => ({ name: fileName(name), hideDistance: system.autoHideDistance, inside: n < own, ...startOf(name), emitters: (system.emitters ?? []).map(r).filter(Boolean).map((e: Json) => describeEmitter(e, r, materials)) }));
  const elsewhere = [...new Set(events.map((x) => pathOf(x.particleSystem)).filter((p): p is string => !!p && !inside.some((s) => s.name === p)))];
  const light = events.find((x) => /Light$/.test(x.$type) && x.color?.Red !== undefined)?.color;
  const loops = events.some((x) => x.$type === 'effectTrackItemLoopMarker') || (root.effectLoops ?? []).length > 0;
  const emitters = systems.reduce((n, s) => n + s.emitters.length, 0);
  const parts = [emitters && many(emitters, 'emitter'), ...NAMES.map(([kind, one, more]) => { const n = timeline.filter((x) => x.kind === kind).length; return n ? many(n, one, more) : ''; })].filter((x): x is string => !!x);
  const beams = inside.some(({ system, resolve: r }) => (system.emitters ?? []).map(r).some((e: Json | null) => /Beam$/.test(r(e?.particleDrawer)?.$type ?? '')));
  return {
    path, length: root.length, loops, timeline, systems, elsewhere, beams, ...(light ? { light: [light.Red, light.Green, light.Blue] as [number, number, number] } : {}),
    summary: `${loops ? `Plays on until it is stopped (its timeline is ${seconds(root.length)} long)` : `Plays once, for ${seconds(root.length)}`}${parts.length ? `, with ${list(parts)}` : ''}.`,
  };
}
