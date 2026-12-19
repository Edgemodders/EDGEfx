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
