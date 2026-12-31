// The shapes Shatter breaks: plain ones made here, or the triangles of a GLB. Every shape is triangles in the game's axes
// (z up, metres), centred on 0 and fitted to a size. No VS Code imports.

export type V3 = [number, number, number];
export interface Tri { p: [V3, V3, V3] }

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1));

/** The plain shapes, by id, with what the Create view calls them. */
export const SHAPES = [
  { id: 'sphere20', label: 'Sphere, 20 pieces' },
  { id: 'sphere80', label: 'Sphere, 80 pieces' },
  { id: 'cube', label: 'Cube, 12 pieces' },
  { id: 'plane', label: 'Plane, 32 pieces' },
] as const;
export type ShapeId = (typeof SHAPES)[number]['id'];

/** An icosphere of radius 1: 20 triangles, four times as many for each level. */
export function icosphere(levels: number): Tri[] {
  const t = (1 + Math.sqrt(5)) / 2;
  const v: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(unit);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let l = 0; l < levels; l++) {
    const mid = new Map<string, number>();
    const m = (a: number, b: number) => {
      const k = a < b ? `${a},${b}` : `${b},${a}`;
      if (!mid.has(k)) { v.push(unit(mul(add(v[a], v[b]), 0.5))); mid.set(k, v.length - 1); }
      return mid.get(k)!;
    };
    f = f.flatMap(([a, b, c]) => { const [ab, bc, ca] = [m(a, b), m(b, c), m(c, a)]; return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
  }
  return f.map((tri) => ({ p: tri.map((i) => v[i]) as [V3, V3, V3] }));
}

/** A cube of side 2: each face two triangles, turned outwards. */
export function cube(): Tri[] {
  const out: Tri[] = [];
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    const [u, w] = [(axis + 1) % 3, (axis + 2) % 3];
    const at = (a: number, b: number): V3 => { const p: V3 = [0, 0, 0]; p[axis] = s; p[u] = a; p[w] = b; return p; };
    const [c00, c10, c11, c01] = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
    out.push(...(s > 0 ? [{ p: [c00, c10, c11] }, { p: [c00, c11, c01] }] : [{ p: [c00, c11, c10] }, { p: [c00, c01, c11] }]) as Tri[]);
  }
  return out;
}

/** A square plane of side 2, upright and facing along y, in cells × cells squares of two triangles each. */
export function plane(cells = 4): Tri[] {
  const out: Tri[] = [];
  const at = (i: number, j: number): V3 => [-1 + (2 * i) / cells, 0, -1 + (2 * j) / cells];
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) out.push({ p: [at(i, j), at(i + 1, j), at(i + 1, j + 1)] }, { p: [at(i, j), at(i + 1, j + 1), at(i, j + 1)] });
  return out;
}

export function plainShape(id: ShapeId): Tri[] {
  if (id === 'sphere20') return icosphere(0);
  if (id === 'sphere80') return icosphere(1);
  if (id === 'cube') return cube();
  return plane(4);
}

/** The triangles centred on 0 and made `metres` across at their widest. Throws for a shape with no size. */
export function fit(tris: Tri[], metres: number): Tri[] {
  if (!tris.length) throw new Error('The shape has no triangles.');
  const all = tris.flatMap((t) => t.p);
  const lo = [0, 1, 2].map((k) => Math.min(...all.map((p) => p[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...all.map((p) => p[k])));
  const wide = Math.max(...[0, 1, 2].map((k) => hi[k] - lo[k]));
  if (!(wide > 0)) throw new Error('The shape has no size.');
  const centre: V3 = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2) as V3;
  const k = metres / wide;
  return tris.map((t) => ({ p: t.p.map((p) => mul(add(p, mul(centre, -1)), k)) as [V3, V3, V3] }));
}

// ---- GLB ----------------------------------------------------------------------------------------------------------

type Mat = number[]; // 4 × 4, column by column, as glTF has it

const IDENTITY: Mat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const times = (a: Mat, b: Mat): Mat => Array.from({ length: 16 }, (_, i) => { const [c, r] = [Math.floor(i / 4), i % 4]; let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; return s; });
function trs(n: any): Mat {
  if (Array.isArray(n.matrix) && n.matrix.length === 16) return n.matrix;
  const [tx, ty, tz] = n.translation ?? [0, 0, 0];
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale ?? [1, 1, 1];
  const r = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  return [r[0] * sx, r[1] * sx, r[2] * sx, 0, r[3] * sy, r[4] * sy, r[5] * sy, 0, r[6] * sz, r[7] * sz, r[8] * sz, 0, tx, ty, tz, 1];
}
const apply = (m: Mat, [x, y, z]: V3): V3 => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

/**
 * The triangles of a GLB, every mesh of its scene with its node's place, in the game's axes: glTF's y is up, so a
 * point (x, y, z) there is (x, -z, y) here. Only triangle lists are read; points and lines are left out.
 */
export function readGlb(bytes: Uint8Array): Tri[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw new Error('It is not a GLB file. Save the model as binary glTF (.glb).');
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
  const binAt = 20 + jsonLength + 8;
  const bin = bytes.subarray(binAt, binAt + (binAt <= bytes.byteLength ? view.getUint32(20 + jsonLength, true) : 0));
  const read = (index: number): number[][] => {
    const a = json.accessors?.[index];
    if (!a || a.bufferView === undefined) throw new Error('The GLB has a part EDGEfx cannot read (sparse or without data).');
    const bv = json.bufferViews[a.bufferView];
    if ((bv.buffer ?? 0) !== 0) throw new Error('The GLB keeps its data in another file. Save it as one .glb.');
    const n = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 } as Record<string, number>)[a.type];
    const size = ({ 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 } as Record<number, number>)[a.componentType];
    if (!n || !size) throw new Error('The GLB has numbers of a kind EDGEfx cannot read.');
    const stride = bv.byteStride || n * size;
    const at = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    const get = (o: number) => (a.componentType === 5126 ? dv.getFloat32(o, true) : a.componentType === 5125 ? dv.getUint32(o, true) : a.componentType === 5123 ? dv.getUint16(o, true) : a.componentType === 5121 ? dv.getUint8(o) : a.componentType === 5122 ? dv.getInt16(o, true) : dv.getInt8(o));
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, j) => get(at + i * stride + j * size)));
  };
  const out: Tri[] = [];
  const visit = (index: number, parent: Mat) => {
    const node = json.nodes?.[index];
    if (!node) return;
    const m = times(parent, trs(node));
    for (const prim of node.mesh !== undefined ? json.meshes?.[node.mesh]?.primitives ?? [] : []) {
      if ((prim.mode ?? 4) !== 4 || prim.attributes?.POSITION === undefined) continue;
      const pos = read(prim.attributes.POSITION).map((p) => { const [x, y, z] = apply(m, p as V3); return [x, -z, y] as V3; });
      const idx = prim.indices !== undefined ? read(prim.indices).map((x) => x[0]) : pos.map((_, i) => i);
      for (let i = 0; i + 2 < idx.length; i += 3) out.push({ p: [pos[idx[i]], pos[idx[i + 1]], pos[idx[i + 2]]] });
    }
    for (const c of node.children ?? []) visit(c, m);
  };
  const scene = json.scenes?.[json.scene ?? 0];
  const children = new Set<number>((json.nodes ?? []).flatMap((n: any) => n.children ?? []));
  const roots: number[] = scene?.nodes ?? (json.nodes ?? []).map((_: unknown, i: number) => i).filter((i: number) => !children.has(i));
  for (const n of roots) visit(n, IDENTITY);
  if (!out.length) throw new Error('The GLB has no triangles.');
  return out;
}
