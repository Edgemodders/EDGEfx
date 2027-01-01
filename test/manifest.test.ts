// The manifest and the code say the same things (package.json, src/extension.ts, src/links.ts).
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import { test } from 'node:test';
import { DOCS_URL, PLAY_URL, WORK_URL } from '../src/links.ts';
import { APP, APP_VERSION } from '../src/play.ts';

// The tests run from the repo's root, bundled (npm test) or as they are (node --test test/*.test.ts).
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const code = fs.readdirSync('src').filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(`src/${f}`, 'utf8')).join('\n');

test('the docs link is the site package.json names', () => {
  assert.equal(DOCS_URL, pkg.homepage);
  assert.ok(fs.existsSync('docs/play.md') && PLAY_URL.endsWith('/play.html'));
  assert.ok(fs.existsSync('docs/desk-library.md') && WORK_URL.endsWith('/desk-library.html'));
});

test('every command and view the manifest names is registered, and no other', () => {
  const registered = (call: string) => [...code.matchAll(new RegExp(`${call}\\('([^']+)'`, 'g'))].map((m) => m[1]).sort();
  assert.deepEqual(registered('command'), pkg.contributes.commands.map((c: { command: string }) => c.command).sort());
  assert.deepEqual(registered('createTreeView'), pkg.contributes.views.edgefx.filter((v: { type?: string }) => v.type !== 'webview').map((v: { id: string }) => v.id).sort());
});

test('the game files EDGEfx opens are declared for the other EDGE tools, in REDcode\'s shape (EDGEfx #3, REDcode #70)', () => {
  const opens = pkg.edgemodders?.opens;
  assert.ok(Array.isArray(opens) && opens.length > 0);
  const known = new Set(pkg.contributes.commands.map((c: { command: string }) => c.command));
  for (const o of opens) {
    assert.ok(o.files && !o.tweakdb, 'a files entry, not both');
    assert.ok([...(o.files.ext ?? []), ...(o.files.also ?? [])].length > 0, 'at least one type');
    for (const t of [...(o.files.ext ?? []), ...(o.files.also ?? [])]) assert.match(t, /^[a-z0-9]+$/, `${t}: a bare extension`);
    assert.ok(known.has(o.command), o.command);
    assert.ok(o.arg === undefined || o.arg === 'path');
  }
  assert.deepEqual(opens.map((o: { files: { ext: string[] } }) => o.files.ext).flat(), ['effect']);
});

test('every command a menu uses is there, and the pictures are', () => {
  const known = new Set(pkg.contributes.commands.map((c: { command: string }) => c.command));
  const used: string[] = [];
  for (const items of Object.values<{ command: string }[]>(pkg.contributes.menus)) used.push(...items.map((i) => i.command));
  for (const command of used) assert.ok(known.has(command), command);
  for (const file of [pkg.icon, pkg.contributes.viewsContainers.activitybar[0].icon]) assert.ok(fs.existsSync(file), file);
});

test("EDGEkit's side bar header: its proposed menu is put in when packaging, never in the source, where F5 shows an error for it", () => {
  assert.ok(!('viewContainer/title' in pkg.contributes.menus), 'take viewContainer/title out of package.json');
  assert.ok(!pkg.enabledApiProposals, 'the Marketplace refuses enabledApiProposals');
  assert.ok(pkg.contributes.commands.some((c: { command: string }) => c.command === 'edgefx.openWiki'));
  assert.equal(pkg.contributes.viewsContainers.activitybar[0].id, 'edgefx');
  assert.match(fs.readFileSync('tools/package-extension.mjs', 'utf8'), /const HEADER_BOOK = 'edgefx\.openWiki'/);
  assert.equal(pkg.scripts.package, 'node tools/package-extension.mjs', "EDGEkit's local builds run npm run package");
  const flow = fs.readFileSync('.github/workflows/release.yml', 'utf8');
  assert.match(flow, /vsce publish --packagePath "\$\{VSIX\}"/, 'the Marketplace gets the plain copy');
  assert.match(flow, /ovsx publish "\$\{OPENVSX:-\$\{VSIX\}\}"/, "Open VSX gets EDGEkit's");
});

test("the app for the game has what the extension calls, and the version it says", () => {
  const manifest = JSON.parse(fs.readFileSync('rednode/rednode-app.json', 'utf8'));
  assert.deepEqual([manifest.id, manifest.version], [APP, APP_VERSION]);
  const service = fs.readFileSync(`rednode/${manifest.service}`, 'utf8');
  for (const fn of ['hello', 'play', 'stop', 'swap']) assert.match(service, new RegExp(`^export function ${fn}\\(`, 'm'));
});
