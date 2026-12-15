// EDGEfx's smoke test: installs the packaged extension into a VS Code of its own, with a scratch
// profile, opens its side bar and checks what a modder sees. Never the installed VS Code.
//
//   npm run package && npm run smoke
//
// EFX_CODE names the Code.exe to use. Without it: the newest build in .vscode-test/ here, or in the
// EDGEdeck repo beside this one. Everything it writes is in .vscode-test/smoke (git-ignored), with a
// picture of the window, smoke.png.
import { execFileSync, spawn } from 'node:child_process';
import * as fs from 'node:fs';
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
execFileSync(CODE, [cli, ...dirs, '--install-extension', vsix], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'ignore' });
check(fs.readdirSync(path.join(T, 'ex')).some((d) => d.startsWith(`edgemodders.edgefx-${pkg.version}`)), `the .vsix installs (${path.basename(vsix)})`);

const PORT = 9337;
const code = spawn(CODE, ['--new-window', ...dirs, `--remote-debugging-port=${PORT}`, '--skip-welcome', '--skip-release-notes', '--disable-workspace-trust', path.join(T, 'work')], { env, stdio: 'ignore' });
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
  const text = await until(`(() => { const e = document.querySelector('.sidebar .welcome-view-content'); return e?.innerText.includes('EDGEfx') ? e.innerText : null; })()`);
  check(text?.includes('early development'), 'the Effects view says where EDGEfx stands');
  check(text?.includes('Read the Plan'), 'and links to the plan');
  const title = await run(`document.querySelector('.sidebar .title-label')?.innerText`);
  check(/edgefx/i.test(title ?? ''), `the side bar's title is EDGEfx (${title})`);
  check(await run(`!!document.querySelector('.sidebar .action-label[aria-label="Open the Docs"]')`), "the view's title bar has Open the Docs");
  await wait(500);
  const shot = (await send('Page.captureScreenshot', { format: 'png' })).result?.data;
  if (shot) { fs.writeFileSync(path.join(T, 'smoke.png'), Buffer.from(shot, 'base64')); log('picture', path.join(T, 'smoke.png')); }
  await Promise.race([send('Browser.close'), wait(1000)]); // it closes without an answer
} catch (err) {
  check(false, err.message);
} finally {
  socket?.close();
  await wait(1500);
  if (code.exitCode === null) code.kill();
}
log(failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
