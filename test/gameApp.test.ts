// The app for REDnode at its fixed place (src/gameApp.ts).
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { installApp } from '../src/gameApp.ts';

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
