// The app for REDnode at its fixed place (src/gameApp.ts).
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { installApp, putInGame } from '../src/gameApp.ts';

test('the app is copied to its fixed place once, and again only when it differs', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-app-'));
  const ext = path.join(root, 'ext');
  const to = path.join(root, 'EDGEfx', 'rednode');
  fs.mkdirSync(path.join(ext, 'rednode'), { recursive: true });
  fs.writeFileSync(path.join(ext, 'rednode', 'rednode-app.json'), '{"version":"1"}');
  fs.writeFileSync(path.join(ext, 'rednode', 'service.mjs'), 'one');
  const said: string[] = [];
  assert.equal(installApp(ext, (l) => said.push(l), to), to);
  assert.equal(said.length, 2);
  installApp(ext, (l) => said.push(l), to);
  assert.equal(said.length, 2); // nothing differs, so REDnode sees no change
  fs.writeFileSync(path.join(ext, 'rednode', 'service.mjs'), 'two');
  installApp(ext, (l) => said.push(l), to);
  assert.equal(said.length, 3);
  assert.equal(fs.readFileSync(path.join(to, 'service.mjs'), 'utf8'), 'two');
  assert.deepEqual(fs.readdirSync(to).sort(), ['rednode-app.json', 'service.mjs']);
});

test('when it cannot be copied, the folder to add is the extension\'s own', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-app-'));
  assert.equal(installApp(path.join(root, 'none'), () => undefined, path.join(root, 'to')), path.join(root, 'none', 'rednode'));
});

test("Install App puts it in REDnode's apps folder, updates its own, and leaves what is not its to change", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-app-'));
  const game = path.join(root, 'game');
  const rednode = path.join(game, 'red4ext', 'plugins', 'REDnode');
  const from = path.join(root, 'app');
  fs.mkdirSync(from);
  const ours = (v: string) => { fs.writeFileSync(path.join(from, 'rednode-app.json'), JSON.stringify({ id: 'edgefx', version: v })); fs.writeFileSync(path.join(from, 'service.mjs'), v); };
  ours('1');
  assert.throws(() => putInGame(from, game), /REDnode is not in the game/);
  assert.equal(fs.existsSync(game), false);
  fs.mkdirSync(rednode, { recursive: true });
  fs.writeFileSync(path.join(rednode, 'REDnode.dll'), '');
  const to = putInGame(from, game);
  assert.equal(to, path.join(rednode, 'apps', 'edgefx'));
  ours('2');
  putInGame(from, game);
  assert.equal(fs.readFileSync(path.join(to, 'service.mjs'), 'utf8'), '2');
  assert.deepEqual(fs.readdirSync(to).sort(), ['rednode-app.json', 'service.mjs']);
  // Deployed by hard links: its other name would keep the old file, or lose it.
  fs.linkSync(path.join(to, 'service.mjs'), path.join(root, 'library copy'));
  ours('3');
  assert.throws(() => putInGame(from, game), /mod manager such as EDGEdeck/);
  assert.equal(fs.readFileSync(path.join(to, 'service.mjs'), 'utf8'), '2');
  fs.writeFileSync(path.join(to, 'rednode-app.json'), JSON.stringify({ id: 'other' }));
  assert.throws(() => putInGame(from, game), /not EDGEfx's app/);
});
