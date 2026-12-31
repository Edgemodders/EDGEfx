// A shape's pieces: each triangle a piece of its own, around its own centre, and the GLB REDbridge's import makes its
// mesh of. Found in the game (docs/testing.md, "3D effects, the probe", 2026-12-30): a particle draws a mesh only when
// its GLB gives a vertex colour, since the import writes none as zeros (alpha 0), so every corner here is white. No VS
// Code imports.
import type { Tri, V3 } from './shape.ts';

export interface Piece {
  /** Its centre in the effect, metres, the game's axes. */
  centre: V3;
  /** Its corners around its centre. */
  corners: [V3, V3, V3];
}

/** The most pieces Shatter makes. Each is an emitter; the game has been seen to play 20 (in two systems of 10). */
export const MOST_PIECES = 90;

export function piecesOf(tris: Tri[]): Piece[] {
  if (tris.length > MOST_PIECES) throw new Error(`The shape has ${tris.length} triangles, and Shatter breaks up to ${MOST_PIECES}. Use a simpler shape (in Blender: Decimate), or one of the plain ones.`);
  return tris.map(({ p }) => {
    const centre: V3 = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3) as V3;
    return { centre, corners: p.map((q) => [q[0] - centre[0], q[1] - centre[1], q[2] - centre[2]]) as [V3, V3, V3] };
  });
}

/** The GLB's axes from the game's: REDbridge's import keeps x, puts the GLB's y on the game's z and its -z on the game's y (measured 2026-12-29). */
const toGlb = ([x, y, z]: V3): V3 => [x, z, -y];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Each piece carries the whole picture: the tip at its top, the base along its bottom. */
const UV: [number, number][] = [[0, 1], [1, 1], [0.5, 0]];

/** One piece's GLB: its triangle on both sides, with normals, tangents, one UV set and a white vertex colour. */
export function pieceGlb(piece: Piece): Uint8Array {
  const q = piece.corners.map(toGlb) as [V3, V3, V3];
  const faces: { p: V3[]; uv: [number, number][] }[] = [{ p: q, uv: UV }, { p: [q[0], q[2], q[1]], uv: [UV[0], UV[2], UV[1]] }];
  const pos: number[] = [], nrm: number[] = [], tan: number[] = [], uv: number[] = [], col: number[] = [];
  for (const f of faces) {
    const [e1, e2] = [sub(f.p[1], f.p[0]), sub(f.p[2], f.p[0])];
    const n = norm(cross(e1, e2));
    const [du1, dv1, du2, dv2] = [f.uv[1][0] - f.uv[0][0], f.uv[1][1] - f.uv[0][1], f.uv[2][0] - f.uv[0][0], f.uv[2][1] - f.uv[0][1]];
    const r = du1 * dv2 - du2 * dv1 || 1;
    const t = norm([(e1[0] * dv2 - e2[0] * dv1) / r, (e1[1] * dv2 - e2[1] * dv1) / r, (e1[2] * dv2 - e2[2] * dv1) / r]);
    for (let i = 0; i < 3; i++) { pos.push(...f.p[i]); nrm.push(...n); tan.push(...t, 1); uv.push(...f.uv[i]); col.push(1, 1, 1, 1); }
  }
  const count = 6;
  const parts: Uint8Array[] = [];
  const views: object[] = [], accessors: object[] = [];
  let offset = 0;
  const add = (data: Uint8Array, accessor: object) => {
    views.push({ buffer: 0, byteOffset: offset, byteLength: data.byteLength });
    parts.push(data);
    offset += data.byteLength;
    const pad = (4 - (offset % 4)) % 4;
    if (pad) { parts.push(new Uint8Array(pad)); offset += pad; }
    accessors.push({ bufferView: views.length - 1, ...accessor });
    return accessors.length - 1;
  };
  const floats = (a: number[]) => new Uint8Array(new Float32Array(a).buffer);
  const lo = [0, 1, 2].map((k) => Math.min(...pos.filter((_, i) => i % 3 === k)));
  const hi = [0, 1, 2].map((k) => Math.max(...pos.filter((_, i) => i % 3 === k)));
  const attributes = {
    POSITION: add(floats(pos), { componentType: 5126, count, type: 'VEC3', min: lo, max: hi }),
    NORMAL: add(floats(nrm), { componentType: 5126, count, type: 'VEC3' }),
    TANGENT: add(floats(tan), { componentType: 5126, count, type: 'VEC4' }),
    TEXCOORD_0: add(floats(uv), { componentType: 5126, count, type: 'VEC2' }),
    COLOR_0: add(floats(col), { componentType: 5126, count, type: 'VEC4' }),
  };
  const indices = add(new Uint8Array(new Uint16Array([0, 1, 2, 3, 4, 5]).buffer), { componentType: 5123, count, type: 'SCALAR' });
  const bin = new Uint8Array(offset);
  let at = 0;
  for (const p of parts) { bin.set(p, at); at += p.byteLength; }
  const json = { asset: { version: '2.0', generator: 'EDGEfx' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'piece', mesh: 0 }], meshes: [{ name: 'piece', primitives: [{ attributes, indices, material: 0 }] }], materials: [{ name: 'Default' }], accessors, bufferViews: views, buffers: [{ byteLength: bin.byteLength }] };
  let text = new TextEncoder().encode(JSON.stringify(json));
  if (text.byteLength % 4) { const padded = new Uint8Array(text.byteLength + ((4 - (text.byteLength % 4)) % 4)).fill(0x20); padded.set(text); text = padded; }
  const out = new Uint8Array(12 + 8 + text.byteLength + 8 + bin.byteLength);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.byteLength, true);
  dv.setUint32(12, text.byteLength, true); dv.setUint32(16, 0x4e4f534a, true); out.set(text, 20);
  const b = 20 + text.byteLength;
  dv.setUint32(b, bin.byteLength, true); dv.setUint32(b + 4, 0x004e4942, true); out.set(bin, b + 8);
  return out;
}
