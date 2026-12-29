// EDGEfx's smoke test: installs the packaged extension into a VS Code of its own, with a scratch
// profile, and uses it the way a modder does: the game's effects are read into the side bar, one is
// found by a word, its page opens with its pictures, Play reaches the game, and a copy of it goes to the
// Desk, into a project and into a Library of the test's own. Never the installed VS Code. The game's files are really read, through REDbridge and a stand-in REDcode (stub/); the
// running game is a stand-in for REDnode's editor channel, which keeps what it is asked.
//
//   npm run package && npm run smoke
//
// Environment: EFX_CODE (a Code.exe that is not the one in use; default the newest build in
// .vscode-test/ here or in the EDGEdeck repo beside this one), EFX_BRIDGE (REDbridge.exe; default the
// newest one EDGEdeck or REDcode fetched), EFX_GAME (the game folder). Everything it writes is in
// .vscode-test/smoke (git-ignored), with pictures of the window: list.png, page.png, work.png.
import { execFileSync, spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writePng } from '../../src/work/png.ts';
import { freshOwnFolder } from '../own-folder.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pkg = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8'));
const builds = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  .filter((d) => d.startsWith('vscode-')).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
  .map((d) => path.join(dir, d, 'Code.exe')).filter((f) => fs.existsSync(f));
const CODE = process.env.EFX_CODE ?? [...builds(path.join(repo, '.vscode-test')), ...builds(path.join(repo, '..', 'EDGEdeck', '.vscode-test'))][0];
if (!CODE) throw new Error('No VS Code of its own to run: set EFX_CODE to a Code.exe that is not the one in use.');
const vsix = path.join(repo, `${pkg.name}-${pkg.version}.vsix`);
if (!fs.existsSync(vsix)) throw new Error(`${path.basename(vsix)} is missing: run npm run package first.`);

const storage = path.join(process.env.APPDATA ?? '', 'Code', 'User', 'globalStorage');
const BRIDGE = process.env.EFX_BRIDGE ?? ['edgemodders.edgedeck', 'edgemodders.redcode-cyberpunk'].map((x) => path.join(storage, x, 'bridge')).filter((d) => fs.existsSync(d))
  .flatMap((d) => fs.readdirSync(d).map((v) => ({ v, exe: path.join(d, v, 'REDbridge.exe') }))).filter((x) => fs.existsSync(x.exe)).sort((a, b) => b.v.localeCompare(a.v, 'en', { numeric: true }))[0]?.exe;
const GAME = process.env.EFX_GAME ?? 'E:\\SteamLibrary\\steamapps\\common\\Cyberpunk 2077';
for (const [what, file] of [['REDbridge (EFX_BRIDGE)', BRIDGE], ['the game (EFX_GAME)', GAME]]) if (!file || !fs.existsSync(file)) throw new Error(`Not found: ${what}`);

const T = path.join(repo, '.vscode-test', 'smoke');
freshOwnFolder(T, 'the smoke test'); // only one it made: the owner's rule for every EDGE tool
fs.mkdirSync(path.join(T, 'ud', 'User'), { recursive: true });
fs.mkdirSync(path.join(T, 'work'), { recursive: true });
fs.writeFileSync(path.join(T, 'ud', 'User', 'settings.json'), JSON.stringify({
  'security.workspace.trust.enabled': false, 'workbench.startupEditor': 'none', 'telemetry.telemetryLevel': 'off',
  'update.mode': 'none', 'window.dialogStyle': 'custom', 'files.simpleDialog.enable': true, 'extensions.autoUpdate': false, 'extensions.autoCheckUpdates': false,
}));
const log = (...a) => console.log('[smoke]', ...a);
// EFX_SHOTS=<folder>: the docs' pictures as well, from the same run. A larger window with nothing beside the editor, the
// title bar left out, and the game's own textures hidden: no game data goes into a picture.
const SHOTS = process.env.EFX_SHOTS;
if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const s = path.join(T, 'ud', 'User', 'settings.json');
  fs.writeFileSync(s, JSON.stringify({ ...JSON.parse(fs.readFileSync(s, 'utf8')), 'chat.disableAIFeatures': true, 'workbench.secondarySideBar.defaultVisibility': 'hidden', 'git.enabled': false, 'workbench.tips.enabled': false, 'window.commandCenter': false, 'workbench.layoutControl.enabled': false, 'workbench.colorTheme': 'REDnode HUD' }));
}
/** The docs' name for each of the run's pictures, and what it shows. */
const DOCS = {
  'list.png': 'effects-list', 'find.png': 'find', 'page.png': 'effect-page', 'check.png': 'check-agrees', 'change.png': 'change-menu', 'wheel.png': 'colour-wheel',
  'picture.png': 'picture-page', 'group.png': 'recolour-group', 'work.png': 'desk-project-library', 'create-first.png': 'create-add-key', 'create.png': 'create-filled',
  'created.png': 'created-effect', 'words.png': 'from-words', 'differs.png': 'check-differs', 'fixed.png': 'check-fixed', 'gametab.png': 'game-tab-button', 'install.png': 'install-app',
  'clone.png': 'clone-name', 'folder.png': 'desk-folder', 'assistant.png': 'connect-assistant', 'play.png': 'play-controls',
};
let failed = 0;
const check = (ok, what) => { log(ok ? 'ok  ' : 'FAIL', what); if (!ok) failed++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Started from a VS Code terminal, these would attach it to that VS Code, or run it as Node.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(VSCODE_|ELECTRON_)/.test(k)));
const asked = [];
let noApp = false; // REDnode answers as it does when EDGEfx's app is not there
const rednode = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', () => {
    const b = body ? JSON.parse(body) : {};
    if (b.call && noApp) { res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: false, reason: 'No package edgefx is running' })); return; }
    if (b.call) asked.push(b);
    const app = JSON.parse(fs.readFileSync(path.join(repo, 'rednode', 'rednode-app.json'), 'utf8'));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(req.url === '/editor/info' ? { ok: true, version: '0.98.1', connected: true } : { ok: true, result: b.call === 'hello' ? { version: app.version } : b.call === 'stop' ? { stopped: true } : { playing: true } }));
  });
});
await new Promise((r) => rednode.listen(0, '127.0.0.1', r));
fs.mkdirSync(path.join(T, 'local', 'REDnode'), { recursive: true });
fs.writeFileSync(path.join(T, 'local', 'REDnode', 'editor.json'), JSON.stringify({ port: rednode.address().port, token: 'smoke' }));
// A stand-in for the image service: it draws a disc that grows, 8 by 8 frames of it, and keeps what it is asked. Nothing is paid for.
const drawn = [];
const images = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', async () => {
    res.writeHead(200, { 'content-type': 'application/json' });
    if (req.url === '/v1/models') { res.end(JSON.stringify({ data: [{ id: 'gpt-image-2.6-sunburst' }] })); return; }
    drawn.push({ auth: req.headers.authorization, ...JSON.parse(body) });
    await new Promise((r) => setTimeout(r, 1500));
    const [side, cell] = [512, 64];
    const data = new Uint8Array(side * side * 4).fill(255);
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const n = Math.floor(y / cell) * 8 + Math.floor(x / cell); const v = Math.hypot((x % cell) - 32, (y % cell) - 32) < 4 + n * 0.3 ? 220 : 0; data.set([v, v, v], (y * side + x) * 4); }
    res.end(JSON.stringify({ data: [{ b64_json: writePng({ width: side, height: side, data }).toString('base64') }], usage: { output_tokens: 1 } }));
  });
});
await new Promise((r) => images.listen(0, '127.0.0.1', r));
const mod = path.join(T, 'mod');
const library = path.join(T, 'library');
fs.mkdirSync(path.join(mod, 'source', 'archive'), { recursive: true });
fs.mkdirSync(library);
fs.mkdirSync(path.join(T, 'edge'));
fs.writeFileSync(path.join(T, 'edge', 'library.json'), JSON.stringify({ root: library }));
// Connect an Assistant reads a scratch home of the test's, never the owner's: Claude Code with the EDGE plugin carrying
// edgefx, and Codex with no EDGEfx yet. The test only reads the list; it never picks a Connect row.
const home = path.join(T, 'home');
const plugin = path.join(home, '.claude', 'plugins', 'cache', 'edgemodders', 'edge', '9.9.9');
fs.mkdirSync(path.join(plugin, '.claude-plugin'), { recursive: true });
fs.writeFileSync(path.join(plugin, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'edge', mcpServers: { edgefx: {} } }));
fs.writeFileSync(path.join(home, '.claude', 'plugins', 'installed_plugins.json'), JSON.stringify({ version: 2, plugins: { 'edge@edgemodders': [{ scope: 'user', installPath: plugin }] } }));
fs.writeFileSync(path.join(home, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: { 'edge@edgemodders': true } }));
fs.mkdirSync(path.join(home, '.codex'), { recursive: true });
fs.writeFileSync(path.join(home, '.codex', 'config.toml'), '[mcp_servers.pencil]\ncommand = "x"\n');
Object.assign(env, { EDGEFX_CONNECT_HOME: home, LOCALAPPDATA: path.join(T, 'local'), EFX_BRIDGE: BRIDGE, EFX_GAME: GAME, EFX_PROJECT: mod, EDGEFX_IMAGES: `http://127.0.0.1:${images.address().port}`, EDGEFX_REDNODE: path.join(T, 'REDnode'), EDGE_LIBRARY_CONFIG: path.join(T, 'edge', 'library.json') });
const dirs = ['--user-data-dir', path.join(T, 'ud'), '--extensions-dir', path.join(T, 'ex')];

// A VS Code started from another folder registers itself as the vscode:// link handler of this
// Windows user. It is kept here and put back when the test ends, however it ends.
const KEY = 'HKCU\\Software\\Classes\\vscode\\shell\\open\\command';
const handler = () => {
  try { return /REG_(?:EXPAND_)?SZ\s+(.*)$/m.exec(execFileSync('reg', ['query', KEY, '/ve'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))?.[1].trim() ?? null; } catch { return null; }
};
// Another tool's test may have it for itself just now: that is not a value to put back. The real one is also kept in a
// file, outside the folder each run empties: a run stopped by force (its exit never comes) leaves a test copy as the
// handler, and the next run puts the real one back before anything else.
const isTest = (h) => !!h && /[\\/]\.vscode-test[\\/]/.test(h);
const KEPT = path.join(repo, '.vscode-test', 'vscode-link-handler.txt');
const putBack = (value, why) => {
  try { execFileSync('reg', ['add', KEY, '/ve', '/t', 'REG_SZ', '/d', value, '/f'], { stdio: 'ignore' }); log(`note the vscode:// link handler was put back${why}`); } catch (err) { log('FAIL', `the vscode:// link handler could not be put back (${err.message}): open the installed VS Code once`); }
};
let before = handler();
if (isTest(before)) {
  const kept = fs.existsSync(KEPT) ? fs.readFileSync(KEPT, 'utf8').trim() : '';
  if (kept && !isTest(kept)) { putBack(kept, ', which a test copy had kept'); before = kept; } else before = null;
} else if (before) fs.writeFileSync(KEPT, `${before}\n`);
process.on('exit', () => { if (before && handler() !== before) putBack(before, ''); });
// Ctrl+C or a polite stop still runs the exit above.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(130));

log('VS Code', CODE);
const cli = fs.globSync(path.join(path.dirname(CODE), '**', 'out', 'cli.js').replaceAll('\\', '/'))[0];
execFileSync(CODE, [cli, ...dirs, '--install-extension', vsix, '--do-not-include-pack-dependencies'], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'ignore' });
check(fs.readdirSync(path.join(T, 'ex')).some((d) => d.startsWith(`edgemodders.edgefx-${pkg.version}`)), `the .vsix installs (${path.basename(vsix)})`);
// The docs' pictures wear the EDGE tools' own theme, REDnode HUD, as EDGEkit installs it.
if (SHOTS) {
  try { execFileSync(CODE, [cli, ...dirs, '--install-extension', 'edgemodders.rednode-hud-theme'], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'ignore' }); } catch { /* checked below */ }
  check(fs.readdirSync(path.join(T, 'ex')).some((d) => d.startsWith('edgemodders.rednode-hud-theme-')), 'the REDnode HUD theme installs, for the pictures');
}

const PORT = 9337;
const code = spawn(CODE, ['--new-window', ...dirs, `--remote-debugging-port=${PORT}`, '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', // or its timers are slow while another window covers it, such as the game
  '--extensionDevelopmentPath', path.join(repo, 'tools', 'smoke', 'stub'), path.join(T, 'work')], { env, stdio: 'ignore' });
// The test's window goes to Windows' desktop 2, off the owner's working desktop (the owner's word for every EDGE tool,
// 2026-12-28; EDGEweb's desk2.ps1, which waits for the window). Not waited on; where the script is not there, or this
// Windows build has no such interface, the window stays where it opened.
const desk2 = path.join(repo, '..', 'EDGEweb', 'tools', 'dashboard', 'desk2.ps1');
if (process.platform === 'win32' && fs.existsSync(desk2) && code.pid) spawn('powershell', ['-NoProfile', '-File', desk2, '-Id', String(code.pid)], { stdio: 'ignore', windowsHide: true }).on('error', () => undefined);
let socket;
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await wait(500);
    page = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page' && /workbench/.test(t.url))).catch(() => null);
  }
  if (!page) throw new Error('VS Code did not open a window in 30 s');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = () => no(new Error('no connection to the window')); });
  let n = 0;
  const waiting = new Map();
  socket.onmessage = (m) => { const a = JSON.parse(m.data); waiting.get(a.id)?.(a); waiting.delete(a.id); };
  const send = (method, params = {}) => new Promise((ok) => { const id = ++n; waiting.set(id, ok); socket.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
  const until = async (expression, tries = 40) => { for (let i = 0; i < tries; i++) { const v = await run(expression); if (v) return v; await wait(500); } return null; };

  const at = await until(`(() => { const e = [...document.querySelectorAll('.activitybar .action-label')].find((x) => /^EDGEfx/.test(x.getAttribute('aria-label') ?? '')); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  check(at, 'the activity bar has the EDGEfx icon');
  if (at) for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
  const click = async (find) => {
    const p = await until(`(() => { const e = ${find}; if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`);
    if (!p) return false;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p });
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
    return true;
  };
  const shoot = async (name, keepToasts = false) => {
    if (SHOTS && DOCS[name]) {
      // The game's own textures are hidden in every page, and the notifications too unless the picture is of one.
      for (const t of (await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json())).filter((x) => /^vscode-webview:/.test(x.url))) {
        const s = new WebSocket(t.webSocketDebuggerUrl);
        await new Promise((ok) => { s.onopen = ok; s.onerror = ok; });
        // Each image of a game texture, by its path in the game's own folders. Set from a script: the pages' policy refuses a style sheet.
        const hide = "(() => { const d = document.getElementById('active-frame')?.contentDocument; if (!d) return 0; let n = 0; for (const i of d.querySelectorAll('img[data-picture]')) if (/^(base|ep1)[\\\\]/i.test(i.dataset.picture)) { i.style.visibility = 'hidden'; n++; } const p = d.querySelector('.picked'); if (p && /^(base|ep1)[\\\\]/i.test(p.dataset.path ?? '') && !d.querySelector('.card.on[data-name]')) { p.querySelector('canvas').style.visibility = 'hidden'; n++; } return n; })()";
        await new Promise((ok) => { s.onmessage = ok; setTimeout(ok, 2000); s.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: hide, returnByValue: true } })); });
        s.close();
      }
      if (!keepToasts) await run("document.querySelectorAll('.notifications-toasts').forEach((e) => { e.style.visibility = 'hidden'; })");
      // A hover tip left by the last click covers what is under it.
      await run("document.querySelectorAll('.workbench-hover-container, .monaco-hover').forEach((e) => { e.style.visibility = 'hidden'; })");
      await wait(300);
    }
    const shot = (await send('Page.captureScreenshot', { format: 'png' })).result?.data;
    if (shot) { fs.writeFileSync(path.join(T, name), Buffer.from(shot, 'base64')); log('picture', path.join(T, name)); }
    if (SHOTS && DOCS[name]) {
      const { y, h } = await run("(() => { const b = document.querySelector('.part.titlebar')?.getBoundingClientRect(); return { y: Math.round(b?.bottom ?? 0), h: innerHeight }; })()");
      const out = (await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y, width: await run('innerWidth'), height: h - y, scale: 1 } })).result?.data;
      if (out) fs.writeFileSync(path.join(SHOTS, `${DOCS[name]}.png`), Buffer.from(out, 'base64'));
      if (!keepToasts) await run("document.querySelectorAll('.notifications-toasts').forEach((e) => { e.style.visibility = ''; })");
      await run("document.querySelectorAll('.workbench-hover-container, .monaco-hover').forEach((e) => { e.style.visibility = ''; })");
    }
  };
  if (SHOTS) await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1.25, mobile: false });
  const key = async (key, code = key, n = { Enter: 13, F1: 112, Escape: 27 }[key]) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: n }); };
  /** Types into the box at the top, over what it holds, and presses Enter. */
  const type = async (text) => {
    await until("document.querySelector('.quick-input-widget input')?.offsetParent && document.activeElement?.closest('.quick-input-widget') ? true : null");
    await wait(300);
    if (text !== null) { await run("document.activeElement.select?.()"); await send('Input.insertText', { text }); await wait(600); }
    await key('Enter');
    await wait(500);
  };
  /** For the docs' pictures of Create: every other view closed while it is taken, so the whole form shows. */
  const createAlone = async (name) => {
    if (!SHOTS) return shoot(name);
    const heads = ['Desk', 'Project', 'Library', 'Effects'].map((n) => `[...document.querySelectorAll('.sidebar .pane')].find((p) => p.querySelector('.pane-header .title')?.innerText.toLowerCase() === '${n.toLowerCase()}')?.querySelector('.pane-header')`);
    const open = (h) => run(`${h}?.getAttribute('aria-expanded') === 'true'`);
    const closed = [];
    for (const h of heads) if (await open(h)) { await click(h); closed.push(h); }
    await wait(700);
    // VS Code keeps a view's height: Create's lower edge is dragged down, as a person would.
    const edge = await run(`(() => { const r = ${heads[0]}?.getBoundingClientRect(); return r && { x: r.x + 120, y: Math.round(r.top) - 1, to: Math.round(innerHeight - 150) }; })()`);
    if (edge && edge.y < edge.to - 50) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: edge.x, y: edge.y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: edge.x, y: edge.y, button: 'left', clickCount: 1 });
      for (let k = 1; k <= 8; k++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: edge.x, y: edge.y + ((edge.to - edge.y) * k) / 8, button: 'left' });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: edge.x, y: edge.to, button: 'left', clickCount: 1 });
      await wait(600);
    }
    await shoot(name);
    for (const h of closed) await click(h);
    await wait(500);
  };
  /** The rows of one view: what is in its part of the side bar. */
  const pane = (name) => `[...document.querySelectorAll('.sidebar .pane')].find((p) => p.querySelector('.pane-header .title')?.innerText.toLowerCase() === '${name.toLowerCase()}')`;
  const rowsOf = (name) => `[...(${pane(name)}?.querySelectorAll('.monaco-list-row') ?? [])]`;
  /** A button on a view's row, as the mouse finds it: over the row first. */
  const rowButton = async (view, label, button) => {
    const row = `${rowsOf(view)}.find((e) => e.querySelector('.label-name')?.innerText === '${label}')`;
    const p = await until(`(() => { const r = ${row}?.getBoundingClientRect(); return r ? { x: r.x + 40, y: r.y + r.height / 2 } : null; })()`, 20);
    if (!p) return false;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p });
    await wait(300);
    return click(`${row}?.querySelector('.action-label[aria-label^="${button}"]')`);
  };
  /** A row's menu, opened with the right button, and one of its lines. */
  const menuItem = async (view, label, item) => {
    const p = await until(`(() => { const r = ${rowsOf(view)}.find((e) => e.querySelector('.label-name')?.innerText === '${label}')?.getBoundingClientRect(); return r ? { x: r.x + 60, y: r.y + r.height / 2 } : null; })()`, 20);
    if (!p) return false;
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...p, button: 'right', clickCount: 1 });
    await wait(400);
    const line = `(() => { const all = (root) => [...root.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])]); return all(document).find((e) => e.matches('.action-menu-item') && e.innerText.trim().startsWith(${JSON.stringify(item)})); })()`;
    return click(line);
  };
  /** Asks every webview, and takes the first answer. */
  const frame = async (expression) => {
    for (let i = 0; i < 12; i++) {
      for (const t of (await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json())).filter((x) => /^vscode-webview:/.test(x.url))) {
        const s = new WebSocket(t.webSocketDebuggerUrl);
        await new Promise((ok) => { s.onopen = ok; s.onerror = ok; });
        const v = await new Promise((ok) => { s.onmessage = (e) => ok(JSON.parse(e.data).result?.result?.value); s.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); setTimeout(ok, 2000); });
        s.close();
        if (v) return v;
      }
      await wait(300);
    }
    return undefined;
  };
  const dialog = async (button) => { const ok = await click(`[...document.querySelectorAll('.monaco-dialog-box .monaco-button')].find((b) => b.innerText.trim() === ${JSON.stringify(button)})`); await wait(400); return ok; };
  const rows = "[...document.querySelectorAll('.sidebar .monaco-list-row')].map((e) => e.querySelector('.label-name')?.innerText ?? e.innerText.trim())";
  const heads = await until("(() => { const h = [...document.querySelectorAll('.sidebar .pane-header .title')].map((e) => e.innerText.toLowerCase()); return h.length >= 5 ? h : null; })()");
  check(heads?.join(' ') === 'create desk project library effects', `the side bar has its views: ${heads}`);
  await wait(1500);
  await createAlone('create-first.png');
  const create = "document.getElementById('active-frame')?.contentDocument?.getElementById('create')";
  check(await frame(`(() => { const m = ${create}; return m && !m.querySelector('.notice').hidden && m.querySelector('[data-create="words"]').hidden && /Add Key/.test(m.querySelector('.notice').innerText); })()`), 'Create, with no key, offers to add one');
  const header = (name) => `${pane(name)}?.querySelector('.pane-header')`;
  await click(header('Create')); // closed, to leave the lists room
  const server = path.join(T, 'local', 'EDGEfx', 'server', 'edgefx-mcp.cjs');
  for (let i = 0; i < 40 && !fs.existsSync(server); i++) await wait(250); // EDGEfx may still be starting
  check(fs.existsSync(server) && fs.readFileSync(server).equals(fs.readFileSync(path.join(T, 'ex', fs.readdirSync(path.join(T, 'ex')).find((d) => d.startsWith('edgemodders.edgefx-')), 'dist', 'mcp', 'edgefx-mcp.cjs'))), 'the MCP server is put in its place for assistants');
  // Connect an Assistant: a row for each assistant found (the scratch home's), then the rows for any client. Only read.
  await key('F1');
  await type('>EDGEfx: Connect an Assistant (MCP)');
  const connectRows = await until(`(() => { const r = [...document.querySelectorAll('.quick-input-widget .monaco-list-row')].map((e) => e.getAttribute('aria-label') ?? e.innerText); return r.some((x) => /Reveal the server file/.test(x)) ? r : null; })()`, 80);
  if (SHOTS && connectRows) await shoot('assistant.png');
  await key('Escape');
  const said = (connectRows ?? []).map((r) => r.replace(/\s+/g, ' '));
  check(said.length === 5 && /Connect Claude Code/.test(said[0]) && /connected by the EDGE plugin \(plugin:edge:edgefx\)/.test(said[0]) && /Connect Codex/.test(said[1]) && /Copy the Codex command/.test(said[2]) && /Copy a JSON entry/.test(said[3]) && /Reveal the server file/.test(said[4]),
    `Connect an Assistant: Claude Code connected by the plugin (no copy row), Codex, then the rows for any client: ${said.map((r) => r.slice(0, 70)).join(' | ')}`);
  const t0 = Date.now();
  const kinds = await until(`(() => { const r = ${rows}; return r.includes('Explosions') ? r : null; })()`, 240);
  check(kinds, `the game's effects are listed by kind (${((Date.now() - t0) / 1000).toFixed(0)} s the first time): ${(kinds ?? []).slice(0, 4).join(', ')}`);
  await wait(800);
  await shoot('list.png');

  // A view's buttons show once the mouse is over it.
  const over = await until(`(() => { const r = ${pane('Effects')}?.getBoundingClientRect(); return r ? { x: r.x + 60, y: r.y + 60 } : null; })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  check(await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Search..."]')`), 'Search... opens');
  await until("document.querySelector('.quick-input-widget input')?.offsetParent && document.activeElement?.closest('.quick-input-widget') ? true : null");
  await send('Input.insertText', { text: 'lib fire medium' });
  await wait(500);
  await shoot('find.png');
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  const found = await until(`(() => { const r = ${rows}; return r.includes('lib_fire_medium') ? r : null; })()`);
  check(found, `and leaves the ones with those words: ${(found ?? []).join(', ')}`);
  // The magnifier is filled while a search is on (the owner's rule for every EDGE tool, 2026-12-28), from EDGEfx's own font.
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  const glass = await run(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Search..."]')?.className ?? ''`);
  check(/codicon-edgefx-search-filled/.test(glass), `the magnifier is filled while the search is on: ${glass}`);
  // Filter narrows the search's hits in place, both show above the rows, and clearing one keeps the other.
  // The state in full on the line above the rows, a short word in the header (the owner's word for every tool, 2026-12-26).
  const described = (view) => `${pane(view)}?.querySelector('.pane-header .description')?.innerText ?? ''`;
  const stateLine = (view) => `${pane(view)}?.querySelector('.message')?.innerText ?? ''`;
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  check(await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Filter..."]')`), 'Filter... opens');
  await type('badlands');
  const narrowed = await until(`(() => { const r = ${rows}; return r.includes('lib_fire_medium_badlands') && !r.includes('lib_fire_medium') ? r : null; })()`);
  const both = await run(stateLine('Effects'));
  const short = await run(described('Effects'));
  check(narrowed && /Search "lib fire medium": 4 found/.test(both) && /Filter "badlands": 1 of 4/.test(both) && short === 'search · filter', `and narrows the hits, both in full above the rows, short in the header: ${both} | ${short} | ${(narrowed ?? []).join(', ')}`);
  // The funnel is filled while a filter is on, and empty again after (the owner's rule for every EDGE tool, 2026-12-25).
  const funnel = `${pane('Effects')}?.querySelector('.action-label[aria-label^="Filter..."]')?.className ?? ''`;
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  const filled = await run(funnel);
  check(/codicon-filter-filled/.test(filled), `the funnel is filled while the filter is on: ${filled}`);
  // A kind folded under the filter stays folded as the words change and after the Clear (the owner's rule of 2026-12-25;
  // EDGEweb's run of 2026-12-28 found Effects opening it again).
  const fireRow = `[...(${pane('Effects')}?.querySelectorAll('.monaco-list-row') ?? [])].find((e) => e.querySelector('.label-name')?.innerText === 'Fire')`;
  await click(`${fireRow}?.querySelector('.monaco-tl-twistie')`);
  await until(`${fireRow}?.getAttribute('aria-expanded') === 'false' || null`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Filter..."]')`);
  await type('badlands medium');
  await until(`/Filter "badlands medium"/.test(${stateLine('Effects')}) || null`);
  await wait(600);
  const fireNow = await run(`[${fireRow}?.getAttribute('aria-expanded'), ${rows}.includes('lib_fire_medium_badlands')]`);
  check(fireNow?.[0] === 'false' && fireNow[1] === false, `Effects: a kind folded under the filter stays folded when the words change: ${JSON.stringify(fireNow)}`);
  check(await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Clear the Filter"]')`), 'Clear the Filter');
  await until(`!/Filter/.test(${stateLine('Effects')}) || null`);
  await wait(600);
  check(await run(`${fireRow}?.getAttribute('aria-expanded')`) === 'false', 'and stays folded after the Clear');
  await click(`${fireRow}?.querySelector('.monaco-tl-twistie')`); // opened again by hand, for what follows
  const back = await until(`(() => { const r = ${rows}; return r.includes('lib_fire_medium') && r.includes('lib_fire_medium_badlands') ? r : null; })()`);
  const left = await run(stateLine('Effects'));
  check(back && !/filter/.test(await run(described('Effects'))) && /^Search "lib fire medium": 4 found$/.test(left.trim()), `and the search's hits are back, the line says the search alone: ${left} | ${(back ?? []).join(', ')}`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  const empty = await run(funnel);
  check(/codicon-filter\b/.test(empty) && !/codicon-filter-filled/.test(empty), `and empty again after: ${empty}`);

  // A broad filter, its kinds folded since it leaves many, narrowed to one match: the match's kind opens, though the
  // words changed under one filter (EDGEweb's run of 2026-12-28 found it staying folded). Without the search, then it back.
  await key('F1');
  await type('>EDGEfx: Clear the Search');
  await until(`!/Search/.test(${stateLine('Effects')}) || null`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Filter..."]')`);
  await type('medium');
  const broad = await until(`(() => { const m = /Filter "medium": (\\d+)/.exec(${stateLine('Effects')}); return m && Number(m[1]) > 60 ? Number(m[1]) : null; })()`);
  await wait(600);
  const broadFire = await run(`${fireRow}?.getAttribute('aria-expanded')`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Filter..."]')`);
  await type('medium badlands');
  const narrowFire = await until(`(${fireRow}?.getAttribute('aria-expanded') === 'true' && ${rows}.includes('lib_fire_medium_badlands')) || null`);
  check(broad && broadFire === 'false' && narrowFire, `a broad filter (${broad} found, Fire ${broadFire === 'false' ? 'folded' : broadFire}) narrowed to one: its kind opens over the match`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Clear the Filter"]')`);
  await until(`!/Filter/.test(${stateLine('Effects')}) || null`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over });
  await wait(300);
  await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Search..."]')`);
  await type('lib fire medium');
  await until(`(() => { const r = ${rows}; return r.includes('lib_fire_medium') ? r : null; })()`);

  check(await click("[...document.querySelectorAll('.sidebar .monaco-list-row')].find((e) => e.querySelector('.label-name')?.innerText === 'lib_fire_medium')"), 'a click on one');
  // The page is a frame in a webview, which is a target of its own.
  let inner;
  for (let i = 0; i < 40 && !inner; i++) {
    const targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json());
    for (const t of targets.filter((x) => /^vscode-webview:/.test(x.url))) {
      const s = new WebSocket(t.webSocketDebuggerUrl);
      await new Promise((ok) => { s.onopen = ok; s.onerror = ok; });
      let m = 0;
      const answers = new Map();
      s.onmessage = (e) => { const a = JSON.parse(e.data); answers.get(a.id)?.(a); answers.delete(a.id); };
      const evaluate = (expression) => new Promise((ok) => { const id = ++m; answers.set(id, (a) => ok(a.result?.result?.value)); s.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); setTimeout(() => ok(undefined), 3000); });
      if (await evaluate("!!document.getElementById('active-frame')?.contentDocument?.querySelector('main h1')")) { inner = evaluate; break; }
      s.close();
    }
    if (!inner) await wait(500);
  }
  check(inner, 'opens its page');
  if (inner) {
    const doc = "document.getElementById('active-frame').contentDocument";
    const page = await inner(`(() => { const d = ${doc}; return { h1: d.querySelector('h1').innerText, summary: d.querySelector('.summary').innerText, rows: d.querySelectorAll('table.timeline tbody tr').length, emitters: d.querySelectorAll('.emitter').length, first: d.querySelector('.emitter p').innerText }; })()`);
    check(page.rows === 2 && page.emitters === 7, `${page.h1}: ${page.summary} ${page.rows} on the timeline, ${page.emitters} emitters`);
    check(/a second/.test(page.first), `an emitter in words: ${page.first}`);
    let loaded;
    for (let i = 0; i < 40 && !loaded?.done; i++) { await wait(500); loaded = await inner(`(() => { const l = [...${doc}.querySelectorAll('img[data-picture]')]; return { done: l.length > 0 && l.every((x) => x.complete && x.naturalWidth > 0), n: l.length, size: l[0]?.naturalWidth }; })()`); }
    check(loaded?.done, `its picture sheets load (${loaded?.n}, the first ${loaded?.size} wide)`);
    await inner(`(() => { const d = ${doc}; d.querySelector('[data-ahead]').value = '8'; d.querySelector('[data-do="play"]').click(); })()`);
    for (let i = 0; i < 20 && asked.length < 2; i++) await wait(250);
    const sent = asked.find((a) => a.call === 'play');
    check(sent?.args[0].path.endsWith('lib_fire_medium.effect') && sent.args[0].ahead === 8, `Play asks the game for it, 8 m ahead: ${asked.map((a) => a.call).join(', ')}`);
    await wait(400);
    const lit = (which, at = 0) => inner(`${doc}.querySelectorAll('[data-do="${which}"]')[${at}].classList.contains('on')`);
    check(await lit('play'), 'the Play button stays lit while it plays');
    check(/plays 8 m in front of V/.test(await inner(`${doc}.querySelector('.said').innerText`) ?? ''), 'and the page says so');
    await inner(`${doc}.querySelector('[data-do="stop"]').click()`);
    for (let i = 0; i < 20 && !asked.some((a) => a.call === 'stop'); i++) await wait(250);
    check(asked.some((a) => a.call === 'stop'), 'Stop asks it to stop');
    await wait(300);
    check(!(await lit('play')), 'and the Play button is no longer lit');

    // The buttons answer the mouse: pointed at, and held down (let go beside it, so nothing is asked).
    const spot = async (selector) => {
      const frame = await run("(() => { const r = [...document.querySelectorAll('iframe.webview')].map((x) => x.getBoundingClientRect()).filter((x) => x.width > 0).sort((a, b) => b.width - a.width)[0]; return r && { x: r.x, y: r.y }; })()"); // the widest: Create is one too, in the side bar
      const r = await inner(`(() => { const b = ${doc}.querySelector('${selector}').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
      return { x: frame.x + r.x, y: frame.y + r.y };
    };
    const look = (selector) => inner(`(() => { const s = getComputedStyle(${doc}.querySelector('${selector}')); return { border: s.borderColor, fill: s.backgroundColor, ring: s.boxShadow }; })()`);
    for (const selector of ['[data-do="clone"]', '[data-do="play"]']) {
      const at = await spot(selector);
      const still = await look(selector);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
      await wait(250);
      const over = await look(selector);
      await shoot(`hover-${selector.slice(10, -2)}.png`);
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...at, button: 'left', clickCount: 1 });
      await wait(250);
      const held = await look(selector);
      await shoot(`press-${selector.slice(10, -2)}.png`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y + 140, button: 'left' });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y + 140, button: 'left', clickCount: 1 });
      check(over.border === 'rgb(252, 238, 10)' && over.fill !== still.fill && held.fill !== over.fill && !held.ring.includes('inset'), `${selector} lights up when pointed at, and its fill changes when pressed: ${[still, over, held].map((s) => `${s.border} ${s.fill} ${s.ring}`).join(' / ')}`);
    }

    // A script's click shows too, at once, and passes quickly.
    const flash = await inner(`(() => { const b = ${doc}.querySelector('[data-do="copy"]'), s = () => getComputedStyle(b).backgroundColor, still = s(), t = performance.now(); b.click(); const hit = s(); const look = () => { if (b.classList.contains('hit')) setTimeout(look, 4); else b.dataset.took = Math.round(performance.now() - t); }; look(); return { still, hit }; })()`);
    await wait(500);
    const took = Number(await inner(`${doc}.querySelector('[data-do="copy"]').dataset.took`));
    check(flash.hit !== flash.still && took >= 90 && took < 200, `a script's click shows at once, for ${took} ms: ${flash.still} to ${flash.hit}`);

    // Solo: the effect packed with one emitter making particles, swapped in, and played from there.
    asked.length = 0;
    // Five quick presses, as a hand does that sees no answer: one goes to the game.
    await inner(`(() => { const b = ${doc}.querySelectorAll('[data-do="solo"]')[2]; for (let i = 0; i < 5; i++) b.click(); return true; })()`);
    for (let i = 0; i < 60 && !asked.some((a) => a.call === 'play'); i++) await wait(250);
    const swapped = asked.find((a) => a.call === 'swap')?.args[0] ?? '';
    check(/edgefx_try\.archive$/.test(swapped) && fs.existsSync(swapped), `Play This packs EDGEfx's archive and swaps it in: ${path.basename(swapped)}`);
    check(asked.find((a) => a.call === 'play')?.args[0].path === 'edgefx\\try\\playing.effect', `and plays it under edgefx\\try: ${asked.map((a) => a.call).join(', ')}`);
    await wait(400);
    check(asked.filter((a) => a.call === 'swap').length === 1, 'five quick presses send it once');
    check(await lit('solo', 2), 'and that emitter\'s button is lit');
    check(/^Only fire_area_sucked plays/.test(await inner(`${doc}.querySelector('.said').innerText`) ?? ''), 'and the page says which emitter plays');
    await wait(500);
    await shoot('page.png');

    await inner(`${doc}.querySelector('[data-do="check"]').click()`);
    const checked = await until("[...document.querySelectorAll('.tabs-container .tab')].map((t) => t.getAttribute('aria-label') ?? '').find((l) => /^Check: /.test(l)) ?? null");
    check(checked, `Check the Packed Copy opens its report: ${checked}`);
    const said = await frame("document.getElementById('active-frame')?.contentDocument?.querySelector('table.check')?.closest('main')?.querySelector('.summary')?.innerText");
    check(/The game plays what the editor shows, for all 7 emitters/.test(said ?? ''), `and the report is there to read: ${said}`);
    await shoot('check.png');

    // The Desk, the project and the Library.
    await inner(`${doc}.querySelector('[data-do="clone"]').click()`);
    if (SHOTS) { await until("document.querySelector('.quick-input-widget input')?.offsetParent ? true : null"); await run("document.activeElement.select?.()"); await send('Input.insertText', { text: 'My Blue Fire' }); await wait(500); await shoot('clone.png'); }
    await type('My Blue Fire');
    const desk = path.join(T, 'local', 'EDGEfx', 'desk', 'my_blue_fire.effect.asset');
    check(await until(`${rowsOf('Desk')}.some((e) => e.querySelector('.label-name')?.innerText === 'My Blue Fire') || null`), 'Clone to the Desk puts a copy on the Desk, under the name typed');
    check(fs.existsSync(path.join(desk, 'source', 'archive', 'edgefx', 'my_blue_fire.effect')), 'with its file at a game path of its own');
    let own;
    for (let i = 0; i < 20 && own?.h1 !== 'My Blue Fire'; i++) { await wait(500); own = await inner(`(() => { const d = ${doc}; return d.querySelector('h1') && { h1: d.querySelector('h1').innerText, kind: d.querySelector('.kind').innerText, emitters: d.querySelectorAll('.emitter').length, play: !!d.querySelector('[data-do="play"]') }; })()`); }
    check(own?.h1 === 'My Blue Fire' && own.emitters === 7 && own.play, `its page reads the copy: ${own?.kind}, ${own?.emitters} emitters, with Play`);
    asked.length = 0;
    await inner(`${doc}.querySelector('[data-do="play"]').click()`);
    for (let i = 0; i < 60 && !asked.some((a) => a.call === 'play'); i++) await wait(250);
    check(asked.some((a) => a.call === 'swap') && asked.find((a) => a.call === 'play')?.args[0].path === 'edgefx\\try\\playing.effect', `Play on the copy tries it in the game: ${asked.map((a) => `${a.call} ${a.args?.[0]?.path ?? ''}`).join(', ')}`);

    // From the copy's own row: Stop is in the status bar and on the row while it plays, and gone after.
    const bar = "[...document.querySelectorAll('.statusbar-item')].find((e) => /^Stop My Blue Fire$/.test(e.innerText.trim()))";
    check(await until(`!!${bar} || null`), 'while it plays, the status bar says Stop My Blue Fire');
    await wait(400);
    await shoot('play.png');
    asked.length = 0;
    check(await rowButton('Desk', 'My Blue Fire', 'Stop What Plays in the Game'), 'and its row on the Desk has Stop');
    for (let i = 0; i < 20 && !asked.some((a) => a.call === 'stop'); i++) await wait(250);
    check(asked.some((a) => a.call === 'stop') && await until(`!${bar} || null`), 'which stops it, and the status bar clears');
    const placed = path.join(T, 'local', 'EDGEfx', 'rednode');
    check(fs.readFileSync(path.join(placed, 'service.mjs')).equals(fs.readFileSync(path.join(repo, 'rednode', 'service.mjs'))), 'the app for REDnode is at its fixed place');

    // Change... on the copy: twice the size, on every emitter, saved in place, its version raised.
    await inner(`${doc}.querySelector('[data-do="change"]').click()`);
    if (SHOTS) { await until("document.querySelector('.quick-input-widget .monaco-list-row') ? true : null"); await wait(500); await shoot('change.png'); }
    await type('Bigger');
    await type('2');
    await type('Every emitter');
    const version = () => { try { return JSON.parse(fs.readFileSync(path.join(desk, 'asset.json'), 'utf8')).version; } catch { return 0; } };
    for (let i = 0; i < 60 && version() !== 2; i++) await wait(250);
    const toast = await until("[...document.querySelectorAll('.notification-toast')].map((e) => e.innerText).find((t) => /emitters changed/.test(t)) ?? null");
    check(version() === 2 && /size times 2/.test(toast ?? ''), `Change... makes it twice the size and saves it, version 2: ${(toast ?? '').split('\n')[0]}`);

    // Colour... on the copy: the wheel, blue by its name, saved and played.
    await wait(500);
    asked.length = 0;
    await inner(`${doc}.querySelector('[data-do="colour"]').click()`);
    await wait(300);
    const wheel = await inner(`(() => { const d = ${doc}.querySelector('dialog.colour'); d.querySelector('[data-hex][title="blue"]').click(); return { open: d.open, hex: d.querySelector('[name="hex"]').value, now: getComputedStyle(d.querySelector('.now')).backgroundColor, for: d.querySelectorAll('[name="only"] option').length, w: d.querySelector('canvas').width, painted: d.querySelector('canvas').getContext('2d').getImageData(120, 20, 1, 1).data[3] }; })()`);
    check(wheel?.open && wheel.hex === '#286eff' && wheel.now === 'rgb(40, 110, 255)' && wheel.painted === 255, `Colour... opens a wheel, and a named colour is taken: ${JSON.stringify(wheel)}`);
    await wait(200);
    await shoot('wheel.png');
    await inner(`${doc}.querySelector('[data-pick="play"]').click()`);
    for (let i = 0; i < 60 && !asked.some((a) => a.call === 'play'); i++) await wait(250);
    check(version() === 3 && asked.some((a) => a.call === 'play'), `Save and Play saves it, version ${version()}, and plays it`);

    // Picture...: the gallery of the sheets that fit, one of the game's, then an image of one's own.
    await inner(`${doc}.querySelectorAll('[data-do="picture"]')[0].click()`);
    const P = "document.getElementById('active-frame')?.contentDocument?.querySelector('main.picture')";
    let gallery;
    for (let i = 0; i < 30 && !(gallery?.loaded >= 2); i++) { await wait(400); gallery = await frame(`(() => { const m = ${P}; return m && { cards: m.querySelectorAll('.card').length, loaded: [...m.querySelectorAll('.card img')].filter((x) => x.naturalWidth > 0).length, which: m.querySelector('.which').innerText, how: m.querySelector('[name="how"]').value }; })()`); }
    check(gallery?.cards > 50 && gallery.loaded >= 2, `Picture... opens the sheets that fit: ${JSON.stringify(gallery)}`);
    asked.length = 0;
    const chose = await frame(`(() => { const m = ${P}; const b = [...m.querySelectorAll('.card')].find((x) => x.dataset.sheet.endsWith('fx_smoke_puff_8x8.xbm')); b.click(); const r = { which: m.querySelector('.which').innerText, columns: m.querySelector('[name="columns"]').value, number: m.querySelector('[name="number"]').value }; m.querySelector('[data-picture="play"]').click(); return r; })()`);
    for (let i = 0; i < 60 && !asked.some((a) => a.call === 'play'); i++) await wait(250);
    const holds = (text) => fs.readFileSync(path.join(desk, 'source', 'archive', 'edgefx', 'my_blue_fire.effect')).includes(text);
    check(chose?.columns === '8' && holds('fx_smoke_puff_8x8.xbm') && asked.some((a) => a.call === 'play'), `a sheet of the game is taken, saved and played: ${JSON.stringify(chose)}`);
    await wait(600);
    await shoot('picture.png');
    const image = path.join(T, 'work', 'ring_2x2.png');
    fs.copyFileSync(path.join(repo, ...["docs","assets","brand","icon.png"]), image);
    await frame(`(() => { const m = ${P}; m.querySelector('[data-picture="own"]').click(); return true; })()`);
    await type(image);
    let mine;
    for (let i = 0; i < 20 && !/ring_2x2/.test(mine ?? ''); i++) { await wait(300); mine = await frame(`(() => { const m = ${P}; return m && m.querySelector('.which').innerText + ' ' + m.querySelector('[name="columns"]').value; })()`); }
    check(/ring_2x2\.png, 4 pictures 2/.test(mine ?? ''), `an image of one's own is taken, its grid from its name: ${mine}`);
    asked.length = 0;
    await frame(`(() => { const m = ${P}; m.querySelector('[data-picture="play"]').click(); return true; })()`);
    for (let i = 0; i < 60 && !asked.some((a) => a.call === 'play'); i++) await wait(250);
    check(fs.existsSync(path.join(desk, 'source', 'archive', 'edgefx', 'my_blue_fire_picture.xbm')) && holds('my_blue_fire_picture.xbm') && asked.some((a) => a.call === 'play'), 'it becomes a texture beside the effect, and the effect plays with it');

    let shows;
    for (let i = 0; i < 20 && !shows?.width; i++) { await wait(300); shows = await inner(`(() => { const x = ${doc}.querySelector('img[data-picture$="my_blue_fire_picture.xbm"]'); return x && { width: x.naturalWidth, alt: x.alt }; })()`); }
    check(shows?.width > 0, `and its own page shows it: ${JSON.stringify(shows)}`);
    const hides = await frame(`(() => { const m = ${P}; if (!m) return; const h = m.querySelector('[name="how"]'), n = m.querySelector('.number'), see = (v) => { h.value = v; h.dispatchEvent(new Event('input')); return getComputedStyle(n).display !== 'none'; }; return [see('one'), see('speed')].join(); })()`);
    check(hides === 'false,true', 'a number is asked for only where there is one to give');

    // A new name, and back.
    check(await menuItem('Desk', 'My Blue Fire', 'Rename...'), 'Rename... is in the row\'s menu');
    await type('Other Name');
    check(await until(`${rowsOf('Desk')}.some((e) => e.querySelector('.label-name')?.innerText === 'Other Name') || null`) && !fs.existsSync(desk), 'and gives it the new name, its folder too');
    check(await menuItem('Desk', 'Other Name', 'Rename...'), 'and again');
    await type('My Blue Fire');
    check(await until(`${rowsOf('Desk')}.some((e) => e.querySelector('.label-name')?.innerText === 'My Blue Fire') || null`) && fs.existsSync(path.join(desk, 'source', 'archive', 'edgefx', 'my_blue_fire.effect')), 'back to the first');
    check(fs.existsSync(path.join(desk, 'source', 'archive', 'edgefx', 'my_blue_fire_picture.xbm')), 'its picture with it');

    check(await until(`/No REDcode project is open/.test(${pane('Project')}?.innerText) || null`), 'with no project open, the Project view says so');
    await key('F1');
    await type('>Smoke: Open the Project');
    check(await until(`/has no effects yet/.test(${pane('Project')}?.innerText) || null`), 'with one open, it says the project has no effects');
    check(await rowButton('Desk', 'My Blue Fire', 'Add to Project'), 'Add to Project, on the Desk');
    check(await until(`${rowsOf('Project')}.some((e) => e.querySelector('.label-name')?.innerText === 'my_blue_fire') || null`), 'shows the effect in the Project view');
    const taken = path.join(mod, 'source', 'archive', 'smoke_mod', 'fx', 'my_blue_fire.effect');
    check(fs.existsSync(taken) && fs.readFileSync(taken).includes('smoke_mod\\fx\\my_blue_fire.particle'), "under the mod's own name, its particles too");

    // In place of the game's own: one from the Desk, then every one the search found, in one colour.
    const taken2 = path.join(mod, 'source', 'archive', 'base', 'fx', '_library', 'fire');
    check(await menuItem('Desk', 'My Blue Fire', "Replace the Game's Own"), "Replace the Game's Own, on the Desk");
    check(await dialog("Replace the Game's Own"), 'asks first');
    for (let i = 0; i < 40 && !fs.existsSync(path.join(taken2, 'lib_fire_medium.effect')); i++) await wait(250);
    check(fs.existsSync(path.join(taken2, 'lib_fire_medium.effect')) && fs.readFileSync(path.join(taken2, 'lib_fire_medium.effect')).includes('edgefx\\own\\base_fx_library_fire_lib_fire_medium.particle'), "and it is in the project at the game's own path, its particles under a name of their own");
    const over2 = await until(`(() => { const r = ${pane('Effects')}?.getBoundingClientRect(); return r ? { x: r.x + 60, y: r.y + 60 } : null; })()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...over2 });
    await wait(300);
    check(await click(`${pane('Effects')}?.querySelector('.action-label[aria-label^="Recolour All Found"]')`), 'Recolour All Found as a Group, whatever row is selected');
    const g = "document.getElementById('active-frame')?.contentDocument?.querySelector('main.group')";
    const group = await frame(`(() => { const m = ${g}; return m && { rows: m.querySelectorAll('tr[data-key]').length, count: m.querySelector('.count').innerText }; })()`);
    check(group?.rows === 4 && group.count === '4', `its page has them: ${JSON.stringify(group)}`);
    await frame(`(() => { const m = ${g}; if (!m) return; m.querySelector('[data-hex][title="green"]').click(); m.querySelector('[data-pick="group"]').click(); return true; })()`);
    await type('On the Desk');
    await type(null); // the name it suggests
    let results;
    for (let i = 0; i < 40 && !(results?.length === 4 && results.every(Boolean)); i++) { await wait(400); results = await frame(`(() => { const m = ${g}; return m && [...m.querySelectorAll('.result')].map((r) => r.innerText); })()`); }
    check(results?.every((r) => /emitters/.test(r)), `it asks where, and all four are made: ${results?.join(' | ')}`);
    const folder = path.join(T, 'local', 'EDGEfx', 'desk', 'Recoloured green');
    check(fs.existsSync(folder) && fs.readdirSync(folder).length === 4 && await until(`${rowsOf('Desk')}.some((e) => e.querySelector('.label-name')?.innerText === 'lib_fire_medium_stronger') || null`), 'in a folder on the Desk, which is opened and shows them');
    await shoot('group.png');
    if (SHOTS) {
      // The folder's picture is of the Desk: its lower edge is dragged down so all of the folder shows, as a person
      // would, then put back, and the mouse leaves the rows.
      const drag = async (x, from, to) => {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y: from });
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y: from, button: 'left', clickCount: 1 });
        for (let k = 1; k <= 8; k++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y: from + ((to - from) * k) / 8, button: 'left' });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y: to, button: 'left', clickCount: 1 });
        await wait(600);
      };
      const edge = await run(`(() => { const r = ${header('Project')}?.getBoundingClientRect(); return r && { x: r.x + 120, y: Math.round(r.top) - 1 }; })()`);
      if (edge) await drag(edge.x, edge.y, edge.y + 160);
      const moved = await run(`Math.round(${header('Project')}?.getBoundingClientRect().top ?? 0) - 1`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1000, y: 600 });
      await wait(600);
      await shoot('folder.png');
      if (edge && moved > edge.y) await drag(edge.x, moved, edge.y);
    } else await shoot('folder.png');
    // The Desk's Filter keeps a folder while it holds one it keeps, opens it, and says when it leaves nothing.
    const deskRows = `${rowsOf('Desk')}.map((e) => e.querySelector('.label-name')?.innerText ?? e.innerText.trim())`;
    const overDesk = async () => { const o = await until(`(() => { const r = ${pane('Desk')}?.getBoundingClientRect(); return r ? { x: r.x + 60, y: r.y + 40 } : null; })()`); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...o }); await wait(300); };
    await overDesk();
    check(await click(`${pane('Desk')}?.querySelector('.action-label[aria-label^="Filter..."]')`), "the Desk's Filter... opens");
    await type('stronger');
    const onDesk = await until(`(() => { const r = ${deskRows}; return r.includes('lib_fire_medium_stronger') && !r.includes('My Blue Fire') ? r : null; })()`);
    check(onDesk && onDesk.includes('Recoloured green') && onDesk.length === 2 && /Filter "stronger": 1 of \d+/.test(await run(stateLine('Desk'))) && /filter/.test(await run(described('Desk'))), `and keeps the folder with the one it holds, and says so above the rows: ${(onDesk ?? []).join(', ')} | ${await run(stateLine('Desk'))}`);
    // A row folded by hand while filtering stays folded as the words change and after the Clear, until a new filter finds
    // something in it (the owner's rule for every EDGE tool, 2026-12-25). The folder was open before this filter.
    const greenRow = `${rowsOf('Desk')}.find((e) => e.querySelector('.label-name')?.innerText === 'Recoloured green')`;
    const greenOpen = `${greenRow}?.getAttribute('aria-expanded')`;
    await click(`${greenRow}?.querySelector('.monaco-tl-twistie')`);
    check(await until(`${greenOpen} === 'false' || null`), 'a folder folded by hand under the filter');
    await overDesk();
    await click(`${pane('Desk')}?.querySelector('.action-label[aria-label^="Filter..."]')`);
    await type('stronger green');
    await until(`/Filter "stronger green"/.test(${stateLine('Desk')}) || null`);
    await wait(600);
    const folds = await run(`[${greenOpen}, ${deskRows}.join()]`);
    check(folds?.[0] === 'false' && !folds[1].includes('lib_fire_medium_stronger'), `stays folded when the words change: ${JSON.stringify(folds)}`);
    await overDesk();
    await click(`${pane('Desk')}?.querySelector('.action-label[aria-label^="Filter..."]')`);
    await type('nothing has this');
    const none = await until(`(() => { const r = ${deskRows}; return r.length === 1 && /No effect on the Desk has "nothing has this"/.test(r[0]) ? r : null; })()`);
    check(none, `and says so when it leaves nothing: ${(none ?? []).join(' | ')}`);
    await overDesk();
    check(await click(`${pane('Desk')}?.querySelector('.action-label[aria-label^="Clear the Filter"]')`) && await until(`${deskRows}.includes('My Blue Fire') || null`), 'and Clear the Filter shows them all');
    await wait(400);
    check(await run(greenOpen) === 'false', 'the folder folded under the filter, hidden by other words, is still folded after the Clear');
    await overDesk();
    await click(`${pane('Desk')}?.querySelector('.action-label[aria-label^="Filter..."]')`);
    await type('stronger');
    check(await until(`(${greenOpen} === 'true' && ${deskRows}.includes('lib_fire_medium_stronger')) || null`), 'a new filter that finds something in it opens it');
    await overDesk();
    await click(`${pane('Desk')}?.querySelector('.action-label[aria-label^="Clear the Filter"]')`);
    await until(`${deskRows}.includes('My Blue Fire') || null`);
    await wait(400);
    check(await run(greenOpen) === 'false', 'and after its Clear it is folded again, as before that filter');
    check(await menuItem('Desk', 'Recoloured green', "Replace the Game's Own"), "Replace the Game's Own, on the folder");
    check(await dialog("Replace the Game's Own"), 'asks once for all');
    for (let i = 0; i < 40 && fs.readdirSync(taken2).filter((f) => f.endsWith('.effect')).length < 4; i++) await wait(250);
    check(fs.readdirSync(taken2).filter((f) => f.endsWith('.effect')).length === 4, 'and all four are in the project');
    check(await rowButton('Desk', 'Recoloured green', 'Remove from the Desk') && await dialog('Cancel') && fs.existsSync(folder), 'removing the folder asks, and Cancel leaves it');

    if (await run(greenOpen) === 'true') { await click(`${greenRow}?.querySelector('.monaco-tl-twistie')`); await wait(400); } // closed, or it hides the rows below it
    check(await rowButton('Desk', 'My Blue Fire', 'Add to Library'), 'Add to Library, on the Desk');
    await type(null); // the top folder
    await type(null); // right in it
    const kept = path.join(library, 'my_blue_fire.effect.asset', 'asset.json');
    check(await until(`${rowsOf('Library')}.some((e) => e.querySelector('.label-name')?.innerText === 'My Blue Fire') || null`) && fs.existsSync(kept), 'shows it in the Library view');
    check(await rowButton('Library', 'My Blue Fire', 'Add to Project'), 'Add to Project, in the Library');
    check(await dialog('Replace'), 'asks before it writes over the project\'s');
    const note = () => { try { return JSON.parse(fs.readFileSync(path.join(mod, 'source', 'library.json'), 'utf8')).items; } catch { return []; } };
    for (let i = 0; i < 20 && !note().length; i++) await wait(250);
    check(note()[0]?.by === 'edgefx' && note()[0].version === 1, `and notes where it came from: ${note()[0]?.path}`);
    check(await rowButton('Desk', 'My Blue Fire', 'Add to Library') && await dialog('Replace'), 'Add to Library again asks, and replaces it');
    check(await until(`${rowsOf('Project')}.some((e) => /newer in the Library \\(v2\\)/.test(e.innerText)) || null`), 'the Project view says the Library has a newer one');
    await wait(500);
    await shoot('work.png');
    check(await rowButton('Project', 'my_blue_fire', 'Refresh from Library') && await dialog('Refresh'), 'Refresh from Library asks');
    for (let i = 0; i < 20 && note()[0]?.version !== 2; i++) await wait(250);
    check(note()[0]?.version === 2 && await until(`${rowsOf('Project')}.every((e) => !/newer/.test(e.innerText)) || null`), 'and takes version 2');
    check(await until("[...document.querySelectorAll('.notification-toast')].some((e) => /is now the Library.s version 2/.test(e.innerText)) || null"), 'and says so');
    check(await rowButton('Desk', 'My Blue Fire', 'Remove from the Desk') && await dialog('Cancel') && fs.existsSync(desk), 'Remove from the Desk asks, and Cancel leaves it');

    // Create: from words, then without.
    await key('F1');
    await type('>EDGEfx: New Effect');
    await wait(800);
    await frame(`(() => { const m = ${create}; if (!m) return; m.querySelector('[data-create="key"]').click(); return true; })()`);
    const fill = (name, value) => `(() => { const m = ${create}; if (!m) return; const x = m.querySelector('[name="${name}"]'); x.value = ${JSON.stringify(value)}; x.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`;
    await frame(fill('words', 'green smoke rising from a vent'));
    let form;
    for (let i = 0; i < 20 && form?.start !== 'rising'; i++) { await wait(200); form = await frame(`(() => { const m = ${create}; return m && { start: m.querySelector('[name="start"]').value, colour: m.querySelector('[name="colour"]').value, make: m.querySelector('[data-create="words"]').hidden ? '' : m.querySelector('[data-create="words"]').innerText + ': ' + m.querySelector('[data-create="words"]').title }; })()`); }
    check(form?.start === 'rising' && form.colour === 'green' && form.make.startsWith('Generate: Costs about $0.11'), `the words fill in the form, and the tooltip has the price: ${JSON.stringify(form)}`);
    await createAlone('create.png');
    await frame(`(() => { const b = ${create}?.querySelector('[data-create="words"]'); if (!b) return; b.click(); b.click(); return true; })()`);
    const words = path.join(T, 'local', 'EDGEfx', 'desk', 'green_smoke_rising_vent.effect.asset');
    for (let i = 0; i < 60 && !fs.existsSync(path.join(words, 'asset.json')); i++) await wait(250);
    const ofWords = (f) => path.join(words, 'source', 'archive', 'edgefx', f);
    check(fs.existsSync(ofWords('green_smoke_rising_vent.effect')) && fs.existsSync(ofWords('green_smoke_rising_vent_picture.xbm')), 'Generate puts the effect on the Desk with its picture');
    check(drawn.length === 1 && drawn[0].auth === 'Bearer sk-smoke' && /Each cell shows green smoke rising from a vent/.test(drawn[0].prompt), `two quick presses draw, and pay, once (${drawn.length})`);
    let its;
    for (let i = 0; i < 30 && !its; i++) { await wait(300); its = await frame("(() => { const d = document.getElementById('active-frame')?.contentDocument; const h = d?.querySelector('h1')?.innerText; const x = d?.querySelector('img[data-picture$=\"green_smoke_rising_vent_picture.xbm\"]'); return h === 'Green Smoke Rising Vent' && x?.naturalWidth ? d.querySelector('.summary').innerText + ' ' + d.querySelector('.emitter p').innerText : null; })()"); }
    check(/until it is stopped/.test(its ?? ''), `and its page opens, with the picture: ${its}`);
    await wait(1500);
    await shoot('created.png');
    await frame(fill('start', 'fire_small'));
    await frame(fill('colour', 'blue'));
    await frame(`(() => { const m = ${create}; if (!m || !m.querySelector('[data-create="words"]').hidden) return; m.querySelector('[data-create="new"]').click(); return true; })()`);
    const second = path.join(T, 'local', 'EDGEfx', 'desk', 'green_smoke_rising_vent_2.effect.asset');
    for (let i = 0; i < 60 && !(fs.existsSync(path.join(second, 'asset.json')) && JSON.parse(fs.readFileSync(path.join(second, 'asset.json'), 'utf8')).version === 2); i++) await wait(250);
    check(fs.existsSync(path.join(second, 'asset.json')) && JSON.parse(fs.readFileSync(path.join(second, 'asset.json'), 'utf8')).version === 2 && drawn.length === 1, 'Create copies a fire of the game, in the colour picked, and draws nothing');

    // From Words..., on the Picture page of that fire.
    let fire;
    for (let i = 0; i < 30 && !fire; i++) { await wait(300); fire = await frame("(() => { const d = document.getElementById('active-frame')?.contentDocument; if (d?.querySelector('h1')?.innerText !== 'Green Smoke Rising Vent 2') return; d.querySelector('[data-do=\"picture\"]').click(); return true; })()"); }
    const of = `(document.getElementById('active-frame')?.contentDocument?.querySelector('main.picture .kind')?.innerText === 'Green Smoke Rising Vent 2' ? ${P} : undefined)`;
    let offered;
    for (let i = 0; i < 30 && !offered; i++) { await wait(300); offered = await frame(`(() => { const m = ${of}; if (!m) return; const s = m.querySelector('.words'); if (s.hidden) m.querySelector('[data-picture="words"]').click(); return { made: m.querySelectorAll('.made .card').length, price: m.querySelector('[data-picture="make"]').title }; })()`); }
    check(offered?.made === 1 && offered.price.startsWith('Costs about $0.11'), `From Words... has the price, and the picture made before is offered: ${JSON.stringify(offered)}`);
    await frame(`(() => { const m = ${of}; if (!m) return; const x = m.querySelector('[name="words"]'); x.value = 'a licking flame'; x.dispatchEvent(new Event('input')); m.querySelector('[data-picture="make"]').click(); return true; })()`);
    let taken3;
    for (let i = 0; i < 40 && !taken3; i++) { await wait(300); taken3 = await frame(`(() => { const m = ${of}; return m && /a licking flame, 64 pictures/.test(m.querySelector('.which').innerText) && m.querySelector('.made .card.on img')?.naturalWidth ? m.querySelector('.which').innerText : null; })()`); }
    check(taken3 && drawn.length === 2, `a new one is drawn, shown and taken: ${taken3}`);
    await wait(500);
    await shoot('words.png');
    await frame(`(() => { const m = ${of}; if (!m) return; m.querySelector('[data-picture="save"]').click(); return true; })()`);
    const flame = path.join(second, 'source', 'archive', 'edgefx', 'green_smoke_rising_vent_2_picture.xbm');
    for (let i = 0; i < 40 && !fs.existsSync(flame); i++) await wait(250);
    check(fs.existsSync(flame), 'and Save puts it in the effect');
    check(!fs.readdirSync(path.join(T, 'local', 'EDGEfx', 'made')).some((f) => fs.readFileSync(path.join(T, 'local', 'EDGEfx', 'made', f)).includes('sk-smoke')), 'the key is in none of the files kept');

    // A copy of one the game ships with two sides that differ: its report says so in plain words, and Fix makes them agree.
    await key('F1');
    await type('>EDGEfx: Search...');
    await type('q113 fake shoots');
    check(await click(`${rowsOf('Effects')}.find((e) => e.querySelector('.label-name')?.innerText === 'q113_fake_shoots')`), 'one whose two sides differ is found');
    await frame("(() => { const d = document.getElementById('active-frame')?.contentDocument; if (d?.querySelector('h1')?.innerText !== 'q113_fake_shoots') return; d.querySelector('[data-do=\"clone\"]').click(); return true; })()");
    await type('Shoots');
    const ofShoots = (what) => `(() => { const d = document.getElementById('active-frame')?.contentDocument; ${what} })()`;
    await frame(ofShoots("if (d?.querySelector('h1')?.innerText !== 'Shoots') return; d.querySelector('[data-do=\"check\"]').click(); return true;"));
    const differs = await frame(ofShoots("const k = d?.querySelector('.kind')?.innerText, s = d?.querySelector('.summary')?.innerText; return /^Does the game/.test(k ?? '') && /does not play/.test(s ?? '') ? s + ' ' + d.querySelector('table.check tbody').innerText.replace(/\\s+/g, ' ') : undefined;"));
    check(/for 1 of 2 emitters\. Life time 0\.4 to 0\.7 s 0\.5 to 1 s/.test(differs ?? ''), `its report says what differs: ${differs}`);
    await wait(500);
    await shoot('differs.png');
    await frame(ofShoots("const b = d?.querySelector('[data-do=\"fix\"]'); if (!b) return; b.click(); return true;"));
    let agrees;
    for (let i = 0; i < 20 && !agrees; i++) { await wait(300); agrees = await frame(ofShoots("const s = d?.querySelector('.summary')?.innerText; return /^The game plays what the editor shows, for all 2/.test(s ?? '') && !d.querySelector('[data-do=\"fix\"]') ? s : undefined;")); }
    check(agrees, `and Fix makes them agree: ${agrees}`);
    await wait(300);
    await shoot('fixed.png');

    // Parts: one of another effect's added, and a light, moved, and taken away again.
    const partsPage = (what) => frame(`(() => { const d = document.getElementById('active-frame')?.contentDocument; if (d?.querySelector('h1')?.innerText !== 'Shoots' || !d.querySelector('.emitter')) return; ${what} })()`);
    const parts = "return { names: [...d.querySelectorAll('.emitter h3')].map((x) => x.childNodes[1].textContent), lights: [...d.querySelectorAll('table.timeline th')].filter((x) => /^Light/.test(x.innerText)).length, starts: [...d.querySelectorAll('[data-begins]')].map((x) => x.value) };";
    const partsAre = async (ok) => { let p; for (let i = 0; i < 30; i++) { p = await partsPage(parts); if (p && ok(p)) return p; await wait(300); } return p; };
    const atFirst = await partsPage(parts);
    check(atFirst?.names.length === 2 && await partsPage("return ['addPart', 'addLight', 'removePart'].every((x) => d.querySelector('[data-do=\"' + x + '\"]')) || 'no'") === true, `a copy's page can add and remove its parts: ${JSON.stringify(atFirst)}`);
    await partsPage("d.querySelector('[data-do=\"addPart\"]').click(); return true;");
    await type("From One of the Game's");
    await type('lib_sparks_impact_small_02');
    await type('sparks_main_cone');
    await type('0.5');
    const more = await partsAre((p) => p.names.length === 3);
    check(more?.names.length === 3 && /^sparks_main_cone/.test(more.names[2]) && more.starts.includes('0.5'), `Add Part... takes one of another effect's: ${JSON.stringify(more)}`);
    await partsPage("d.querySelector('[data-do=\"addLight\"]').click(); return true;");
    await type('Purple');
    await type('0');
    const withLight = await partsAre((p) => p.lights === atFirst.lights + 1);
    check(withLight?.lights === atFirst.lights + 1, 'Add Light... adds one');
    await wait(400);
    await shoot('parts.png');
    await partsPage("d.querySelector('nav.parts').scrollIntoView(); return true;");
    await wait(400);
    await shoot('parts-list.png');
    await partsPage("const x = [...d.querySelectorAll('.emitter [data-begins]')].at(-1); x.value = '0.75'; x.dispatchEvent(new Event('change', { bubbles: true })); return true;");
    const movedTo = await partsAre((p) => p.starts.includes('0.75'));
    check(movedTo?.starts.includes('0.75') && !movedTo.starts.includes('0.5'), `a new start is kept: ${movedTo?.starts}`);
    await partsPage("[...d.querySelectorAll('[data-do=\"removePart\"]')].at(-1).click(); return true;");
    check(await dialog('Remove'), 'Remove asks first');
    const less = await partsAre((p) => p.names.length === 2);
    check(less?.names.join() === atFirst.names.join(), `and takes the part away: ${JSON.stringify(less?.names)} ${await run("[...document.querySelectorAll('.notification-toast')].map((e) => e.innerText).join(' | ')")}`);

    // The game's tab: no button with a REDcode that has none, and one that opens it beside the page with one that has.
    const tabButton = "(() => { const d = document.getElementById('active-frame')?.contentDocument; if (d?.querySelector('h1')?.innerText !== 'Shoots' || !d.querySelector('[data-do=\"play\"]')) return; const b = d.querySelector('[data-do=\"gameTab\"]'); return b && getComputedStyle(b).display !== 'none' ? 'there' : 'none'; })()";
    check(await frame(tabButton) === 'none', 'no Game Tab button while REDcode has no such tab');
    await click(`${rowsOf('Desk')}.find((e) => e.querySelector('.label-name')?.innerText === 'My Blue Fire')`);
    await wait(1500);
    await click(`${rowsOf('Desk')}.find((e) => e.querySelector('.label-name')?.innerText === 'Shoots')`);
    await wait(1500);
    check(await frame(tabButton) === 'none', 'none either on a page drawn before REDcode is ready');
    await key('F1');
    await type(">Smoke: This REDcode Has the Game's Tab");
    let button;
    for (let i = 0; i < 20 && button !== 'there'; i++) { await wait(300); button = await frame(tabButton); }
    check(button === 'there', 'once REDcode can, Game Tab comes by itself');
    await shoot('gametab.png');
    await frame("(() => { const b = document.getElementById('active-frame')?.contentDocument?.querySelector('[data-do=\"gameTab\"]'); if (!b) return; b.click(); return true; })()");
    check(await until("[...document.querySelectorAll('.notification-toast')].some((e) => /game tab: \\[\\{\"beside\":true\\}\\]/.test(e.innerText)) || null"), 'which opens it once, beside the page');

    // Without its app in the game, Play Live offers to install it: here into a REDnode folder of the test's own.
    fs.mkdirSync(path.join(T, 'REDnode'));
    fs.writeFileSync(path.join(T, 'REDnode', 'REDnode.dll'), '');
    noApp = true;
    if (SHOTS) { await key('F1'); await type('>Notifications: Clear All Notifications'); await wait(400); }
    await frame("(() => { const b = document.getElementById('active-frame')?.contentDocument?.querySelector('[data-do=\"play\"]'); if (!b) return; b.click(); return true; })()");
    const toastButton = (text) => `[...document.querySelectorAll('.notification-toast .monaco-button')].find((b) => b.innerText.trim() === '${text}')`;
    await until(`${toastButton('Install App')} ? true : null`);
    await shoot('install.png', true);
    check(await click(toastButton('Install App')), "with no app in the game, Play Live offers Install App");
    check(await dialog('Install App'), 'which asks first');
    const put = path.join(T, 'REDnode', 'apps', 'edgefx');
    for (let i = 0; i < 20 && !fs.existsSync(path.join(put, 'rednode-app.json')); i++) await wait(250);
    check(fs.existsSync(path.join(put, 'rednode-app.json')) && fs.readFileSync(path.join(put, 'service.mjs')).equals(fs.readFileSync(path.join(repo, 'rednode', 'service.mjs'))), "and puts it in REDnode's apps folder");
    noApp = false;

    // The tabs come back after a window reload.
    const titles = "[...document.querySelectorAll('.tabs-container .tab .label-name')].map((e) => e.innerText)";
    const had = await run(titles);
    await key('F1');
    await type('>Developer: Reload Window');
    await wait(4000);
    let back;
    for (let i = 0; i < 40 && !back; i++) { await wait(500); back = await frame("document.getElementById('active-frame')?.contentDocument?.querySelector('main.group, main h1') ? [document.getElementById('active-frame').contentDocument.querySelector('h1').innerText] : null").catch(() => undefined); }
    const now = await until(`(() => { const t = ${titles}; return t.length >= ${had?.length ?? 1} ? t : null; })()`);
    check(back && now?.join() === had?.join(), `after a window reload its tabs are back: ${now?.join(', ')}; one says ${back?.[0]}`);
    await shoot('reloaded.png');
  }
  await Promise.race([send('Browser.close'), wait(1000)]); // it closes without an answer
} catch (err) {
  check(false, err.message);
} finally {
  socket?.close();
  rednode.close();
  images.close();
  await wait(1500);
  if (code.exitCode === null) code.kill();
  rednode.closeAllConnections();
  images.closeAllConnections();
}
log(failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
