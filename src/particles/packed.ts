// An emitter's packed copy: the form of its modules that the game plays (docs/packed-format.md).
//
// Takes modules as WolvenKit's JSON gives them, with or without their handles. Worked out from the
// game's own files only. tools/probes/packed-check.mjs compares it with every emitter in a game.
//
// The game computes in 32-bit floats, so every step here is rounded to one (f), in the game's order.
// No VS Code imports.

export interface Emitter {
  /** rendRenderParticleBlobEmitterInfo.vertexDrawerType: 7 draws meshes, which have a size and a turn in 3D. */
  vertexDrawerType: number;
  modules: unknown[];
}

export interface Packed {
  data: Buffer;
  /** Where the over-life modules start in data. */
  modifOffset: number;
  /** The bits of the modules in data. The game's own mask has more: see OTHER_INIT_BITS. */
  initializerSetMask: bigint;
  modifierSetMask: bigint;
  /** Where each module is in data, with its records (a value's samples), in the order written. */
  parts: Part[];
}

export interface Part {
  /** The module's type, such as CParticleInitializerLifeTime. */
  type: string;
  from: number;
  to: number;
  records: { at: number; samples: number[][] }[];
}

/** Initializer mask bits that stand for nothing in data: the first frame (28, 29) and collision (30). */
export const OTHER_INIT_BITS = (1n << 28n) | (1n << 29n) | (1n << 30n);

type Json = Record<string, any>;
type Vec = number[];
interface Curve { InterpolationType: string; Elements: { Point: number; Value: number | Json }[] }

const f = Math.fround;
const MESH = 7;

/** The value behind a WolvenKit handle. */
export function open(v: any): any {
  return v && typeof v === 'object' && 'HandleId' in v && 'Data' in v ? v.Data : v;
}

class Writer {
  private parts: Buffer[] = [];
  length = 0;
  /** The records written since it was last emptied. */
  records: Part['records'] = [];
  raw(b: Buffer) { this.parts.push(b); this.length += b.length; }
  u8(...v: number[]) { this.raw(Buffer.from(v.map((x) => Number(x) & 255))); }
  f32(...v: number[]) { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, 4 * i)); this.raw(b); }
  /** A record: how many samples, how many bytes with this head, then the samples. */
  record(samples: Vec[]) {
    const head = Buffer.alloc(4);
    head.writeUInt16LE(samples.length, 0);
    head.writeUInt16LE(4 + 4 * samples.length * samples[0].length, 2);
    this.records.push({ at: this.length, samples: samples.map((s) => s.map(f)) });
    this.raw(head);
    for (const s of samples) this.f32(...s);
  }
  buffer() { return Buffer.concat(this.parts); }
}

// ---- Curves ----------------------------------------------------------------------------------

const vector = (v: number | Json): Vec => (typeof v === 'number' ? [v] : [v.X, v.Y, v.Z, v.W]);

/** A curve's value at a time. Between two knots the place is linear in time, for Bezier curves too. */
export function curveAt(curve: Curve, time: number): Vec {
  const e = curve.Elements;
  const last = e[e.length - 1];
  const t = f(time);
  if (t <= f(e[0].Point)) return vector(e[0].Value).map(f);
  if (t >= f(last.Point)) return vector(last.Value).map(f);
  const kind = curve.InterpolationType;
  // Bezier and Hermite curves keep their middle points (or tangents) between the knots.
  const step = kind === 'BezierCubic' || kind === 'Hermite' ? 3 : kind === 'BezierQuadratic' ? 2 : 1;
  let i = 0;
  while (i + 2 * step < e.length && f(e[i + step].Point) <= t) i += step;
  if (kind === 'Constant') return vector(e[i].Value).map(f);
  const from = f(e[i].Point);
  const u = f(f(t - from) / f(f(e[i + step].Point) - from));
  const v = f(1 - u);
  const points = Array.from({ length: step + 1 }, (_, k) => vector(e[i + k].Value).map(f));
  return points[0].map((a, c) => {
    const b = points[1][c];
    if (step === 1) return f(f(a * v) + f(b * u));
    const p2 = points[2][c];
    if (step === 2) return f(f(f(f(v * v) * a) + f(f(f(2 * v) * u) * b)) + f(f(u * u) * p2));
    const p3 = points[3][c];
    if (kind === 'Hermite') {
      const u2 = f(u * u), u3 = f(u2 * u);
      const ends = f(f(f(f(f(2 * u3) - f(3 * u2)) + 1) * a) + f(f(f(u3 - f(2 * u2)) + u) * b));
      return f(f(ends + f(f(u3 - u2) * p2)) + f(f(f(3 * u2) - f(2 * u3)) * p3));
    }
    const u3 = f(3 * u);
    return f(f(f(f(f(v * v) * v) * a) + f(f(f(u3 * v) * v) * b)) + f(f(f(f(u3 * u) * v) * p2) + f(f(f(u * u) * u) * p3)));
  });
}

/** The times a curve is sampled at. The game adds its step up, and the rounding with it. */
export function sampleTimes(count: number): number[] {
  const step = f(1 / (count - 1));
  const times: number[] = [];
  for (let i = 0, t = 0; i < count; i++, t = f(t + step)) times.push(t);
  return times;
}

// A curve the file leaves out is the game's default: up by 0.33, flat to 0.66, down by 1. A colour's is white.
const DEFAULT_CURVE: Curve = {
  InterpolationType: 'Linear',
  Elements: [[0, 0], [0.33, 1], [0.66, 1], [1, 0]].map(([Point, Value]) => ({ Point, Value })),
};

/** Four curves in one buffer: for each, how many points, where its times are, where its values are. */
function channels(curves: Json): Curve[] {
  const b = Buffer.from(curves.Data, 'base64');
  return [0, 12, 24, 36].map((at) => {
    const [count, times, values] = [0, 4, 8].map((o) => b.readUInt32LE(at + o));
    return {
      InterpolationType: curves.InterpolationType,
      Elements: Array.from({ length: count }, (_, i) => ({ Point: b.readFloatLE(times + 4 * i), Value: b.readFloatLE(values + 4 * i) })),
    };
  });
}

// ---- Evaluators ------------------------------------------------------------------------------

const BYTE = f(1 / 255);
const colour = (c: Json): Vec => [c.Red, c.Green, c.Blue, c.Alpha].map((x) => f(x * BYTE));
const within = (v: Vec): Vec => v.map((x) => Math.min(1, Math.max(0, x)));

export const isRandom = (evaluator: any): boolean => /Random/.test(open(evaluator).$type);

/** An evaluator as samples: two for a constant (twice), lowest and highest, or start and end; a curve's own number. */
export function samples(evaluator: any): Vec[] {
  const ev = open(evaluator) as Json;
  const [, what, kind] = /^CEvaluator(Float|Vector|Color)(\w+)$/.exec(ev.$type) ?? [];
  const one = what === 'Color' ? colour : vector;
  switch (kind) {
    case 'Const': return [one(ev.value), one(ev.value)];
    case 'RandomUniform': case 'Random': return [one(ev.min), one(ev.max)];
    case 'StartEnd': return [one(ev.start), one(ev.end)];
    case 'Curve': case 'MultiCurve': {
      const times = sampleTimes(ev.numberOfCurveSamples);
      let out: Vec[];
      if (!ev.curves) out = times.map((t) => (what === 'Color' ? [1, 1, 1, 1] : Array(what === 'Float' ? 1 : 4).fill(curveAt(DEFAULT_CURVE, t)[0])));
      else if (kind === 'Curve') out = times.map((t) => curveAt(ev.curves, t));
      else { const c = channels(ev.curves); out = times.map((t) => c.map((x) => (x.Elements.length ? curveAt(x, t)[0] : 0))); }
      return what === 'Color' ? out.map(within) : out;
    }
    default: throw new Error(`EDGEfx cannot pack a value of the kind ${ev.$type}.`);
  }
}

/** A value's samples with its free axes followed (one: x for all; two: y for z) and scaled. */
function values(evaluator: any, dims: number, scale = 1): Vec[] {
  const axes = open(evaluator).freeAxes;
  return samples(evaluator).map((s) => {
    const v = axes === 'FVA_One' ? [s[0], s[0], s[0]] : axes === 'FVA_Two' ? [s[0], s[1], s[1]] : s;
    return v.slice(0, dims).map((x) => f(f(x) * f(scale)));
  });
}

// ---- Modules ---------------------------------------------------------------------------------

type Bit = (m: Json, mesh: boolean) => number;
type Write = (o: Writer, m: Json, mesh: boolean) => void;

const random = (key: string, fixed: number): Bit => (m) => fixed + (isRandom(m[key]) ? 1 : 0);
const modulate = (set: number): Bit => (m) => set + (m.modulate ? 1 : 0);
const plain = (key: string, dims: number): Write => (o, m) => o.record(values(m[key], dims));
/** The axes a random size keeps equal. */
const locks = (v: Json) => (v.freeAxes === 'FVA_One' ? 1 : 0) | (v.lockX << 1) | (v.lockY << 2) | (v.lockZ << 3) | (v.lockW << 4);

const INITIALIZERS: Record<string, [Bit, Write]> = {
  Alpha: [random('alpha', 0), plain('alpha', 1)],
  Color: [random('color', 2), plain('color', 3)],
  LifeTime: [random('lifeTime', 4), plain('lifeTime', 1)],
  Position: [random('position', 6), (o, m) => { o.record(values(m.position, 3)); o.f32(m.offset); }],
  Rotation: [random('rotation', 8), plain('rotation', 1)],
  Rotation3D: [random('rotation', 10), plain('rotation', 3)],
  RotationRate: [random('rotationRate', 12), plain('rotationRate', 1)],
  RotationRate3D: [random('rotationRate', 14), plain('rotationRate', 3)],
  Size: [(m, mesh) => (mesh ? 18 : 16) + (isRandom(m.size) ? 1 : 0), (o, m, mesh) => {
    o.record(values(m.size, mesh ? 3 : 2, m.scale));
    if (isRandom(m.size)) o.u8(locks(open(m.size)));
  }],
  SpawnBox: [() => 20, (o, m) => { o.record(values(m.extents, 3)); o.u8(m.worldSpace, m.surfaceOnly); }],
  SpawnCircle: [() => 21, (o, m) => {
    const is = (row: Json, x: number, y: number, z: number) => row.X === x && row.Y === y && row.Z === z;
    const t = m.spawnToLocal;
    if (t && !(is(t.X, 1, 0, 0) && is(t.Y, 0, 1, 0) && is(t.Z, 0, 0, 1) && is(t.W, 0, 0, 0))) throw new Error('EDGEfx cannot pack a spawn circle that is turned or moved.');
    o.record(values(m.outerRadius, 1)); o.record(values(m.innerRadius, 1));
    o.u8(m.surfaceOnly); o.f32(0, 0, 0); o.u8(m.worldSpace);
  }],
  SpawnSphere: [() => 22, (o, m) => {
    o.u8(m.spawnPositiveX, m.spawnNegativeX, m.spawnPositiveY, m.spawnNegativeY, m.spawnPositiveZ, m.spawnNegativeZ, m.worldSpace);
    o.record(values(m.outerRadius, 1)); o.record(values(m.innerRadius, 1)); o.record(values(m.forceScale, 1));
    o.u8(m.surfaceOnly, m.velocity);
  }],
  Velocity: [random('velocity', 23), (o, m) => { o.record(values(m.velocity, 3, m.scale)); o.u8(m.worldSpace); }],
  VelocityInherit: [random('scale', 25), plain('scale', 1)],
  VelocitySpread: [() => 27, (o, m) => { o.record(values(m.scale, 1)); o.u8(m.conserveMomentum); }],
};

const TURN = f(2 * Math.PI);
const QUARTER = f(Math.PI / 2);
/** Orbit keeps the lowest value and how far the highest is from it. */
function lowAndSpan(evaluator: any, fix: (v: Vec, low: boolean) => Vec): Vec[] {
  const [a, b] = samples(evaluator).map((s) => s.slice(0, 3).map(f));
  return [fix(a, true), fix(b.map((x, i) => f(x - a[i])), false)];
}

const MODIFICATORS: Record<string, [Bit, Write]> = {
  VelocityOverLife: [modulate(0), (o, m) => o.record(values(m.velocity, 3, m.scale))],
  Acceleration: [(m) => (m.worldSpace ? 3 : 2), (o, m) => { o.record(values(m.direction, 3)); o.record(values(m.scale, 1)); }],
  AlphaOverLife: [modulate(4), plain('alpha', 1)],
  ColorOverLife: [modulate(6), plain('color', 3)],
  RotationOverLife: [modulate(8), plain('rotation', 1)],
  RotationRateOverLife: [modulate(10), plain('rotationRate', 1)],
  SizeOverLife: [(m, mesh) => (mesh ? 18 : 12) + (m.modulate ? 1 : 0), (o, m, mesh) => o.record(values(m.size, mesh ? 3 : 2, m.scale))],
  Rotation3DOverLife: [modulate(14), plain('rotation', 3)],
  RotationRate3DOverLife: [() => 16, plain('rotationRate', 3)],
  TextureAnimation: [(m) => (m.animationMode === 'TAM_Speed' ? 20 : 21), (o, m) => { o.record(values(m.animationSpeed, 1)); o.u8(0); }],
  Target: [() => 22, (o, m) => { o.record(values(m.position, 3)); o.record(values(m.forceScale, 1)); o.record(values(m.killRadius, 1)); o.f32(m.maxForce); }],
  VelocityTurbulize: [() => 24, (o, m) => { o.record(values(m.timelifeLimit, 1)); o.record(values(m.scale, 3)); o.u8(m.worldSpace); }],
  AlphaOverEffect: [() => 25, () => {}],
  Collision: [() => 26, () => {}],
  AlphaByDistance: [() => 27, (o, m) => o.f32(m.nearBlendDistance.X, m.nearBlendDistance.Y, m.farBlendDistance.X, m.farBlendDistance.Y)],
  Noise: [() => 28, (o, m) => {
    for (const k of ['amplitude', 'offset', 'frequency']) o.record(values(m[k], 3));
    o.f32(m.changeRate.X, m.changeRate.Y, m.changeRate.Z); o.u8(m.worldSpaceOffset, m.applyToPosition);
  }],
  Force: [() => 30, (o, m) => { o.f32(m.pivot.X, m.pivot.Y, m.pivot.Z, f(m.radius * m.radius)); o.record(values(m.scale, 1)); o.record(values(m.damp, 3)); }],
  Orbit: [() => 31, (o, m) => {
    o.record(lowAndSpan(m.offset, (v) => v.map((x) => f(x * 0.5))));
    o.record(lowAndSpan(m.frequency, ([x, y, z]) => [f(x * TURN), f(y * TURN), f(z * -TURN)]));
    o.record(lowAndSpan(m.phase, ([x, y, z], low) => { const q = low ? QUARTER : 0; return [f(f(x * TURN) + q), f(y * TURN), f(f(z * -TURN) + q)]; }));
    o.u8(m.overridePosition);
  }],
  Drag: [() => 32, (o, m) => { o.f32(m.scale); o.record(values(m.dragCoefficient, 1)); }],
  SizeByDistance: [(_, mesh) => (mesh ? 34 : 33), (o, m) => {
    for (const side of ['near', 'far']) for (const k of ['RangeStart', 'RangeEnd', 'SizeMultiplier']) o.record(values(m[`${side}Distance${k}`], 1));
  }],
};

// Turns: particles drawn as meshes have them in 3D only, flat ones in 2D only. The other kind is left out.
const ONLY_MESH = new Set(['Rotation3D', 'RotationRate3D', 'Rotation3DOverLife', 'RotationRate3DOverLife']);
const ONLY_FLAT = new Set(['Rotation', 'RotationRate', 'RotationOverLife', 'RotationRateOverLife']);
/** Events live beside data, not in it. */
const NOT_IN_DATA = new Set(['CParticleEventGenerator', 'CParticleEventReceiverSpawn']);

/** The mask bits a module can have, by its type, for naming the bits of a mask. */
export function bitsOf(type: string): number[] {
  const [, group, name] = /^CParticle(Initializer|Modificator)(\w+)$/.exec(type) ?? [];
  const known = (group === 'Initializer' ? INITIALIZERS : group === 'Modificator' ? MODIFICATORS : {})[name];
  if (!known) return [];
  const out = new Set<number>();
  // Each bit function looks at a few settings: try them all ways.
  const flags = [0, 1];
  for (const mesh of [false, true]) for (const modulate of flags) for (const worldSpace of flags) for (const r of [{ $type: 'CEvaluatorFloatConst' }, { $type: 'CEvaluatorFloatRandomUniform' }]) for (const mode of ['TAM_Speed', 'TAM_LifeTime']) {
    const m: Json = { modulate, worldSpace, animationMode: mode };
    for (const k of ['alpha', 'color', 'lifeTime', 'position', 'rotation', 'rotationRate', 'size', 'velocity', 'scale']) m[k] = r;
    out.add(known[0](m, mesh));
  }
  return [...out];
}

/** Packs an emitter's modules. Throws, in words for the modder, on a module it does not know. */
export function packModules(emitter: Emitter): Packed {
  const mesh = emitter.vertexDrawerType === MESH;
  const parts: Record<'Initializer' | 'Modificator', [number, Json, Write][]> = { Initializer: [], Modificator: [] };
  for (const handle of emitter.modules) {
    const m = open(handle) as Json | null;
    if (!m || !m.isEnabled || NOT_IN_DATA.has(m.$type)) continue;
    const [, group, name] = /^CParticle(Initializer|Modificator)(\w+)$/.exec(m.$type) ?? [];
    const known = (group === 'Initializer' ? INITIALIZERS : group === 'Modificator' ? MODIFICATORS : {})[name];
    if (!known) throw new Error(`EDGEfx cannot pack this module yet: ${m.$type}.`);
    if ((mesh ? ONLY_FLAT : ONLY_MESH).has(name)) continue;
    parts[group as 'Initializer'].push([known[0](m, mesh), m, known[1]]);
  }
  const o = new Writer();
  const spans: Part[] = [];
  const write = (list: [number, Json, Write][]) => {
    let mask = 0n;
    for (const [bit, m, w] of list.sort((a, b) => a[0] - b[0])) {
      mask |= 1n << BigInt(bit);
      const from = o.length;
      o.records = [];
      w(o, m, mesh);
      spans.push({ type: m.$type, from, to: o.length, records: o.records });
    }
    return mask;
  };
  const initializerSetMask = write(parts.Initializer);
  const modifOffset = o.length;
  const modifierSetMask = write(parts.Modificator);
  return { data: o.buffer(), modifOffset, initializerSetMask, modifierSetMask, parts: spans };
}
