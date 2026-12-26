// A script's own folder, which it may clear: the owner's rule for every EDGE tool (2026-12-26, after the game folder was
// emptied on 2026-12-20). A script clears a folder only if it made it: a folder that already exists must carry the
// script's mark, a file it writes there each time. Any other folder is refused, whatever its path.
import * as fs from 'node:fs';
import * as path from 'node:path';

const MARK = '.edgefx-own';

/** Clears `dir` and makes it again, marked. Refuses a folder that exists without the mark. */
export function freshOwnFolder(dir, who) {
  if (fs.existsSync(dir)) {
    if (!fs.existsSync(path.join(dir, MARK))) throw new Error(`${dir} is there and was not made by ${who}, so it is left as it is. Move or remove it yourself if it is yours to remove.`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, MARK), `Made by ${who}, which clears this folder at its next run.\n`);
}

/** Removes `dir` if it carries the mark; a folder without it is left. */
export function removeOwnFolder(dir) {
  if (fs.existsSync(path.join(dir, MARK))) fs.rmSync(dir, { recursive: true, force: true });
}
