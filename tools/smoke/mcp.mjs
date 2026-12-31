// The MCP server's smoke test: runs dist/mcp/edgefx-mcp.cjs over stdio, as an assistant does, and calls
// every tool, with the real REDbridge and game files, and a Desk, Library and project of its own in
// .vscode-test/mcp (git-ignored). The game is not reached: fx_play has to say REDnode is not there.
//
//   npm run build && node tools/smoke/mcp.mjs
//
// Environment: EFX_BRIDGE (REDbridge.exe), EFX_GAME (the game folder), as tools/smoke/smoke.mjs.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { freshOwnFolder } from '../own-folder.mjs';
import * as http from 'node:http';
import { fileURLToPath } from 'node:url';
import { writePng } from '../../src/work/png.ts';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const storage = path.join(process.env.APPDATA ?? '', 'Code', 'User', 'globalStorage');
const BRIDGE = process.env.EFX_BRIDGE ?? ['edgemodders.edgedeck', 'edgemodders.redcode-cyberpunk'].map((x) => path.join(storage, x, 'bridge')).filter((d) => fs.existsSync(d))
  .flatMap((d) => fs.readdirSync(d).map((v) => ({ v, exe: path.join(d, v, 'REDbridge.exe') }))).filter((x) => fs.existsSync(x.exe)).sort((a, b) => b.v.localeCompare(a.v, 'en', { numeric: true }))[0]?.exe;
const GAME = process.env.EFX_GAME ?? 'E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077';

const T = path.join(repo, '.vscode-test', 'mcp');
freshOwnFolder(T, "the assistants' server test"); // only one it made: the owner's rule for every EDGE tool
const mod = path.join(T, 'mod');
fs.mkdirSync(path.join(mod, 'source', 'archive'), { recursive: true });
fs.writeFileSync(path.join(mod, 'Smoke Mod.cpmodproj'), '<?xml version="1.0" encoding="utf-8"?><CP77Mod><Name>Smoke Mod</Name><ModName>Smoke Mod</ModName></CP77Mod>');
fs.mkdirSync(path.join(T, 'library'));
fs.mkdirSync(path.join(T, 'edge'));
fs.writeFileSync(path.join(T, 'edge', 'library.json'), JSON.stringify({ root: path.join(T, 'library') }));

let failed = 0;
const check = (ok, what) => { console.log('[mcp]', ok ? 'ok  ' : 'FAIL', what); if (!ok) failed++; };
const client = new Client({ name: 'edgefx-smoke', version: '1' });
// A stand-in for the image service: 64 discs that grow. Nothing is paid for.
const drawn = [];
const images = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', () => {
    res.writeHead(200, { 'content-type': 'application/json' });
    if (req.url === '/v1/models') { res.end(JSON.stringify({ data: [{ id: 'gpt-image-2.6-sunburst' }] })); return; }
    drawn.push({ auth: req.headers.authorization, ...JSON.parse(body) });
    const data = new Uint8Array(512 * 512 * 4).fill(255);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const n = (y >> 6) * 8 + (x >> 6); const v = Math.hypot((x & 63) - 32, (y & 63) - 32) < 4 + n * 0.3 ? 220 : 0; data.set([v, v, v], (y * 512 + x) * 4); }
    res.end(JSON.stringify({ data: [{ b64_json: writePng({ width: 512, height: 512, data }).toString('base64') }] }));
  });
});
await new Promise((r) => images.listen(0, '127.0.0.1', r));
const env = { ...process.env, OPENAI_API_KEY: 'sk-smoke', EDGEFX_IMAGES: `http://127.0.0.1:${images.address().port}`, LOCALAPPDATA: path.join(T, 'local'), EDGEFX_DESK: path.join(T, 'desk'), EDGE_LIBRARY_CONFIG: path.join(T, 'edge', 'library.json') };
await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(repo, 'dist', 'mcp', 'edgefx-mcp.cjs'), '--bridge', BRIDGE, '--game', GAME, '--project', mod], env, stderr: 'ignore' }));
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const text = r.content?.[0]?.text ?? '';
  return r.isError ? { error: text } : JSON.parse(text);
};
try {
  const tools = (await client.listTools()).tools;
  check(tools.length === 14, `14 tools: ${tools.map((t) => t.name).join(', ')}`);
  check(!tools.find((t) => t.name === 'fx_pack')?._meta?.['anthropic/requiresUserInteraction'], 'fx_pack asks nothing');
  check(tools.filter((t) => t.annotations?.readOnlyHint).map((t) => t.name).sort().join() === 'fx_check,fx_describe,fx_desk,fx_find', 'the four that read are marked read only');
  check(['fx_clone', 'fx_add', 'fx_change', 'fx_create', 'fx_parts', 'fx_picture', 'fx_play', 'fx_shatter'].every((n) => tools.find((t) => t.name === n)?._meta?.['anthropic/requiresUserInteraction']), 'clone, add, change, create, parts, picture, play and shatter ask the player first');

  const t0 = Date.now();
  const found = await call('fx_find', { query: 'lib fire medium' });
  check(found.found === 4 && found.of > 4000, `fx_find "lib fire medium": ${found.found} of ${found.of}, in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${found.effects?.map((e) => e.name).join(', ')}`);
  const fire = found.effects?.find((e) => e.name === 'lib_fire_medium')?.path;
  const d = await call('fx_describe', { path: fire });
  check(d.particleSystems?.[0]?.emitters?.length === 7 && /a second/.test(d.particleSystems[0].emitters[0].inWords), `fx_describe: ${d.summary}`);
  const c = await call('fx_check', { path: 'base\\fx\\quest\\q113\\q113_atrium\\q113_fake_shoots.effect' });
  check(c.verdicts?.differs === 1 && /\| Life time \| 0\.4 to 0\.7 s \| 0\.5 to 1 s \|/.test(c.report) && /Nothing is broken/.test(c.report), `fx_check names the life time that differs: ${JSON.stringify(c.verdicts)}`);

  const shoots = await call('fx_clone', { path: 'base\\fx\\quest\\q113\\q113_atrium\\q113_fake_shoots.effect', name: 'Shoots' });
  const fixed = await call('fx_change', { file: shoots.onDesk?.file, changes: [{ what: 'fix' }] });
  const agreed = await call('fx_check', { file: shoots.onDesk?.file });
  check(fixed.saved && /now plays what the editor shows/.test(fixed.inWords) && !agreed.verdicts?.differs, `fx_change fixes one that differs: ${fixed.inWords ?? fixed.error}`);
  fs.rmSync(shoots.onDesk.folder, { recursive: true });

  const cloned = await call('fx_clone', { path: fire, name: 'Smoke Fire' });
  check(cloned.onDesk?.gamePath === 'edgefx\\smoke_fire.effect' && fs.existsSync(cloned.onDesk.file), `fx_clone: ${cloned.onDesk?.gamePath ?? cloned.error}`);
  check(/already has/.test((await call('fx_clone', { path: fire, name: 'Smoke Fire' })).error ?? ''), 'a second clone of the same name is refused');
  const own = await call('fx_check', { file: cloned.onDesk?.file });
  check(own.verdicts && !own.verdicts.differs, `fx_check on the Desk's copy: ${JSON.stringify(own.verdicts)}`);
  const changed = await call('fx_change', { file: cloned.onDesk?.file, changes: [{ what: 'size', times: 2 }, { what: 'hue', shift: 0.5 }] });
  check(changed.saved && /size times 2/.test(changed.inWords) && /hue shifted by 0\.5/.test(changed.inWords), `fx_change: ${changed.inWords ?? changed.error}`);
  const after = await call('fx_check', { file: cloned.onDesk?.file });
  check(after.verdicts && !after.verdicts.differs, `and the changed copy still agrees with itself: ${JSON.stringify(after.verdicts)}`);
  check(/game's folder/.test((await call('fx_change', { file: path.join(GAME, 'x.effect'), changes: [{ what: 'size', times: 2 }] })).error ?? ''), "a file in the game's folder is refused");
  const toProject = await call('fx_add', { effect: 'Smoke Fire', to: 'project' });
  check(toProject.inProject?.gamePath === 'smoke_mod\\fx\\smoke_fire.effect' && fs.existsSync(toProject.inProject.file), `fx_add to the project: ${toProject.inProject?.gamePath ?? toProject.error}`);
  check(/replace true/.test((await call('fx_add', { effect: 'Smoke Fire', to: 'project' })).error ?? ''), 'adding it again asks for replace');
  const toLibrary = await call('fx_add', { effect: 'Smoke Fire', to: 'library', folder: 'Effects/Fire' });
  check(toLibrary.inLibrary?.libraryFolder === 'Effects/Fire' && toLibrary.inLibrary.version === 1, `fx_add to the Library: ${toLibrary.inLibrary?.folder ?? toLibrary.error}`);
  const listed = await call('fx_desk');
  check(listed.desk?.length === 1 && listed.library?.effects?.length === 1 && listed.project?.effects?.length === 1, `fx_desk: ${listed.desk?.length} on the Desk, ${listed.library?.effects?.length} in the Library, ${listed.project?.effects?.length} in the project`);
  const plain = await call('fx_create', { start: 'rising', name: 'Plain Smoke', colour: 'green' });
  check(plain.onDesk?.gamePath === 'edgefx\\plain_smoke.effect' && !plain.cost && drawn.length === 0, `fx_create without words costs nothing: ${plain.onDesk?.gamePath ?? plain.error}`);
  const about = await call('fx_describe', { file: plain.onDesk?.file });
  check(about.loops && /starts upwards/.test(about.particleSystems?.[0].emitters[0].inWords), `and it rises: ${about.summary}`);
  const burst = await call('fx_create', { drawFrom: 'a burst of magic with curling sparks', colour: '#8040ff' });
  const ofBurst = burst.onDesk && path.join(path.dirname(burst.onDesk.file), 'burst_magic_curling_sparks_picture.xbm');
  check(burst.onDesk?.name === 'Burst Magic Curling Sparks' && fs.existsSync(ofBurst) && /about \$0\.11/.test(burst.cost) && drawn.length === 1 && drawn[0].auth === 'Bearer sk-smoke', `fx_create from words draws once, and says what it cost: ${burst.cost ?? burst.error}`);
  check(!JSON.stringify(burst).includes('sk-smoke'), 'the key is not in the answer');
  const agrees = await call('fx_check', { file: burst.onDesk?.file });
  check(agrees.verdicts?.same === 1, `the new effect agrees with itself: ${JSON.stringify(agrees.verdicts)}`);
  check(/own pictures/.test((await call('fx_create', { start: 'fire', drawFrom: 'a flame' })).error ?? '') && drawn.length === 1, "a copy of the game's with words is refused before anything is drawn");
  check(/already has/.test((await call('fx_create', { name: 'Plain Smoke', drawFrom: 'a flame' })).error ?? '') && drawn.length === 1, 'so is a name that is taken');
  const before = await call('fx_desk');
  check(before.picturesMadeFromWords?.length === 1 && before.picturesMadeFromWords[0].columns === 8, 'fx_desk lists the picture, to use again');
  const again = await call('fx_picture', { file: plain.onDesk?.file, image: before.picturesMadeFromWords?.[0], plays: { how: 'life' } });
  check(again.saved && again.now?.path === 'edgefx\\plain_smoke_picture.xbm' && fs.existsSync(path.join(path.dirname(plain.onDesk.file), 'plain_smoke_picture.xbm')) && drawn.length === 1, `fx_picture takes it, for free: ${again.inWords ?? again.error}`);
  const back = await call('fx_picture', { file: plain.onDesk?.file, gameSheet: 'base\\fx\\_textures\\smoke\\fx_smoke_puff_8x8.xbm', columns: 8, rows: 8 });
  check(back.saved && /fx_smoke_puff_8x8/.test(back.inWords), `and a sheet of the game's: ${back.inWords ?? back.error}`);
  const flame = await call('fx_picture', { file: cloned.onDesk?.file, emitter: 3, drawFrom: 'a flame', plays: { how: 'life' } });
  check(flame.saved && flame.was?.role === 'FireScatterAlpha' && drawn.length === 2, `fx_picture draws one for a fire's emitter: ${flame.inWords ?? flame.error}`);
  check(/no emitter 20/.test((await call('fx_picture', { file: cloned.onDesk?.file, emitter: 20, drawFrom: 'a flame' })).error ?? '') && drawn.length === 2, 'an emitter that is not there is refused before anything is drawn');
  const spell = burst.onDesk?.file;
  const added = await call('fx_parts', { file: spell, do: 'add', from: 'base\\fx\\_library\\sparks\\lib_sparks_impact_small_02.effect', fromEmitter: 2 });
  check(added.saved && added.now?.emitters?.join() === 'main,sparks_main_cone', `fx_parts adds one emitter of a game effect: ${added.did ?? added.error}`);
  const later = await call('fx_parts', { file: spell, do: 'add', start: 'once', name: 'wisps', at: 1, image: before.picturesMadeFromWords?.[0] });
  check(later.now?.emitters?.at(-1) === 'wisps' && later.now.timeline.some((t) => t.from === 1) && fs.existsSync(path.join(path.dirname(spell), 'burst_magic_curling_sparks_picture2.xbm')) && drawn.length === 2, `one that starts later, with a picture of its own, for free: ${later.did ?? later.error}`);
  const lit = await call('fx_parts', { file: spell, do: 'light', colour: 'purple' });
  const light = lit.now?.timeline?.find((t) => t.what === 'Light');
  check(light && /with 3 emitters and 1 light/.test(lit.now.summary), `a light: ${lit.now?.summary ?? lit.error}`);
  const moved = await call('fx_parts', { file: spell, do: 'move', item: light?.item, at: 0.5 });
  check(moved.now?.timeline?.find((t) => t.what === 'Light')?.from === 0.5, `moved: ${moved.did ?? moved.error}`);
  const less = await call('fx_parts', { file: spell, do: 'remove', emitter: 2 });
  check(less.now?.emitters?.join() === 'main,wisps', `and one taken away: ${less.now?.emitters ?? less.error}`);
  const whole = await call('fx_check', { file: spell });
  check(whole.verdicts?.same === 2, `every part agrees with itself: ${JSON.stringify(whole.verdicts)}`);
  const inMod = await call('fx_add', { effect: 'Burst Magic Curling Sparks', to: 'project' });
  check(inMod.inProject && fs.existsSync(inMod.inProject.file.replace(/\.effect$/, '_picture2.xbm')), 'and it goes into a project with both its pictures');
  check(/does not change files in the game/.test((await call('fx_parts', { file: path.join(GAME, 'mods', 'source', 'archive', 'x.effect'), do: 'light' })).error ?? ''), "a file in the game's folder is refused");
  // fx_pack: fx_play's first half, which asks nothing and changes nothing in the game (the owner's yes, 2026-12-29).
  const packed = await call('fx_pack', { file: spell, where: 'look' });
  check(packed.archive && fs.existsSync(packed.archive) && !packed.archive.startsWith(GAME) && packed.request?.path === 'edgefx\\try\\playing.effect' && packed.request.where === 'look',
    `fx_pack packs a Desk file into EDGEfx's own folder, with the request that plays it: ${packed.archive} | ${JSON.stringify(packed.request)}`);
  const asIs = await call('fx_pack', { path: fire });
  check(asIs.archive === null && asIs.request?.path === fire, "and a game effect needs no packing, only its request");
  // fx_shatter: a shape broken into burning pieces, each with its mesh beside the effect; fx_pack takes them along.
  const shattered = await call('fx_shatter', { shape: 'cube', motion: 'fall', name: 'Falling Cube' });
  const pieceFiles = shattered.onDesk ? fs.readdirSync(path.dirname(shattered.onDesk.file)).filter((f) => /^falling_cube_piece\d\d\.mesh$/.test(f)) : [];
  check(shattered.pieces === 12 && pieceFiles.length === 12, `fx_shatter makes a cube of 12 pieces, each mesh beside it: ${shattered.pieces ?? shattered.error} pieces, ${pieceFiles.length} meshes`);
  const shatterPack = await call('fx_pack', { file: shattered.onDesk?.file });
  const tryDir = shatterPack.archive ? path.join(path.dirname(shatterPack.archive), '..', 'archive', 'edgefx', 'try') : '';
  const carried = tryDir && fs.existsSync(tryDir) ? fs.readdirSync(tryDir).filter((f) => /^playing_piece\d\d\.mesh$/.test(f)).length : 0;
  check(carried === 12, `and fx_pack carries its 12 piece meshes into the archive: ${carried}`);
  const missing = await call('fx_shatter', { glb: path.join(T, 'nothing.glb') });
  check(/is not there/.test(missing.error ?? ''), `a missing GLB is refused in words: ${missing.error}`);
  const played = await call('fx_play', { path: fire });
  check(/REDnode/.test(played.error ?? ''), `fx_play without the game says so: ${played.error}`);
} catch (err) {
  check(false, err.message);
} finally {
  await client.close();
  images.close();
  images.closeAllConnections();
}
console.log('[mcp]', failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
