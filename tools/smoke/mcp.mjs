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
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const storage = path.join(process.env.APPDATA ?? '', 'Code', 'User', 'globalStorage');
const BRIDGE = process.env.EFX_BRIDGE ?? ['edgemodders.edgedeck', 'edgemodders.redcode-cyberpunk'].map((x) => path.join(storage, x, 'bridge')).filter((d) => fs.existsSync(d))
  .flatMap((d) => fs.readdirSync(d).map((v) => ({ v, exe: path.join(d, v, 'REDbridge.exe') }))).filter((x) => fs.existsSync(x.exe)).sort((a, b) => b.v.localeCompare(a.v, 'en', { numeric: true }))[0]?.exe;
const GAME = process.env.EFX_GAME ?? 'E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077';

const T = path.join(repo, '.vscode-test', 'mcp');
fs.rmSync(T, { recursive: true, force: true });
const mod = path.join(T, 'mod');
fs.mkdirSync(path.join(mod, 'source', 'archive'), { recursive: true });
fs.writeFileSync(path.join(mod, 'Smoke Mod.cpmodproj'), '<?xml version="1.0" encoding="utf-8"?><CP77Mod><Name>Smoke Mod</Name><ModName>Smoke Mod</ModName></CP77Mod>');
fs.mkdirSync(path.join(T, 'library'));
fs.mkdirSync(path.join(T, 'edge'));
fs.writeFileSync(path.join(T, 'edge', 'library.json'), JSON.stringify({ root: path.join(T, 'library') }));

let failed = 0;
const check = (ok, what) => { console.log('[mcp]', ok ? 'ok  ' : 'FAIL', what); if (!ok) failed++; };
const client = new Client({ name: 'edgefx-smoke', version: '1' });
const env = { ...process.env, LOCALAPPDATA: path.join(T, 'local'), EDGEFX_DESK: path.join(T, 'desk'), EDGE_LIBRARY_CONFIG: path.join(T, 'edge', 'library.json') };
await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(repo, 'dist', 'mcp', 'edgefx-mcp.cjs'), '--bridge', BRIDGE, '--game', GAME, '--project', mod], env, stderr: 'ignore' }));
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const text = r.content?.[0]?.text ?? '';
  return r.isError ? { error: text } : JSON.parse(text);
};
try {
  const tools = (await client.listTools()).tools;
  check(tools.length === 9, `9 tools: ${tools.map((t) => t.name).join(', ')}`);
  check(tools.filter((t) => t.annotations?.readOnlyHint).map((t) => t.name).sort().join() === 'fx_check,fx_describe,fx_desk,fx_find', 'the four that read are marked read only');
  check(['fx_clone', 'fx_add', 'fx_change', 'fx_play'].every((n) => tools.find((t) => t.name === n)?._meta?.['anthropic/requiresUserInteraction']), 'clone, add and play ask the player first');

  const t0 = Date.now();
  const found = await call('fx_find', { query: 'lib fire medium' });
  check(found.found === 4 && found.of > 4000, `fx_find "lib fire medium": ${found.found} of ${found.of}, in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${found.effects?.map((e) => e.name).join(', ')}`);
  const fire = found.effects?.find((e) => e.name === 'lib_fire_medium')?.path;
  const d = await call('fx_describe', { path: fire });
  check(d.particleSystems?.[0]?.emitters?.length === 7 && /a second/.test(d.particleSystems[0].emitters[0].inWords), `fx_describe: ${d.summary}`);
  const c = await call('fx_check', { path: 'base\\fx\\quest\\q113\\q113_atrium\\q113_fake_shoots.effect' });
  check(c.verdicts?.differs === 1 && /Life time: the readable side says 0\.4 to 0\.7/.test(c.report), `fx_check names the life time that differs: ${JSON.stringify(c.verdicts)}`);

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
  const played = await call('fx_play', { path: fire });
  check(/REDnode/.test(played.error ?? ''), `fx_play without the game says so: ${played.error}`);
} catch (err) {
  check(false, err.message);
} finally {
  await client.close();
}
console.log('[mcp]', failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
