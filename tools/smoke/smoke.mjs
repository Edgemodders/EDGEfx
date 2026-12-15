// EDGEfx's smoke test: installs the packaged extension into a VS Code of its own, with a scratch
// profile, and uses it the way a modder does: the game's effects are read into the side bar, one is
// found by a word, its page opens with its pictures, and Play reaches the game. Never the installed
// VS Code. The game's files are really read, through REDbridge and a stand-in REDcode (stub/); the
// running game is a stand-in for REDnode's editor channel, which keeps what it is asked.
//
//   npm run package && npm run smoke
//
// Environment: EFX_CODE (a Code.exe that is not the one in use; default the newest build in
// .vscode-test/ here or in the EDGEdeck repo beside this one), EFX_BRIDGE (REDbridge.exe; default the
// newest one EDGEdeck or REDcode fetched), EFX_GAME (the game folder). Everything it writes is in
// .vscode-test/smoke (git-ignored), with pictures of the window, list.png and page.png.
import { execFileSync, spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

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
fs.rmSync(T, { recursive: true, force: true });
fs.mkdirSync(path.join(T, 'ud', 'User'), { recursive: true });
fs.mkdirSync(path.join(T, 'work'), { recursive: true });
fs.writeFileSync(path.join(T, 'ud', 'User', 'settings.json'), JSON.stringify({
  'security.workspace.trust.enabled': false, 'workbench.startupEditor': 'none', 'telemetry.telemetryLevel': 'off',
  'update.mode': 'none', 'extensions.autoUpdate': false, 'extensions.autoCheckUpdates': false,
}));
const log = (...a) => console.log('[smoke]', ...a);
let failed = 0;
const check = (ok, what) => { log(ok ? 'ok  ' : 'FAIL', what); if (!ok) failed++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Started from a VS Code terminal, these would attach it to that VS Code, or run it as Node.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(VSCODE_|ELECTRON_)/.test(k)));
const asked = [];
const rednode = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', () => {
    const b = body ? JSON.parse(body) : {};
    if (b.call) asked.push(b);
    const app = JSON.parse(fs.readFileSync(path.join(repo, 'rednode', 'rednode-app.json'), 'utf8'));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(req.url === '/editor/info' ? { ok: true, version: '0.98.1', connected: true } : { ok: true, result: b.call === 'hello' ? { version: app.version } : b.call === 'stop' ? { stopped: true } : { playing: true } }));
  });
});
await new Promise((r) => rednode.listen(0, '127.0.0.1', r));
fs.mkdirSync(path.join(T, 'local', 'REDnode'), { recursive: true });
fs.writeFileSync(path.join(T, 'local', 'REDnode', 'editor.json'), JSON.stringify({ port: rednode.address().port, token: 'smoke' }));
Object.assign(env, { LOCALAPPDATA: path.join(T, 'local'), EFX_BRIDGE: BRIDGE, EFX_GAME: GAME });
const dirs = ['--user-data-dir', path.join(T, 'ud'), '--extensions-dir', path.join(T, 'ex')];

// A VS Code started from another folder registers itself as the vscode:// link handler of this
// Windows user. It is kept here and put back when the test ends, however it ends.
const KEY = 'HKCU\\Software\\Classes\\vscode\\shell\\open\\command';
const handler = () => {
  try { return /REG_(?:EXPAND_)?SZ\s+(.*)$/m.exec(execFileSync('reg', ['query', KEY, '/ve'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))?.[1].trim() ?? null; } catch { return null; }
};
const before = handler();
process.on('exit', () => {
  if (!before || handler() === before) return;
  try { execFileSync('reg', ['add', KEY, '/ve', '/t', 'REG_SZ', '/d', before, '/f'], { stdio: 'ignore' }); log('note the vscode:// link handler was put back'); } catch (err) { log('FAIL', `the vscode:// link handler could not be put back (${err.message}): open the installed VS Code once`); }
});

log('VS Code', CODE);
const cli = fs.globSync(path.join(path.dirname(CODE), '**', 'out', 'cli.js').replaceAll('\\', '/'))[0];
execFileSync(CODE, [cli, ...dirs, '--install-extension', vsix, '--do-not-include-pack-dependencies'], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'ignore' });
check(fs.readdirSync(path.join(T, 'ex')).some((d) => d.startsWith(`edgemodders.edgefx-${pkg.version}`)), `the .vsix installs (${path.basename(vsix)})`);

const PORT = 9337;
const code = spawn(CODE, ['--new-window', ...dirs, `--remote-debugging-port=${PORT}`, '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust', '--extensionDevelopmentPath', path.join(repo, 'tools', 'smoke', 'stub'), path.join(T, 'work')], { env, stdio: 'ignore' });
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
  const shoot = async (name) => { const shot = (await send('Page.captureScreenshot', { format: 'png' })).result?.data; if (shot) { fs.writeFileSync(path.join(T, name), Buffer.from(shot, 'base64')); log('picture', path.join(T, name)); } };
  const rows = "[...document.querySelectorAll('.sidebar .monaco-list-row')].map((e) => e.querySelector('.label-name')?.innerText ?? e.innerText.trim())";
  const t0 = Date.now();
  const kinds = await until(`(() => { const r = ${rows}; return r.includes('Explosions') ? r : null; })()`, 240);
  check(kinds, `the game's effects are listed by kind (${((Date.now() - t0) / 1000).toFixed(0)} s the first time): ${(kinds ?? []).slice(0, 4).join(', ')}`);
  await wait(800);
  await shoot('list.png');

  check(await click("document.querySelector('.sidebar .action-label[aria-label^=\"Find an Effect\"]')"), 'Find an Effect opens');
  await until("document.querySelector('.quick-input-widget input')?.offsetParent && document.activeElement?.closest('.quick-input-widget') ? true : null");
  await send('Input.insertText', { text: 'lib fire medium' });
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  const found = await until(`(() => { const r = ${rows}; return r.includes('lib_fire_medium') ? r : null; })()`);
  check(found, `and leaves the ones with those words: ${(found ?? []).join(', ')}`);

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
    check(/plays 8 m in front of V/.test(await inner(`${doc}.querySelector('.said').innerText`) ?? ''), 'and the page says so');
    await inner(`${doc}.querySelector('[data-do="stop"]').click()`);
    for (let i = 0; i < 20 && !asked.some((a) => a.call === 'stop'); i++) await wait(250);
    check(asked.some((a) => a.call === 'stop'), 'Stop asks it to stop');
    await wait(500);
    await shoot('page.png');
  }
  await Promise.race([send('Browser.close'), wait(1000)]); // it closes without an answer
} catch (err) {
  check(false, err.message);
} finally {
  socket?.close();
  rednode.close();
  await wait(1500);
  if (code.exitCode === null) code.kill();
  rednode.closeAllConnections();
}
log(failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
