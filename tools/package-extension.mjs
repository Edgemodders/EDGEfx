// Packages EDGEfx with vsce, with the book in EDGEkit's side bar header put in.
//   node tools/package-extension.mjs [more arguments for vsce package]   (npm run package)
// That header's menu, viewContainer/title, is a proposed one that only EDGEkit offers (its product.json allows it). In
// the source, VS Code shows an error for it at every F5, and an installed copy has it on its Runtime Status page, so the
// entry is not in package.json: it is written there for the packaging alone, and the file is put back byte for byte,
// also when vsce fails. This is the copy for EDGEkit: its local builds (its extensions.json runs npm run package) and
// Open VSX, where it gets its extensions. The Release workflow packages the Marketplace's, GitHub's and Nexus's copy
// with vsce itself, without the entry. The same as REDcode's tools/package-extension.mjs (REDcode ca5ec7a).
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** The command in EDGEfx's header: its wiki's front page. */
const HEADER_BOOK = 'edgefx.openWiki';

const manifest = path.join(root, 'package.json');
const source = fs.readFileSync(manifest);

let status = 1;
try {
  const pkg = JSON.parse(source.toString('utf8'));
  const c = pkg.contributes;
  if (!c.commands.some((x) => x.command === HEADER_BOOK)) throw new Error(`package.json has no command ${HEADER_BOOK}`);
  if (c.menus['viewContainer/title']) throw new Error('package.json has viewContainer/title: take it out, this script puts it in');
  const container = c.viewsContainers.activitybar[0].id;
  c.menus = { ...c.menus, 'viewContainer/title': [{ command: HEADER_BOOK, when: `viewContainer == workbench.view.extension.${container}`, group: 'navigation' }] };
  fs.writeFileSync(manifest, JSON.stringify(pkg, null, 2) + '\n');
  const vsce = path.join(root, 'node_modules', '@vscode', 'vsce', 'vsce');
  const args = ['package', '--no-dependencies', '--readme-path', 'README.marketplace.md', ...process.argv.slice(2)];
  status = spawnSync(process.execPath, [vsce, ...args], { cwd: root, stdio: 'inherit' }).status ?? 1;
} finally {
  fs.writeFileSync(manifest, source);
}
process.exit(status);
