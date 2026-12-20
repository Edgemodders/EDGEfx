// A stand-in REDcode for the smoke test: the parts of its API EDGEfx uses, over the real REDbridge on
// the real game. Environment: EFX_BRIDGE (REDbridge.exe), EFX_GAME (the game folder), EFX_PROJECT (the
// folder of the project that REDcode (stand-in): Open the Project opens).
const { spawn } = require('node:child_process');
const path = require('node:path');
const vscode = require('vscode');

let child;
exports.activate = (context) => {
  child = spawn(process.env.EFX_BRIDGE, ['--game', process.env.EFX_GAME], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
  let buffer = Buffer.alloc(0);
  let n = 0;
  const waiting = new Map();
  child.stdout.on('data', (d) => {
    buffer = Buffer.concat([buffer, d]);
    for (;;) {
      const h = buffer.indexOf('\r\n\r\n');
      if (h < 0) return;
      const size = Number(/content-length:\s*(\d+)/i.exec(buffer.subarray(0, h).toString())[1]);
      if (buffer.length < h + 4 + size) return;
      const a = JSON.parse(buffer.subarray(h + 4, h + 4 + size).toString());
      buffer = buffer.subarray(h + 4 + size);
      const w = waiting.get(a.id);
      waiting.delete(a.id);
      if (w) a.error ? w.no(new Error(a.error.message)) : w.ok(a.result);
    }
  });
  const call = (method, params) => new Promise((ok, no) => {
    const id = ++n;
    waiting.set(id, { ok, no });
    const body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
    child.stdin.write(`Content-Length: ${body.length}\r\n\r\n`);
    child.stdin.write(body);
  });
  const bridge = {
    get running() { return child.exitCode === null; },
    search: (query, limit = 200) => call('archive.search', { query, limit }),
    toJson: (path) => call('cr2w.toJson', { path }),
    toPng: (path, outFile) => call('texture.toPng', { path, outFile }),
    fileToPng: (file, outFile) => call('texture.fileToPng', { file, outFile }),
    imageToPng: (file, outFile) => call('texture.imageToPng', { file, outFile }),
    importFile: (file, rawDir, archiveDir, keep = true, template = null, texture = undefined) => call('project.import', { file, rawDir, archiveDir, keep, template, ...(texture ? { texture } : {}) }),
    fileToJson: (file) => call('cr2w.fileToJson', { file }),
    fromJson: (outFile, source) => call('cr2w.fromJson', { outFile, ...source }),
    pack: (dir, outDir, modName) => call('project.pack', { dir, outDir, modName }),
  };
  const dir = process.env.EFX_PROJECT;
  const opened = new vscode.EventEmitter();
  let project;
  context.subscriptions.push(vscode.commands.registerCommand('smoke.openProject', () => {
    project = { name: 'Smoke Mod', modName: 'Smoke Mod', file: path.join(dir, 'Smoke Mod.cpmodproj'), dir, archive: path.join(dir, 'source', 'archive'), raw: path.join(dir, 'source', 'raw') };
    opened.fire(project);
  }));
  // The shared keys: none is set until EDGEfx asks for one, and then it is a made-up one.
  const changed = new vscode.EventEmitter();
  let key;
  const keys = {
    get: async () => key,
    ask: async () => { key = 'sk-smoke'; changed.fire('openai'); return key; },
    status: async () => ({ set: !!key, unreadable: false, access: key ? 'allowed' : 'unasked' }),
    onDidChange: changed.event,
  };
  // The game's tab: not there until the test switches it on, as in a REDcode without it.
  let tab = false;
  const opened2 = [];
  context.subscriptions.push(vscode.commands.registerCommand('smoke.gameTab', () => { tab = true; }));
  const gameTab = { get available() { return tab; }, open: async (o) => { opened2.push(o); void vscode.window.showInformationMessage(`The stand-in's game tab: ${JSON.stringify(opened2)}`); } };
  return { apiVersion: 1, version: '99.0.0', keys, gameTab, bridge: () => bridge, gamePath: () => process.env.EFX_GAME, openFile: async () => {}, project: () => project, onDidChangeProject: opened.event, revealInProject: async () => true };
};
exports.deactivate = () => child?.stdin.end();
