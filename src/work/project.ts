// The open REDcode project, as EDGEfx sees it: its .effect and .particle files, where an effect from the
// Desk or the Library goes in it, and the project's came-from note (source/library.json), which every EDGE
// tool writes the same way (EDGEbuilder's docs/library.md, "The came-from note"). No VS Code imports.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { DESK_FOLDER, type Item, onDisk, safeId } from './items.ts';

/** What EDGEfx uses of the project REDcode's API gives. */
export interface Project {
  name: string;
  modName: string;
  dir: string;
  /** Its source/archive folder. */
  archive: string;
}

export interface ProjectFile {
  file: string;
  /** Its game path. */
  path: string;
  kind: 'effect' | 'particle';
}

/** The project's effects and particle systems, by path. */
export function projectFiles(project: Project): ProjectFile[] {
  let names: string[] = [];
  try { names = fs.readdirSync(project.archive, { recursive: true, encoding: 'utf8' }); } catch { /* a project with nothing in it yet */ }
  return names.flatMap((n): ProjectFile[] => {
    const kind = /\.(effect|particle)$/i.exec(n)?.[1].toLowerCase() as ProjectFile['kind'] | undefined;
    return kind ? [{ file: path.join(project.archive, n), path: n.split(path.sep).join('\\').toLowerCase(), kind }] : [];
  }).sort((a, b) => a.path.localeCompare(b.path));
}

const modFolder = (project: Project) => `${safeId(project.modName) || safeId(project.name) || 'mod'}\\fx\\`;

/**
 * The game path an effect has in a project. One from the Desk goes under the mod's own name, so that two
 * mods never ship the same path. Any other path was chosen, and stays.
 */
export const pathInProject = (project: Project, main: string) => (main.startsWith(DESK_FOLDER) ? modFolder(project) + main.slice(DESK_FOLDER.length) : main);

/** The other way: the game path an effect of a project has once it is out of it. */
export const pathOutOfProject = (project: Project, main: string) => (main.startsWith(modFolder(project)) ? DESK_FOLDER + main.slice(modFolder(project).length) : main);

// ---- The came-from note ----------------------------------------------------------------------

export interface NoteItem {
  id?: string;
  kind: string;
  path: string;
  version?: number;
  added: string;
  by: string;
  files: string[];
  [more: string]: unknown;
}
type Note = { format: 1; items: NoteItem[]; [more: string]: unknown };

const noteFile = (project: Project) => path.join(project.dir, 'source', 'library.json');
const inProject = (project: Project, file: string) => path.relative(project.dir, file).split(path.sep).join('/');
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The note, empty when there is none. Throws when there is one that cannot be read, so it is never written over. */
export function readNote(project: Project): Note {
  if (!fs.existsSync(noteFile(project))) return { format: 1, items: [] };
  let note: Partial<Note> | undefined;
  try { note = JSON.parse(fs.readFileSync(noteFile(project), 'utf8')) as Partial<Note>; } catch { /* said below */ }
  if (!Array.isArray(note?.items)) throw new Error("The project's source/library.json cannot be read. It notes what came from the EDGE Library. Repair it or move it away, then try again.");
  return { ...note, format: 1, items: note.items };
}

const ours = (i: NoteItem) => i.by === 'edgefx' && i.kind === 'effect' && Array.isArray(i.files) && i.files.length > 0;

/** What the note says of one of the project's effects. */
export const noteOf = (project: Project, file: string) => readNote(project).items.find((i) => ours(i) && same(i.files[0], inProject(project, file)));

/** Takes an effect out of the note, and with an item puts it in as that item's. Other tools' entries stay as they are. */
export function setNote(project: Project, file: string, item?: Item): void {
  const rel = inProject(project, file);
  const note = readNote(project);
  const others = note.items.filter((i) => !(ours(i) && same(i.files[0], rel)));
  if (!item && others.length === note.items.length) return;
  const folder = path.basename(item?.folder ?? '');
  note.items = item ? [...others, { id: item.asset.id, kind: 'effect', path: item.place ? `${item.place}/${folder}` : folder, version: item.asset.version, added: new Date().toISOString(), by: 'edgefx', files: [rel] }] : others;
  fs.mkdirSync(path.dirname(noteFile(project)), { recursive: true });
  fs.writeFileSync(noteFile(project), `${JSON.stringify(note, null, 2)}\n`);
}

/** The project's effects whose Library item is newer than the one the project took. */
export function newer(project: Project, library: Item[]): { file: string; path: string; item: Item; had?: number }[] {
  return readNote(project).items.filter(ours).flatMap((i) => {
    const item = library.find((x) => x.asset.id === i.id);
    const file = path.join(project.dir, ...i.files[0].split('/'));
    if (!item || item.asset.version <= (i.version ?? 0) || !fs.existsSync(file)) return [];
    return [{ file, path: path.relative(project.archive, file).split(path.sep).join('\\').toLowerCase(), item, had: i.version }];
  });
}

/** Where a game path is in the project. */
export const fileInProject = (project: Project, gamePath: string) => onDisk(project.archive, gamePath);
