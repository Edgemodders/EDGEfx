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
  assert.deepEqual(registered('createTreeView'), pkg.contributes.views.edgefx.map((v: { id: string }) => v.id).sort());
});

test('every command a menu uses is there, and the pictures are', () => {
  const known = new Set(pkg.contributes.commands.map((c: { command: string }) => c.command));
  const used: string[] = [];
  for (const items of Object.values<{ command: string }[]>(pkg.contributes.menus)) used.push(...items.map((i) => i.command));
  for (const command of used) assert.ok(known.has(command), command);
  for (const file of [pkg.icon, pkg.contributes.viewsContainers.activitybar[0].icon]) assert.ok(fs.existsSync(file), file);
});

test('nothing offers Add to Library until its rules have effects (src/work/items.ts, LIBRARY_OPEN)', () => {
  const adds = pkg.contributes.menus['view/item/context'].filter((i: { command: string }) => i.command === 'edgefx.addToLibrary');
  assert.ok(adds.length && adds.every((i: { when: string }) => i.when.endsWith('&& edgefx.libraryOpen')));
});

test("the app for the game has what the extension calls, and the version it says", () => {
  const manifest = JSON.parse(fs.readFileSync('rednode/rednode-app.json', 'utf8'));
  assert.deepEqual([manifest.id, manifest.version], [APP, APP_VERSION]);
  const service = fs.readFileSync(`rednode/${manifest.service}`, 'utf8');
  for (const fn of ['hello', 'play', 'stop']) assert.match(service, new RegExp(`^export function ${fn}\\(`, 'm'));
});
