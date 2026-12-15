// EDGEfx's app in the game: plays an effect in front of V, for the Play button in VS Code (src/play.ts
// calls it through REDnode's editor channel). It has no window.
//
// An effect's handle has to be kept in the same script call that spawns it: the game lets go of it at
// once, and a handle that comes to REDnode by itself is gone before the next call, which leaves an
// effect nobody can stop. The game's own "play effect" operation does both. It plays at its owner's
// place, so an empty, invisible object at the spot owns it (docs/testing.md, "P-F play: ten effects").
import { readFileSync } from 'node:fs';
import { api, game, pkg, world } from 'rednode';

const VERSION = JSON.parse(readFileSync(`${pkg.dir}/rednode-app.json`, 'utf8')).version;
const EMPTY = 'base\\quest\\minor_quests\\mq061\\entities\\mq061_empty_entity.ent';
const NAME = 'edgefx';
const MOST = 40; // how often an effect that ends by itself starts again, when nobody stops it

let now = null; // { id, entity, op, timer, target } of what plays
let queue = Promise.resolve(); // one at a time: two quick presses must not leave an effect behind
const inTurn = (fn) => { const r = queue.then(fn, fn); queue = r.catch(() => {}); return r; };

const bits = (metres) => ({ Bits: Math.round(metres * 131072) }); // the game's fixed point
const number = (v, low, high, or) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : or);

async function start(one) {
  await one.op.Execute(one.entity); // it stops its own one before
  if (!one.target) return;
  const fx = await one.op.GetFxInstance(NAME);
  await fx?.UpdateTargetPosition({ x: bits(one.target[0]), y: bits(one.target[1]), z: bits(one.target[2]) });
}

async function end() {
  const one = now;
  now = null;
  if (!one) return false;
  clearInterval(one.timer);
  // An effect that has ended has no handle, and a loaded save took everything with it.
  await one.op?.GetFxInstance(NAME).then((fx) => fx?.Kill()).catch(() => {});
  await world.remove(one.id).catch(() => {});
  return true;
}

/**
 * The app's version.
 * @returns {object} The version.
 */
export function hello() {
  return { version: VERSION };
}

/**
 * Plays an effect in front of V, in place of the one before.
 * @param {object} request The effect's game path, how many metres ahead of V and above V's feet, how far up a beam points, and after how many seconds one that ends starts again.
 * @returns {object} What plays.
 */
export function play(request) {
  return inTurn(async () => {
    const path = request?.path;
    if (typeof path !== 'string' || !/^[^<>:"|?*\r\n]+\.effect$/i.test(path)) throw new Error('play needs the game path of an .effect file');
    const ahead = number(request.ahead, 0, 60, 4);
    const up = number(request.up, -5, 30, 1);
    await end();
    const v = await api.GetPlayer(game.instance);
    if (!v) throw new Error('Load a save first: effects play in front of V');
    const p = await v.GetWorldPosition();
    const f = await v.GetWorldForward();
    const l = Math.hypot(f.X, f.Y) || 1;
    const at = [p.X + (f.X / l) * ahead, p.Y + (f.Y / l) * ahead, p.Z + up];
    const { id } = await world.spawn({ template: EMPTY, position: { x: at[0], y: at[1], z: at[2] }, yaw: (Math.atan2(f.Y, f.X) * 180) / Math.PI - 90, ground: false });
    const one = { id, target: request.target ? [at[0], at[1], at[2] + number(request.target, -50, 50, 2)] : null };
    now = one;
    try {
      one.entity = await world.entity(id);
      if (!one.entity) throw new Error('The game did not make the object the effect plays from');
      one.op = await api.$new('PlayEffectDeviceOperation', { VFXs: [{ vfxName: NAME, vfxResource: { effect: path }, size: 1, operationType: 'START' }] });
      await start(one);
    } catch (err) {
      await end();
      throw err;
    }
    const again = request.again ? number(request.again, 1, 120, 5) : 0;
    let left = MOST;
    if (again) one.timer = setInterval(() => { if (now !== one || left-- <= 0) clearInterval(one.timer); else start(one).catch(() => clearInterval(one.timer)); }, again * 1000);
    console.log(`Playing ${path}${again ? `, again every ${again} s` : ''}`);
    return { playing: path };
  });
}

/**
 * Stops what plays.
 * @returns {object} Whether anything played.
 */
export function stop() {
  return inTurn(async () => ({ stopped: await end() }));
}
