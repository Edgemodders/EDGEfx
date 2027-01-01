// Shatter (src/shatter/): the shapes, their pieces and GLBs, the motions, and the build's split into particle systems.
// Every value is made up; the build against the game's own files is checked by the probe's tools/check-shatter-core.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PER_SYSTEM, buildShatter, scrapsFor } from '../src/shatter/build.ts';
import { modules, startsOf } from '../src/shatter/motion.ts';
import { MOST_PIECES, pieceGlb, piecesOf } from '../src/shatter/pieces.ts';
import { cube, fit, icosphere, plainShape, plane, readGlb } from '../src/shatter/shape.ts';
import { particleSystems } from '../src/particles/effect.ts';
import { handles } from '../src/particles/renderData.ts';
import { carryTextures, picturesBeside } from '../src/work/ownPicture.ts';
import { piecePath } from '../src/work/shatterIt.ts';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

test("a shattered effect's piece meshes go along with it, renamed for its new path, and are removed with it", () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-shatter-'));
  try {
    const [from, to] = [path.join(T, 'from'), path.join(T, 'to')];
    const was = 'edgefx\\burst.effect';
    const meshes = [1, 2].map((n) => piecePath(was, n));
    assert.deepEqual(meshes, ['edgefx\\burst_piece01.mesh', 'edgefx\\burst_piece02.mesh']);
    for (const m of [...meshes, 'edgefx\\burst_picture.xbm']) { const f = path.join(from, ...m.split('\\')); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, m); }
    const ref = (p: string) => ({ DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: p }, Flags: 'Default' });
    const json: any = { Data: { RootChunk: { a: ref(meshes[1]), b: ref(meshes[0]), c: ref('edgefx\\burst_picture.xbm'), d: ref('base\\fx\\meshes\\fx_curved_plane.mesh') } } };
    carryTextures(json, from, 'mymod\\fx\\boom.effect', to);
    // Named in the order the effect names them; the game's own mesh is left as it is.
    assert.equal(json.Data.RootChunk.a.DepotPath.$value, 'mymod\\fx\\boom_piece01.mesh');
    assert.equal(json.Data.RootChunk.b.DepotPath.$value, 'mymod\\fx\\boom_piece02.mesh');
    assert.equal(json.Data.RootChunk.c.DepotPath.$value, 'mymod\\fx\\boom_picture.xbm');
    assert.equal(json.Data.RootChunk.d.DepotPath.$value, 'base\\fx\\meshes\\fx_curved_plane.mesh');
    assert.equal(fs.readFileSync(path.join(to, 'mymod', 'fx', 'boom_piece01.mesh'), 'utf8'), meshes[1]);
    const effect = path.join(from, 'edgefx', 'burst.effect');
    fs.writeFileSync(effect, '');
    assert.deepEqual(picturesBeside(effect).map((f) => path.basename(f)).sort(), ['burst_picture.xbm', 'burst_piece01.mesh', 'burst_piece02.mesh']);
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
});

test('the plain shapes have the pieces their names say', () => {
  assert.equal(icosphere(0).length, 20);
  assert.equal(icosphere(1).length, 80);
  assert.equal(cube().length, 12);
  assert.equal(plane(4).length, 32);
  for (const id of ['sphere20', 'sphere80', 'cube', 'plane'] as const) assert.ok(plainShape(id).length <= MOST_PIECES);
});

test('a shape is fitted: centred on 0, as wide as asked at its widest', () => {
  const tris = fit(cube().map((t) => ({ p: t.p.map(([x, y, z]) => [x * 3 + 10, y + 5, z]) as typeof t.p })), 1.5);
  const all = tris.flatMap((t) => t.p);
  const span = [0, 1, 2].map((k) => Math.max(...all.map((p) => p[k])) - Math.min(...all.map((p) => p[k])));
  assert.ok(Math.abs(Math.max(...span) - 1.5) < 1e-9);
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(Math.max(...all.map((p) => p[k])) + Math.min(...all.map((p) => p[k]))) < 1e-9);
  assert.throws(() => fit([], 1), /no triangles/);
});

test('each piece sits around its own centre, and too many are refused in words', () => {
  const pieces = piecesOf(fit(icosphere(0), 1));
  for (const p of pieces) for (let k = 0; k < 3; k++) assert.ok(Math.abs(p.corners.reduce((s, c) => s + c[k], 0)) < 1e-9);
  assert.throws(() => piecesOf(icosphere(2)), /320 triangles, and Shatter breaks up to 90/);
});

test("a piece's GLB has a white vertex colour, and reads back as its two sides in the game's axes", () => {
  const [piece] = piecesOf(fit(icosphere(0), 1));
  const glb = pieceGlb(piece);
  const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + new DataView(glb.buffer).getUint32(12, true))));
  assert.deepEqual(Object.keys(json.meshes[0].primitives[0].attributes).sort(), ['COLOR_0', 'NORMAL', 'POSITION', 'TANGENT', 'TEXCOORD_0']);
  const back = readGlb(glb);
  assert.equal(back.length, 2);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(back[0].p[i][k] - piece.corners[i][k]) < 1e-6);
});

test("a GLB's nodes are placed: a child moved by its parent", () => {
  const [piece] = piecesOf(fit(cube(), 2));
  const glb = pieceGlb(piece);
  const head = new DataView(glb.buffer);
  const jl = head.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jl)));
  json.nodes = [{ name: 'parent', translation: [0, 5, 0], children: [1] }, { name: 'piece', mesh: 0 }];
  json.scenes = [{ nodes: [0] }];
  let text = new TextEncoder().encode(JSON.stringify(json));
  text = Uint8Array.from([...text, ...new Array((4 - (text.length % 4)) % 4).fill(0x20)]);
  const bin = glb.subarray(20 + jl);
  const out = new Uint8Array(20 + text.length + bin.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, text.length, true); dv.setUint32(16, 0x4e4f534a, true);
  out.set(text, 20); out.set(bin, 20 + text.length);
  const back = readGlb(out);
  // glTF's y is the game's z: the parent lifts it 5 m.
  assert.ok(Math.abs(back[0].p[0][2] - (piece.corners[0][2] + 5)) < 1e-6);
  assert.throws(() => readGlb(new Uint8Array(40)), /not a GLB/);
});

test('a burst pushes every piece outwards and spins it; a fall drops with collision; strength is bounded', () => {
  const pieces = piecesOf(fit(icosphere(0), 1));
  const { starts, physics } = startsOf(pieces, 'burst', 3);
  for (const [i, s] of starts.entries()) {
    const out = s.v[0] * pieces[i].centre[0] + s.v[1] * pieces[i].centre[1] + s.v[2] * (pieces[i].centre[2] + 0.2);
    assert.ok(out > 0, `piece ${i} flies out`);
    assert.ok(Math.hypot(...s.spin) > 0);
  }
  assert.deepEqual(physics, { drag: 1.2 });
  assert.deepEqual(startsOf(pieces, 'fall', 3).physics, { gravity: 9.8, collide: true });
  assert.throws(() => startsOf(pieces, 'burst', 0), /Strength/);
});

test("a piece's modules are the scrap's count: six that start it and five over its life, with fresh handles", () => {
  let n = 100;
  const id = () => String(n++);
  for (const physics of [{ drag: 1.2 }, { gravity: 9.8, collide: true }]) {
    const m = modules({ at: [0, 0, 1], v: [0, 0, 3], spin: [1, 0, 0] }, physics, 4, id);
    assert.equal(m.filter((x: any) => x.Data.$type.startsWith('CParticleInitializer')).length, 6);
    assert.equal(m.filter((x: any) => x.Data.$type.startsWith('CParticleModificator')).length, 5);
  }
  // A fall's pieces stop turning once down; a burst's turn all their life.
  const spinAtEnd = (physics: object) => (modules({ at: [0, 0, 0], v: [0, 0, 0], spin: [2, 0, 0] }, physics, 4, id).find((x: any) => x.Data.$type.endsWith('RotationRate3DOverLife')) as any).Data.rotationRate.Data.curves.Elements.at(-1).Value.X;
  assert.equal(spinAtEnd({ gravity: 9.8, collide: true }), 0);
  assert.equal(spinAtEnd({ drag: 1.2 }), 2);
  const ids = [...JSON.stringify(modules({ at: [0, 0, 0], v: [0, 0, 0], spin: [0, 0, 0] }, {}, 1, id)).matchAll(/"HandleId":"(\d+)"/g)].map((x) => x[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test(`the build refuses a piece without its mesh, and puts at most ${PER_SYSTEM} pieces in a particle system`, () => {
  assert.throws(() => buildShatter({}, {}, 'edgefx\\x.effect', [{ at: [0, 0, 0], v: [0, 0, 0], spin: [0, 0, 0] }], {}, { meshes: [], sheet: { path: 'x.xbm', columns: 1, rows: 1 }, life: 4 }), /Each piece needs its mesh/);
  // The split, on a stand-in for the game's scraps.
  for (const [count, want] of [[32, [15, 15, 2]], [15, [15]], [20, [15, 5]], [1, [1]]] as const) {
    const file = scrapsFor(standIn('paper-2'), 'edgefx\\x.effect', count);
    const r = handles(file);
    assert.deepEqual(particleSystems(file, r).map(({ system }) => system.emitters.length), want);
    const ids = [...JSON.stringify(file).matchAll(/"HandleId":"(\d+)"/g)].map((x) => x[1]);
    assert.equal(new Set(ids).size, ids.length, 'every handle once');
    assert.ok(file.Data.RootChunk.events.map(r).filter((x: any) => x?.$type === 'effectTrackItemParticles').every((x: any) => x.timeBegin === 0), 'every system from the start');
  }
  assert.throws(() => scrapsFor(standIn('something else'), 'edgefx\\x.effect', 2), /paper-2/);
});

/** A small effect of one particle system with one mesh emitter named `name`, on the fire material. */
function standIn(name: string): any {
  const path = (p: string) => ({ DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: p }, Flags: 'Default' });
  return { Data: {
    RootChunk: { $type: 'worldEffect', length: 2, effectLoops: [], events: [{ HandleId: '0', Data: { $type: 'effectTrackItemParticles', timeBegin: 0, timeDuration: 2, ruid: '1', particleSystem: path('game\\s.particle') } }], trackRoot: { HandleId: '1', Data: { $type: 'effectTrackGroup', tracks: [{ HandleId: '2', Data: { $type: 'effectTrack', items: [{ HandleRefId: '0' }] } }] } } },
    EmbeddedFiles: [{ FileName: { $type: 'ResourcePath', $storage: 'string', $value: 'game\\s.particle' }, Content: { $type: 'CParticleSystem', emitters: [{ HandleId: '10', Data: {
      $type: 'CParticleEmitter', editorName: name, emitterLoops: 1, maxParticles: 5, initialParticleCount: 0, modules: [],
      particleDrawer: { HandleId: '11', Data: { $type: 'CParticleDrawerMesh', meshes: [path('game\\m.mesh')] } },
      localMaterialInstance: { HandleId: '12', Data: { $type: 'CMaterialInstance', baseMaterial: path('game\\fire.mt'), values: [{ $type: 'rRef:ITexture', FireScatterAlpha: path('game\\f.xbm') }, { $type: 'Float', Temperature: 35 }] } },
      lods: [{ birthRate: { HandleId: '13', Data: { $type: 'CEvaluatorFloatConst', value: 2 } }, burstList: [], emitterDelaySettings: { emitterDelay: 0 }, emitterDurationSettings: { emitterDuration: 1 } }],
    } }] } }],
  } };
}
