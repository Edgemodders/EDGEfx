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
let app: { hello(): { version: string }; play(r: unknown): Promise<unknown>; stop(): Promise<{ stopped: boolean }> };

// What REDnode's `rednode` package gives, as far as the app uses it.
const rednode = {
  game: { instance: {} },
  pkg: { dir: path.resolve('rednode') },
  world: {
    spawn: async (o: any) => { const id = `object ${++state.spawned}`; said.push(`${id} at ${[o.position.x, o.position.y, o.position.z].map((n: number) => n.toFixed(1))} turned ${Math.round(o.yaw)}`); return { id }; },
    entity: async (id: string) => (state.entity ? { id } : null),
    remove: async (id: string) => { said.push(`remove ${id}`); },
  },
  api: {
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
  fs.writeFileSync(path.join(dir, 'node_modules', 'rednode', 'index.js'), 'export const { api, game, pkg, world } = globalThis.edgefxStandIn;');
  fs.copyFileSync('rednode/service.mjs', path.join(dir, 'service.mjs'));
  app = await import(pathToFileURL(path.join(dir, 'service.mjs')).href);
});
beforeEach(async () => { await app?.stop(); said.length = 0; Object.assign(state, { player: true, entity: true, spawned: 0 }); });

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
