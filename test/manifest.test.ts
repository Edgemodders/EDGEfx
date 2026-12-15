// The manifest and the code say the same things (package.json, src/extension.ts, src/links.ts).
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import { test } from 'node:test';
import { DOCS_URL } from '../src/links.ts';

// The tests run from the repo's root, bundled (npm test) or as they are (node --test test/*.test.ts).
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const code = fs.readFileSync('src/extension.ts', 'utf8');

test('the docs link is the site package.json names', () => {
  assert.equal(DOCS_URL, pkg.homepage);
});

test('every command and view the manifest names is registered, and no other', () => {
  const registered = (call: string) => [...code.matchAll(new RegExp(`${call}\\('([^']+)'`, 'g'))].map((m) => m[1]).sort();
  assert.deepEqual(registered('registerCommand'), pkg.contributes.commands.map((c: { command: string }) => c.command).sort());
  assert.deepEqual(registered('registerTreeDataProvider'), pkg.contributes.views.edgefx.map((v: { id: string }) => v.id).sort());
});

test('every command a menu or a welcome text uses is there, and the pictures are', () => {
  const known = new Set(pkg.contributes.commands.map((c: { command: string }) => c.command));
  const used = [...JSON.stringify(pkg.contributes.viewsWelcome).matchAll(/\(command:([\w.]+)/g)].map((m) => m[1]);
  for (const items of Object.values<{ command: string }[]>(pkg.contributes.menus)) used.push(...items.map((i) => i.command));
  for (const command of used) assert.ok(known.has(command), command);
  for (const file of [pkg.icon, pkg.contributes.viewsContainers.activitybar[0].icon]) assert.ok(fs.existsSync(file), file);
});
