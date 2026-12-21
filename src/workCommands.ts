// What can be done with an effect of the modder's own: cloned to the Desk, added to the open project or to
// the EDGE Library, taken from the Library again, and removed (to the Recycle Bin). The words and the
// questions follow EDGEhack's, so the tools act alike.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import type { Hub, Shown } from './hub.ts';
import { EffectPage } from './page.ts';
import { isGames } from './particles/effect.ts';
import { game, redcode } from './redcode.ts';
import { type Source, copyEffect } from './work/copy.ts';
import { type Item, addToLibrary, copyName, deskFolders, deskItems, deskPath, deskRoot, folderProblem, homePath, isInside, libraryFolders, libraryItems, libraryRoot, libraryToDesk, nameProblem, newOnDesk, onDesk, renameOnDesk, renameProblem, safeFolder, setLibraryRoot, suggestedRoot, tidyFolder } from './work/items.ts';
import { picturesBeside } from './work/ownPicture.ts';
import { type Project, type ProjectFile, fileInProject, newer, noteOf, pathInProject, pathOutOfProject, setNote } from './work/project.ts';
import { type DeskNode, type DeskView, type LibraryNode, type LibraryView, type ProjectNode, type ProjectView, shownItem } from './workViews.ts';

type Command = (id: string, run: (...args: any[]) => unknown) => vscode.Disposable;
type Row = DeskNode | LibraryNode | ProjectNode | undefined;

const itemOf = (row: Row): Item | undefined => (row && 'desk' in row ? row.desk : row && 'library' in row ? row.library : undefined);
const fileOf = (row: Row): ProjectFile | undefined => (row && 'project' in row ? row.project : undefined);

/** Everything picked in a view: the row the menu was opened on, with the others selected when it is one of them, and what its folders hold. */
function picked<T>(row: Row, rows: unknown, of: (row: Row) => T[]): T[] {
  return [...new Set((Array.isArray(rows) && rows.length ? (rows as Row[]) : [row]).flatMap(of))];
}
const itemsOf = (row: Row): Item[] => (row && 'deskFolder' in row ? deskItems().filter((i) => i.place === row.deskFolder) : [itemOf(row)].filter((i): i is Item => !!i));
const some = (n: number, one: string) => (n === 1 ? one : `${n} effects`);

/** Asks before something is lost. */
const sure = async (question: string, detail: string, yes: string) => (await vscode.window.showWarningMessage(question, { modal: true, detail }, yes)) === yes;

async function toRecycleBin(target: string): Promise<void> {
  await vscode.workspace.fs.delete(vscode.Uri.file(target), { recursive: true, useTrash: true });
}

/** The open project, or a word on what to do without one. */
async function openProject(): Promise<Project | undefined> {
  const project = (await redcode()).project();
  if (project) return project;
  const open = "Open REDcode's Side Bar";
  if ((await vscode.window.showWarningMessage('No REDcode project is open. Open one, then press Add to Project again.', open)) === open) void vscode.commands.executeCommand('workbench.view.extension.redcode');
  return undefined;
}

/** Where the Library is, asked the first time, as its shared rules say. */
async function askRoot(): Promise<string | undefined> {
  const known = libraryRoot();
  if (known) return known;
  const suggested = suggestedRoot();
  const choose = '$(folder-opened) Choose a Folder...';
  const pick = await vscode.window.showQuickPick([{ label: suggested, description: 'Suggested' }, { label: choose }], { title: 'Where should the EDGE Library go?', placeHolder: 'One folder that every EDGE tool shares, for work you keep. It can move later.' });
  if (!pick) return undefined;
  const root = pick.label === choose ? (await vscode.window.showOpenDialog({ canSelectFiles: false, canSelectFolders: true, openLabel: 'Use for the EDGE Library', title: 'Where should the EDGE Library go?' }))?.[0]?.fsPath : suggested;
  if (!root) return undefined;
  const dir = (await redcode()).gamePath();
  if (dir && isInside(path.resolve(root), path.resolve(dir))) throw new Error("The EDGE Library cannot be inside the game's folder: deploys must never touch it.");
  return setLibraryRoot(root);
}

const LAST = 'edgefx.library.last';
const BY_PATH = 'edgefx.library.byPath';

/** The Library folder an effect goes in: the one used last comes first. The folders are the modder's own. */
async function askFolder(context: vscode.ExtensionContext, root: string, name: string, gamePath: string): Promise<string | undefined> {
  const last = context.globalState.get<string>(LAST);
  const make = '$(new-folder) New Folder...';
  const rows = ['', ...libraryFolders(root)].sort((a, b) => Number(b === last) - Number(a === last)).map((folder) => ({ label: folder ? `$(folder) ${folder}` : "$(root-folder) The Library's top folder", description: folder === last ? 'Last used' : '', folder }));
  const pick = await vscode.window.showQuickPick([...rows, { label: make, description: '', folder: '' }], { title: `Add to Library: ${name}`, placeHolder: 'Which folder?' });
  if (!pick) return undefined;
  let folder: string | undefined = pick.folder;
  if (pick.label === make) {
    const typed = await vscode.window.showInputBox({
      title: 'New Library Folder', prompt: `Under ${root}. Use / for folders inside folders, such as Effects/Fire.`,
      validateInput: (v) => { try { return safeFolder(v) ? undefined : 'Type a name for the folder.'; } catch (e) { return (e as Error).message; } },
    });
    if (typed === undefined) return undefined;
    folder = safeFolder(typed);
  }
  // Use the game path (the shared rules): the game's folders made under the one picked.
  const game = gamePath.split('\\').slice(0, -1).join('/');
  const ways = [{ label: 'In that folder', byPath: false }, { label: 'Use the game path', description: `${folder ? `${folder}/` : ''}${game}`, byPath: true }];
  const way = await vscode.window.showQuickPick(context.globalState.get<boolean>(BY_PATH) ? ways.reverse() : ways, { title: `Add to Library: ${name}`, placeHolder: "Right in that folder, or in the game's own folders under it?" });
  if (!way) return undefined;
  await context.globalState.update(LAST, folder);
  await context.globalState.update(BY_PATH, way.byPath);
  return way.byPath ? [folder, game].filter(Boolean).join('/') : folder;
}

export function registerWork(context: vscode.ExtensionContext, hub: Hub, command: Command, views: { desk: DeskView; project: ProjectView; library: LibraryView }, chosen: (from: unknown) => Promise<Shown | undefined>): vscode.Disposable[] {
  const refresh = () => { views.desk.refresh(); views.project.refresh(); views.library.refresh(); };

  /** Asks for a name, puts a copy on the Desk under it, and opens it. */
  const toDesk = async (from: Source, title: string, name: string, cameFrom: string | undefined, folder = ''): Promise<void> => {
    const typed = await vscode.window.showInputBox({ title, prompt: 'A name for your copy', value: name, validateInput: (v) => nameProblem(v, undefined, folder) });
    if (typed === undefined) return;
    const { bridge } = await game();
    const item = await newOnDesk(typed, cameFrom, (file) => copyEffect(bridge, from, deskPath(typed, folder), file), undefined, folder);
    refresh();
    await EffectPage.show(hub, shownItem(item, 'desk'));
  };

  /** Writes an effect into the project, and says where it went. `item` is the Library's, when it came from there. */
  const intoProject = async (project: Project, from: Item, to: string, fromLibrary: boolean, says = `${from.asset.name} is in ${project.name}, as ${to}.`): Promise<void> => {
    const file = fileInProject(project, to);
    if (fromLibrary) noteOf(project, file); // a note that cannot be read stops this before anything is written
    const { bridge } = await game();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await copyEffect(bridge, { path: from.asset.main, file: from.file }, to, file);
    setNote(project, file, fromLibrary ? from : undefined);
    refresh();
    const show = 'Show in REDcode';
    void vscode.window.showInformationMessage(says, show).then(async (pressed) => { if (pressed === show) await (await redcode()).revealInProject?.(file); });
  };

  return [
    command('edgefx.desk.clone', async (from) => {
      const e = await chosen(from);
      if (e) await toDesk(e, `Clone ${e.name} to the Desk`, copyName(e.name), e.path);
    }),
    command('edgefx.desk.duplicate', async (row: Row) => {
      const item = itemOf(row);
      if (item) await toDesk({ path: item.asset.main, file: item.file }, `Duplicate ${item.asset.name}`, copyName(item.asset.name, undefined, item.place), item.asset.from, item.place);
    }),
    command('edgefx.desk.rename', async (row: Row) => {
      const picked = views.desk.view?.selection[0];
      const at = row ?? (picked && 'note' in picked ? undefined : picked); // F2 gives no row; a filter's note is none
      if (at && 'deskFolder' in at) {
        const to = await vscode.window.showInputBox({ title: `Rename ${at.deskFolder}`, value: at.deskFolder, validateInput: (v) => folderProblem(v) ?? (v.trim() !== at.deskFolder && deskFolders().some((f) => f.toLowerCase() === v.trim().toLowerCase() && f !== at.deskFolder) ? `The Desk already has ${v.trim()}.` : undefined) });
        if (to === undefined || to.trim() === at.deskFolder) return;
        fs.renameSync(path.join(deskRoot(), at.deskFolder), path.join(deskRoot(), to.trim())); // what is in it keeps its own name and game path
        refresh();
        return;
      }
      const item = itemOf(at);
      if (!item) return;
      const typed = await vscode.window.showInputBox({ title: `Rename ${item.asset.name}`, prompt: 'Its file takes the name too. Copies in a project or the Library keep theirs.', value: item.asset.name, validateInput: (v) => renameProblem(item, v) });
      if (typed === undefined || typed.trim() === item.asset.name) return;
      const { bridge } = await game();
      const open = EffectPage.shows(item.file);
      const renamed = await renameOnDesk(item, typed, (file) => copyEffect(bridge, { path: item.asset.main, file: item.file }, deskPath(typed, item.place), file));
      refresh();
      if (open) await EffectPage.show(hub, shownItem(renamed, 'desk'));
    }),
    command('edgefx.desk.move', async (row: Row, rows?: unknown) => {
      const items = picked(row, rows, itemsOf);
      if (!items.length) return;
      const make = '$(new-folder) New Folder...';
      const top = '$(inbox) No folder';
      const pick = await vscode.window.showQuickPick([{ label: make }, ...(items.some((i) => i.place) ? [{ label: top }] : []), ...deskFolders().filter((f) => items.some((i) => i.place !== f)).map((label) => ({ label }))], { title: `Move ${some(items.length, items[0].asset.name)} on the Desk`, placeHolder: 'Which folder?' });
      if (!pick) return;
      let folder = pick.label === top ? '' : pick.label;
      if (pick.label === make) {
        const typed = await vscode.window.showInputBox({ title: 'New Desk Folder', prompt: 'To keep effects together on the Desk', validateInput: folderProblem });
        if (typed === undefined) return;
        folder = deskFolders().find((f) => f.toLowerCase() === typed.trim().toLowerCase()) ?? typed.trim();
      }
      const { bridge } = await game();
      for (const item of items.filter((i) => i.place !== folder)) {
        const open = EffectPage.shows(item.file);
        const name = nameProblem(item.asset.name, undefined, folder) ? copyName(item.asset.name, undefined, folder) : item.asset.name;
        const moved = await renameOnDesk(item, name, (file) => copyEffect(bridge, { path: item.asset.main, file: item.file }, deskPath(name, folder), file), undefined, folder);
        if (open) await EffectPage.show(hub, shownItem(moved, 'desk'));
      }
      if (folder) await views.desk.showFolder(folder);
      refresh();
    }),
    command('edgefx.desk.remove', async (row: Row, rows?: unknown) => {
      const items = picked(row, rows, itemsOf);
      const folders = picked(row, rows, (r) => (r && 'deskFolder' in r ? [r.deskFolder] : []));
      if (!items.length && !folders.length) return;
      const what = folders.length === 1 && items.every((i) => i.place === folders[0]) ? `${folders[0]} and its ${some(items.length, 'one effect')}` : some(items.length, items[0]?.asset.name ?? folders[0]);
      if (!(await sure(`Remove ${what} from the Desk?`, `${items.length === 1 ? 'It goes' : 'They go'} to the Recycle Bin. A project or the Library keeps its own copy.`, 'Move to Recycle Bin'))) return;
      for (const f of folders) await toRecycleBin(path.join(deskRoot(), f));
      for (const i of items.filter((x) => !folders.includes(x.place))) { await toRecycleBin(i.folder); tidyFolder(i.place); }
      refresh();
    }),
    command('edgefx.addToProject', async (row: Row) => {
      const item = itemOf(row);
      const project = item && (await openProject());
      if (!item || !project) return;
      const to = pathInProject(project, item.asset.main);
      if (fs.existsSync(fileInProject(project, to)) && !(await sure(`${project.name} already has ${to}. Replace it?`, "The project's copy is written over.", 'Replace'))) return;
      await intoProject(project, item, to, 'library' in row!);
    }),
    command('edgefx.replaceGame', async (row: Row, rows?: unknown) => {
      const all = picked(row, rows, itemsOf);
      const items = all.filter((i) => i.asset.from && isGames(i.asset.from));
      const project = all.length ? await openProject() : undefined;
      if (!project) return;
      const one = items.length === 1;
      if (!items.length) throw new Error(`EDGEfx does not know which of the game's effects ${some(all.length, all[0].asset.name)} ${all.length === 1 ? 'was' : 'were'} copied from.`);
      const twice = items.find((i, n) => items.findIndex((x) => x.asset.from === i.asset.from) !== n);
      if (twice) throw new Error(`More than one of these was copied from ${twice.asset.from}. Pick the one to put in its place.`);
      const there = items.filter((i) => fs.existsSync(fileInProject(project, i.asset.from!))).length;
      const name = (i: Item) => i.asset.from!.split('\\').pop()!;
      if (!(await sure(one ? `Put ${items[0].asset.name} in place of the game's own ${name(items[0])}?` : `Put ${items.length} effects in place of the game's own?`, `${one ? 'It goes' : 'They go'} into ${project.name} at the game's own path${one ? '' : 's'}. With the mod installed, the game plays yours everywhere it played ${one ? 'that effect' : 'those'}.${there ? ` The project already has ${one ? 'one there, which is' : `${there} of them, which are`} written over.` : ''}${all.length > items.length ? ` ${all.length - items.length} of the effects picked did not come from the game, and are left.` : ''}`, "Replace the Game's Own"))) return;
      if (one) { await intoProject(project, items[0], items[0].asset.from!, 'library' in row!, `${items[0].asset.name} is in ${project.name}, in place of the game's own ${name(items[0])}.`); return; }
      const { bridge } = await game();
      const done = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `EDGEfx puts them in ${project.name}`, cancellable: true }, async (progress, token) => {
        let n = 0;
        for (const i of items) {
          if (token.isCancellationRequested) break;
          progress.report({ message: `${n + 1} of ${items.length}: ${i.asset.name}`, increment: 100 / items.length });
          const file = fileInProject(project, i.asset.from!);
          fs.mkdirSync(path.dirname(file), { recursive: true });
          await copyEffect(bridge, { path: i.asset.main, file: i.file }, i.asset.from!, file);
          setNote(project, file);
          n++;
        }
        return n;
      });
      refresh();
      void vscode.window.showInformationMessage(`${done} effects are in ${project.name}, in place of the game's own.`);
    }),
    command('edgefx.project.refreshFromLibrary', async (row: Row) => {
      const f = fileOf(row);
      const project = f && (await openProject());
      const root = libraryRoot();
      if (!f || !project || !root) return;
      const n = newer(project, libraryItems(root)).find((x) => x.path === f.path);
      if (!n) { void vscode.window.showInformationMessage('The project has the version the Library has.'); return; }
      if (await sure(`Refresh ${n.item.asset.name} from the EDGE Library, version ${n.had ?? '?'} to ${n.item.asset.version}?`, "The Library's version takes the place of the project's: changes made to it in the project since are lost.", 'Refresh')) await intoProject(project, n.item, f.path, true, `${n.item.asset.name} in ${project.name} is now the Library's version ${n.item.asset.version}.`);
    }),
    command('edgefx.project.remove', async (row: Row, rows?: unknown) => {
      const files = picked(row, rows, (r) => [fileOf(r)].filter((f): f is ProjectFile => !!f));
      const project = files.length ? await openProject() : undefined;
      if (!project || !(await sure(`Remove ${some(files.length, files[0].path)} from ${project.name}?`, `${files.length === 1 ? 'It goes' : 'They go'} to the Recycle Bin. The Desk and the Library keep their own copies.`, 'Move to Recycle Bin'))) return;
      for (const f of files) { const pictures = picturesBeside(f.file); for (const x of [f.file, ...pictures]) await toRecycleBin(x); setNote(project, f.file); }
      refresh();
    }),
    command('edgefx.addToLibrary', async (row: Row) => {
      const item = itemOf(row);
      const f = fileOf(row);
      const project = f && (await openProject());
      if (!item && !project) return;
      const root = await askRoot();
      if (!root) return;
      const note = f && project && noteOf(project, f.file);
      const had = item ?? libraryItems(root).find((i) => i.asset.id === note?.id);
      const from: Source = item ? { path: item.asset.main, file: item.file } : { path: f!.path, file: f!.file };
      const effect = { id: item?.asset.id ?? note?.id, name: had?.asset.name ?? f!.path.split('\\').pop()!.replace(/\.effect$/, ''), main: project ? pathOutOfProject(project, f!.path) : item!.asset.main, from: had?.asset.from };
      const there = effect.id ? libraryItems(root).find((i) => i.asset.id === effect.id) : undefined;
      if (there && !(await sure(`The EDGE Library already has ${there.asset.name}, version ${there.asset.version}${there.place ? `, in ${there.place}` : ''}. Replace it with this one?`, 'It stays where it is, with its version raised. Projects that took it can refresh from it.', 'Replace'))) return;
      const place = there ? there.place : await askFolder(context, root, effect.name, homePath(effect));
      if (place === undefined) return;
      const { bridge } = await game();
      const added = await addToLibrary(root, place, effect, (file) => copyEffect(bridge, from, effect.main, file));
      if (project) setNote(project, f!.file, added); // Refresh from Library can follow it from now on
      refresh();
      void vscode.window.showInformationMessage(`${added.asset.name} is in the EDGE Library${added.place ? `, in ${added.place}` : ''}, version ${added.asset.version}.`);
    }),
    command('edgefx.library.copyToDesk', async (row: Row) => {
      const item = itemOf(row);
      if (!item) return;
      if (onDesk(item.asset.id) && !(await sure(`The Desk already has ${item.asset.name}. Replace it with the Library's version ${item.asset.version}?`, 'Changes made to it on the Desk are lost.', 'Replace'))) return;
      const copy = await libraryToDesk(item);
      refresh();
      await EffectPage.show(hub, shownItem(copy, 'desk'));
    }),
    command('edgefx.library.remove', async (row: Row) => {
      const item = itemOf(row);
      if (!item || !(await sure(`Remove ${item.asset.name} from the EDGE Library?`, 'It goes to the Recycle Bin. Projects that took it keep their copy.', 'Move to Recycle Bin'))) return;
      await toRecycleBin(item.folder);
      refresh();
    }),
    command('edgefx.reveal', async (row: Row) => {
      const file = itemOf(row)?.file ?? fileOf(row)?.file;
      if (file) await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(file));
    }),
    command('edgefx.refreshViews', refresh),
  ];
}
