// EDGEfx's app in the game: plays an effect in front of V, for the Play button in VS Code (src/play.ts
// calls it through REDnode's editor channel). It has no window.
//
// An effect's handle has to be kept in the same script call that spawns it: the game lets go of it at
// once, and a handle that comes to REDnode by itself is gone before the next call, which leaves an
// effect nobody can stop. The game's own "play effect" operation does both. It plays at its owner's
// place, so an empty, invisible object at the spot owns it (docs/testing.md, "P-F play: ten effects").
//
// A copy of the modder's own is in no archive of the game's, so EDGEfx packs it into an archive of its
// own and asks swap() to put that into the running game first (Try in Game). "Where V looks" is where a
// line from the camera first meets the world.
import { readFileSync } from 'node:fs';
import { api, archives, game, pkg, world } from 'rednode';

const VERSION = JSON.parse(readFileSync(`${pkg.dir}/rednode-app.json`, 'utf8')).version;
const EMPTY = 'base\\quest\\minor_quests\\mq061\\entities\\mq061_empty_entity.ent';
const NAME = 'edgefx';
const MOST = 40; // how often an effect that ends by itself starts again, when nobody stops it

let now = null; // { id, entity, op, timer, target } of what plays
let queue = Promise.resolve(); // one at a time: two quick presses must not leave an effect behind
const inTurn = (fn) => { const r = queue.then(fn, fn); queue = r.catch(() => {}); return r; };

const bits = (metres) => ({ Bits: Math.round(metres * 131072) }); // the game's fixed point
const FAR = 40; // metres a look reaches
const SOLID = ['Static', 'Terrain', 'Dynamic'];

/** Where the camera's line first meets the world, a little in front of it; or as far as it reaches. */
async function looked() {
  const cameras = await api.GameInstance.GetCameraSystem(game.instance);
  const r = await cameras?.GetActiveCameraWorldTransform(api.$out);
  const t = r?.out?.transform;
  if (!r?.result || !t) throw new Error('The game gave no camera to look along');
  const from = [t.position.X, t.position.Y, t.position.Z];
  const f = await cameras.GetActiveCameraForward(); // the crosshair's line, as REDnode's VATS spike aims on 2.5
  const ahead = [f?.X, f?.Y, f?.Z];
  if (!ahead.every(Number.isFinite)) throw new Error('The game did not say where the camera looks');
  const to = from.map((v, n) => v + ahead[n] * FAR);
  const hit = await world.ray({ x: from[0], y: from[1], z: from[2] }, { x: to[0], y: to[1], z: to[2] }, { groups: SOLID });
  const reach = hit ? Math.max(0, hit.distance - 0.05) : FAR; // just off the wall, so the effect is not inside it
  const pitch = Math.round((Math.asin(Math.max(-1, Math.min(1, ahead[2]))) * 180) / Math.PI);
  console.log(`V looks ${pitch} degrees up from ${from.map((v) => v.toFixed(1))}: ${hit ? `${hit.group} ${hit.distance.toFixed(1)} m away` : `nothing within ${FAR} m`}`);
  return { at: from.map((v, n) => v + ahead[n] * reach), hit: !!hit, metres: reach, pitch };
}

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

// Since 0.2.3 (the owner's yes, 2026-12-29, EDGEweb's n1229-q1) these are tools for assistants too (@tool): through
// REDnode a test session the owner granted in the game may play, stop and swap without a click at the desk; outside
// one REDnode asks first. EDGEfx's MCP server's fx_pack packs a file of the modder's own for swap and play.

/**
 * EDGEfx's app's version, to check that it is there and new enough.
 * @tool
 * @readonly
 * @returns {object} The version.
 */
export function hello() {
  return { version: VERSION };
}

/**
 * Plays a Cyberpunk 2077 effect (.effect) in the running game, in front of V or where V looks, in place of the one
 * played before, until stop. A game effect plays by its own game path; a file of the modder's own first goes through
 * swap, with the request EDGEfx's fx_pack answers (its path is edgefx\try\playing.effect).
 * @tool
 * @param {object} request { path: the effect's game path; where: 'ahead' (default) or 'look'; ahead: metres in front of V, 4 by default; up: metres above V's feet; target: how far up a beam points; again: seconds after which one that ends starts again }.
 * @returns {object} What plays, and where.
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
    const f = await v.GetWorldForward();
    const l = Math.hypot(f.X, f.Y) || 1;
    let at;
    let seen = null;
    if (request.where === 'look') {
      seen = await looked();
      at = seen.at;
    } else {
      const p = await v.GetWorldPosition();
      at = [p.X + (f.X / l) * ahead, p.Y + (f.Y / l) * ahead, p.Z + up];
    }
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
    return { playing: path, at, ...(seen ? { onSurface: seen.hit, metres: seen.metres, pitch: seen.pitch } : {}) };
  });
}

/**
 * Puts EDGEfx's own archive, edgefx_try.archive, into the running game (its archive/pc/mod), in place of the one
 * swapped in before, for a copy of the modder's own to play. Only that archive: EDGEfx's fx_pack makes it, under
 * edgefx\try\, so it never replaces a mod's file.
 * @tool
 * @param {string} file The archive as fx_pack answered it: an edgefx_try.archive file on this PC.
 * @returns {object} What was swapped, and in how many milliseconds.
 */
export function swap(file) {
  return inTurn(async () => {
    if (typeof file !== 'string' || !/(^|[\\/])edgefx_try\.archive$/i.test(file)) throw new Error("swap takes only EDGEfx's own edgefx_try.archive, as fx_pack makes it");
    await end(); // the effect playing may be one the swap replaces
    const r = await archives.reload([file]);
    if (!r.reloaded.length || r.failed.length) throw new Error(`The game did not take the archive: ${JSON.stringify(r.failed)}`);
    console.log(`Swapped in ${file} in ${r.ms} ms`);
    return { swapped: r.reloaded, ms: r.ms };
  });
}

/**
 * Stops the effect EDGEfx's app plays in the running game.
 * @tool
 * @returns {object} Whether anything played.
 */
export function stop() {
  return inTurn(async () => ({ stopped: await end() }));
}
