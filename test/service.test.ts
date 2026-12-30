// EDGEfx's app in the game (rednode/service.mjs), with stand-ins for REDnode and the game: what it
// asks the game for, in which order, and that nothing is left playing.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { before, beforeEach, test } from 'node:test';
import { pathToFileURL } from 'node:url';

const said: string[] = [];
const state = { player: true, entity: true, spawned: 0 };
let app: { hello(): { version: string }; play(r: unknown): Promise<any>; stop(): Promise<{ stopped: boolean }>; swap(f: unknown): Promise<any> };
const look = { ahead: { X: -1, Y: 0, Z: 0 } as any, hit: true as boolean, swap: { reloaded: ['x'], failed: [] as string[] } };

// What REDnode's `rednode` package gives, as far as the app uses it.
const rednode = {
  game: { instance: {} },
  pkg: { dir: path.resolve('rednode') },
  world: {
    spawn: async (o: any) => { const id = `object ${++state.spawned}`; said.push(`${id} at ${[o.position.x, o.position.y, o.position.z].map((n: number) => n.toFixed(1))} turned ${Math.round(o.yaw)}`); return { id }; },
    entity: async (id: string) => (state.entity ? { id } : null),
    remove: async (id: string) => { said.push(`remove ${id}`); },
    ray: async (from: any, to: any) => { said.push(`look from ${[from.x, from.y, from.z].map((n: number) => n.toFixed(1))} to ${[to.x, to.y, to.z].map((n: number) => n.toFixed(1))}`); return look.hit ? { point: { x: 4, y: 20, z: 6.6 }, distance: 6, group: 'Static' } : null; },
  },
  archives: { reload: async (files: string[]) => { said.push(`swap ${files.join()}`); return { ...look.swap, ms: 140 }; } },
  api: {
    // The camera at 10, 20, 6.6 looks along -X, and up when asked.
    GameInstance: { GetCameraSystem: async () => ({ GetActiveCameraWorldTransform: async () => ({ result: true, out: { transform: { position: { X: 10, Y: 20, Z: 6.6 }, orientation: { i: 0, j: 0, k: Math.SQRT1_2, r: Math.SQRT1_2 } } } }), GetActiveCameraForward: async () => look.ahead }) },
    $out: { $out: true },
    GetPlayer: async () => (state.player ? { GetWorldPosition: async () => ({ X: 10, Y: 20, Z: 5 }), GetWorldForward: async () => ({ X: 0, Y: 1, Z: 0 }) } : null),
    $new: async (type: string, props: any) => {
      const [{ vfxResource, operationType }] = props.VFXs;
      let fx: any = null;
      return {
        Execute: async (owner: { id: string }) => { said.push(`${type} ${operationType} ${vfxResource.effect} on ${owner.id}`); fx = { Kill: async () => { said.push(`kill ${vfxResource.effect}`); fx = null; }, UpdateTargetPosition: async (p: any) => said.push(`point at ${[p.x, p.y, p.z].map((v) => v.Bits / 131072)}`) }; },
        GetFxInstance: async () => fx,
      };
    },
  },
};

before(async () => {
  (globalThis as any).edgefxStandIn = rednode;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-app-'));
  fs.mkdirSync(path.join(dir, 'node_modules', 'rednode'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'node_modules', 'rednode', 'package.json'), '{"name":"rednode","type":"module","main":"index.js"}');
  fs.writeFileSync(path.join(dir, 'node_modules', 'rednode', 'index.js'), 'export const { api, archives, game, pkg, world } = globalThis.edgefxStandIn;');
  fs.copyFileSync('rednode/service.mjs', path.join(dir, 'service.mjs'));
  app = await import(pathToFileURL(path.join(dir, 'service.mjs')).href);
});
beforeEach(async () => { await app?.stop(); said.length = 0; Object.assign(look, { ahead: { X: -1, Y: 0, Z: 0 }, hit: true, swap: { reloaded: ['x'], failed: [] } }); Object.assign(state, { player: true, entity: true, spawned: 0 }); });

test('an effect plays from an object of its own in front of V, and stops with it', async () => {
  await app.play({ path: 'a\\b.effect', ahead: 4, up: 1 });
  assert.deepEqual(said, ['object 1 at 10.0,24.0,6.0 turned 0', 'PlayEffectDeviceOperation START a\\b.effect on object 1']);
  assert.deepEqual(await app.stop(), { stopped: true });
  assert.deepEqual(said.slice(2), ['kill a\\b.effect', 'remove object 1']);
  assert.deepEqual(await app.stop(), { stopped: false });
});

test('a beam is pointed', async () => {
  await app.play({ path: 'beam.effect', ahead: 0, up: 1, target: 2 });
  assert.equal(said.at(-1), 'point at 10,20,8');
});

test('two quick presses leave one effect, the last', async () => {
  await Promise.all([app.play({ path: 'one.effect' }), app.play({ path: 'two.effect' })]);
  assert.deepEqual(said.filter((s) => /kill|remove/.test(s)), ['kill one.effect', 'remove object 1']);
  await app.stop();
  assert.ok(said.includes('kill two.effect') && said.includes('remove object 2'));
});

test('one that ends starts again, until it is stopped', async () => {
  await app.play({ path: 'burst.effect', again: 1 });
  await new Promise((r) => setTimeout(r, 1200));
  const plays = () => said.filter((s) => s.startsWith('PlayEffect')).length;
  assert.equal(plays(), 2);
  await app.stop();
  await new Promise((r) => setTimeout(r, 1100));
  assert.equal(plays(), 2);
});

test('what cannot be played is refused in words, and leaves nothing behind', async () => {
  await assert.rejects(app.play({ path: 'a.mesh' }), /game path of an \.effect/);
  state.player = false;
  await assert.rejects(app.play({ path: 'a.effect' }), /Load a save first/);
  state.player = true;
  state.entity = false;
  await assert.rejects(app.play({ path: 'a.effect' }), /did not make the object/);
  assert.equal(said.at(-1), 'remove object 1');
});

test('it says the version of its manifest', () => {
  assert.equal(app.hello().version, JSON.parse(fs.readFileSync('rednode/rednode-app.json', 'utf8')).version);
});

test('where V looks: on the wall a line from the camera meets, just off it; or as far as a look reaches', async () => {
  const r = await app.play({ path: 'wall.effect', where: 'look' });
  assert.equal(said[0], 'look from 10.0,20.0,6.6 to -30.0,20.0,6.6');
  assert.match(said[1], /^object 1 at 4\.[01],20\.0,6\.6 turned 0$/); // 5 cm off the wall at x 4
  assert.deepEqual([r.onSurface, r.metres, r.pitch], [true, 5.95, 0]);
  look.hit = false;
  assert.equal((await app.play({ path: 'air.effect', where: 'look' })).onSurface, false);
  assert.match(said.find((s) => s.startsWith('object 2'))!, /^object 2 at -30\.0,20\.0,6\.6/);
  // Up at a wall, 30 degrees: it goes up there, not to the ground.
  Object.assign(look, { hit: true, ahead: { X: -Math.cos(Math.PI / 6), Y: 0, Z: 0.5 } });
  const up = await app.play({ path: 'high.effect', where: 'look' });
  assert.equal(up.pitch, 30);
  assert.ok(Math.abs(up.at[2] - (6.6 + 5.95 / 2)) < 1e-6);
  look.ahead = {};
  await assert.rejects(app.play({ path: 'a.effect', where: 'look' }), /where the camera looks/);
});

test('swap puts an archive in the game, after taking what plays away, and says when the game refuses it', async () => {
  await app.play({ path: 'a.effect' });
  assert.deepEqual(await app.swap('C:\\try\\edgefx_try.archive'), { swapped: ['x'], ms: 140 });
  assert.deepEqual(said.slice(-3), ['kill a.effect', 'remove object 1', 'swap C:\\try\\edgefx_try.archive']);
  await assert.rejects(app.swap('C:\\a.mesh'), /only EDGEfx's own edgefx_try\.archive/);
  // An assistant may call swap (since 0.2.3): it takes no archive but EDGEfx's own, so no mod's file is touched.
  await assert.rejects(app.swap('C:\\mods\\someone_else.archive'), /only EDGEfx's own edgefx_try\.archive/);
  await assert.rejects(app.swap('C:\\mods\\not_edgefx_try.archive'), /only EDGEfx's own/);
  look.swap = { reloaded: [], failed: ['locked'] };
  await assert.rejects(app.swap('C:\\other\\edgefx_try.archive'), /did not take the archive/);
});
