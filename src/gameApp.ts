// EDGEfx's app for REDnode (rednode/) ships inside the extension, whose folder has the version in its name.
// On start the extension copies it to a fixed place in EDGEfx's own folder, so a player adds that to REDnode's
// Development folders once and each update refreshes the files there. No VS Code imports.
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const FILES = ['service.mjs', 'rednode-app.json']; // the manifest last: REDnode starts the app again when it changes

/** Where the app lives for REDnode: the same folder for every version of EDGEfx. */
export const appFolder = (): string => path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'EDGEfx', 'rednode');

/** Copies the app to its fixed place, the files that are missing or differ. Answers the folder to add: the extension's own when that fails. */
export function installApp(extensionPath: string, log: (line: string) => void, to = appFolder()): string {
  const from = path.join(extensionPath, 'rednode');
  try {
    fs.mkdirSync(to, { recursive: true });
    for (const name of FILES) {
      const ours = fs.readFileSync(path.join(from, name));
      const there = path.join(to, name);
      if (fs.existsSync(there) && fs.readFileSync(there).equals(ours)) continue;
      const temp = `${there}.${process.pid}.tmp`;
      fs.writeFileSync(temp, ours);
      fs.renameSync(temp, there);
      log(`The app for REDnode: ${name} updated in ${to}`);
    }
    return to;
  } catch (e) {
    log(`The app for REDnode could not be copied to ${to}: ${e instanceof Error ? e.message : String(e)}`);
    return from;
  }
}

/** REDnode's own folder in the game. EDGEFX_REDNODE for tests, which must not write to a real game. */
const rednodeIn = (gameDir: string): string => process.env.EDGEFX_REDNODE ?? path.join(gameDir, 'red4ext', 'plugins', 'REDnode');

/** Where Install App puts the app: REDnode's apps folder, which it watches while the game runs. */
export const gameAppFolder = (gameDir: string): string => path.join(rednodeIn(gameDir), 'apps', 'edgefx');

/**
 * Puts the app in REDnode's apps folder in the game, or brings the one there up to date. Only on the player's yes.
 * Throws in words when REDnode is not there, when the folder is another package's, or when a mod manager put it there.
 */
export function putInGame(from: string, gameDir: string): string {
  if (!fs.existsSync(path.join(rednodeIn(gameDir), 'REDnode.dll'))) throw new Error("REDnode is not in the game's folder. Install it first, then press Play Live again.");
  const to = gameAppFolder(gameDir);
  const there = path.join(to, 'rednode-app.json');
  if (fs.existsSync(there)) {
    let id: unknown;
    try { id = JSON.parse(fs.readFileSync(there, 'utf8')).id; } catch { /* not readable: not known to be ours */ }
    if (id !== 'edgefx') throw new Error(`${to} holds something that is not EDGEfx's app. Nothing was changed.`);
    // A mod manager that deploys by hard links has a second name for each file: it has to make the change, not we.
    if (FILES.some((f) => fs.existsSync(path.join(to, f)) && fs.statSync(path.join(to, f)).nlink > 1)) throw new Error("A mod manager such as EDGEdeck put EDGEfx's app in the game. Update it there.");
  }
  fs.mkdirSync(to, { recursive: true });
  for (const name of FILES) {
    const temp = path.join(to, `${name}.${process.pid}.tmp`);
    try { fs.writeFileSync(temp, fs.readFileSync(path.join(from, name))); fs.renameSync(temp, path.join(to, name)); } finally { fs.rmSync(temp, { force: true }); }
  }
  return to;
}
