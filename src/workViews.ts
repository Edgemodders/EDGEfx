// The views every EDGE tool has, for effects: the Desk (what EDGEfx works on, for EDGEfx alone), the
// Project (the open REDcode project's effect files) and the Library (what is kept for good, shared by the
// EDGE tools). Each follows its folder on disk, and shows its welcome text when it has nothing to list.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { kindOf } from './effects/catalog.ts';
import { iconOf } from './effectsView.ts';
import type { Shown } from './hub.ts';
import { isGames } from './particles/effect.ts';
import { redcode } from './redcode.ts';
import { type Item, deskFolders, deskItems, deskRoot, libraryConfig, libraryItems, libraryRoot } from './work/items.ts';
import { type Project, type ProjectFile, newer, projectFiles } from './work/project.ts';

const nameOf = (gamePath: string) => gamePath.split('\\').pop()!.replace(/\.(effect|particle)$/, '');

/** What a page needs to show an item or a project's file. */
const shown = (file: string, gamePath: string, name: string, place: string, from?: string): Shown => ({ path: gamePath, name, kind: kindOf(from ?? gamePath), place, loops: false, length: 0, emitters: 0, also: [], beams: false, words: '', file });

export const shownItem = (item: Item, where: 'desk' | 'library'): Shown => shown(item.file, item.asset.main, item.asset.name, where === 'desk' ? 'On the Desk' : 'In the EDGE Library', item.asset.from);
export const shownFile = (f: ProjectFile): Shown => shown(f.file, f.path, nameOf(f.path), 'In the project');

/** A row for an effect on the Desk or in the Library. */
function itemRow(item: Item, where: 'desk' | 'library'): vscode.TreeItem {
  const entry = shownItem(item, where);
  const row = new vscode.TreeItem(item.asset.name);
  row.id = `${where}:${item.folder}`;
  row.description = [item.asset.from && `from ${nameOf(item.asset.from)}`, where === 'library' && `v${item.asset.version}`].filter(Boolean).join(' · ');
  row.tooltip = `${entry.kind}${item.asset.from ? `, copied from ${item.asset.from}` : ''}\n${item.asset.main}\n${item.file}`;
  row.iconPath = iconOf(entry.kind);
  row.contextValue = `edgefx.${where}`;
  row.command = { command: 'edgefx.openEffect', title: 'Open', arguments: [entry] };
  return row;
}

/** Calls back after a burst of changes under a folder. */
function follow(folder: string, pattern: string, changed: () => void): vscode.Disposable {
  const w = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(folder), pattern));
  let timer: NodeJS.Timeout | undefined;
  const soon = () => { clearTimeout(timer); timer = setTimeout(changed, 250); };
  w.onDidCreate(soon); w.onDidChange(soon); w.onDidDelete(soon);
  return new vscode.Disposable(() => { clearTimeout(timer); w.dispose(); });
}

/** What the three views share. */
abstract class View<Node> implements vscode.TreeDataProvider<Node> {
  protected readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  refresh(): void { this.changed.fire(); }
  abstract getChildren(node?: Node): Node[];
  abstract getTreeItem(node: Node): vscode.TreeItem;
}

export type DeskNode = { desk: Item } | { deskFolder: string };

export class DeskView extends View<DeskNode> {
  view: vscode.TreeView<DeskNode> | undefined;
  watch(): vscode.Disposable {
    fs.mkdirSync(deskRoot(), { recursive: true });
    return follow(deskRoot(), '**', () => this.refresh());
  }
  getChildren(node?: DeskNode): DeskNode[] {
    if (node && 'desk' in node) return [];
    return [...(node ? [] : deskFolders().map((deskFolder) => ({ deskFolder }))), ...deskItems().filter((i) => i.place === (node?.deskFolder ?? '')).map((desk) => ({ desk }))];
  }
  /** For showing a row: the folder it is in. */
  getParent(node: DeskNode): DeskNode | undefined { return 'desk' in node && node.desk.place ? { deskFolder: node.desk.place } : undefined; }
  getTreeItem(node: DeskNode): vscode.TreeItem {
    if ('desk' in node) return itemRow(node.desk, 'desk');
    const row = new vscode.TreeItem(node.deskFolder, vscode.TreeItemCollapsibleState.Collapsed);
    row.id = `deskFolder:${node.deskFolder}`;
    row.description = String(deskItems().filter((i) => i.place === node.deskFolder).length);
    row.iconPath = vscode.ThemeIcon.Folder;
    row.contextValue = 'edgefx.deskFolder';
    return row;
  }
  /** Opens a folder in the view, and selects it. */
  async showFolder(deskFolder: string): Promise<void> {
    this.refresh();
    await this.view?.reveal({ deskFolder }, { select: true, focus: false, expand: true });
  }
}

export type LibraryNode = { library: Item } | { folder: string };

export class LibraryView extends View<LibraryNode> {
  private items: Item[] = [];
  private root: string | undefined;
  private followed: vscode.Disposable | undefined;

  /** Follows where the Library is, which any EDGE tool may set, and what is in it. */
  watch(): vscode.Disposable {
    const config = follow(path.dirname(libraryConfig()), path.basename(libraryConfig()), () => this.refresh());
    this.refresh();
    return new vscode.Disposable(() => { config.dispose(); this.followed?.dispose(); });
  }

  override refresh(): void {
    const root = libraryRoot();
    if (root !== this.root) {
      this.followed?.dispose();
      this.followed = root ? follow(root, '**', () => this.changed.fire()) : undefined;
      this.root = root;
    }
    this.changed.fire();
  }

  /** The modder's folders, those that hold effects, and the effects in them. */
  getChildren(node?: LibraryNode): LibraryNode[] {
    if (node && 'library' in node) return [];
    if (!node) this.items = this.root ? libraryItems(this.root) : [];
    const at = node ? `${node.folder}/` : '';
    const folders = new Set(this.items.filter((i) => i.place.startsWith(at) && i.place.length > at.length).map((i) => at + i.place.slice(at.length).split('/')[0]));
    return [...[...folders].map((folder) => ({ folder })), ...this.items.filter((i) => i.place === (node?.folder ?? '')).map((library) => ({ library }))];
  }

  getTreeItem(node: LibraryNode): vscode.TreeItem {
    if ('library' in node) return itemRow(node.library, 'library');
    const row = new vscode.TreeItem(node.folder.split('/').pop()!, vscode.TreeItemCollapsibleState.Expanded);
    row.id = `folder:${node.folder}`;
    row.iconPath = vscode.ThemeIcon.Folder;
    return row;
  }
}

export type ProjectNode = { project: ProjectFile; newer?: { item: Item; had?: number } };

export class ProjectView extends View<ProjectNode> {
  private open: Project | undefined;
  private followed: vscode.Disposable | undefined;
  view: vscode.TreeView<ProjectNode> | undefined;

  /** Follows the project REDcode has open. */
  watch(): vscode.Disposable {
    let gone = false;
    let changes: vscode.Disposable | undefined;
    redcode().then((api) => {
      if (gone) return;
      this.follow(api.project());
      changes = api.onDidChangeProject((p) => this.follow(p));
    }).catch(() => this.follow(undefined)); // no REDcode: the view says no project is open
    return new vscode.Disposable(() => { gone = true; changes?.dispose(); this.followed?.dispose(); });
  }

  private follow(project: Project | undefined): void {
    this.open = project;
    this.followed?.dispose();
    this.followed = project && follow(project.dir, 'source/**', () => this.refresh());
    void vscode.commands.executeCommand('setContext', 'edgefx.projectOpen', !!project);
    if (this.view) this.view.description = project?.name;
    this.refresh();
  }

  getChildren(node?: ProjectNode): ProjectNode[] {
    if (node || !this.open) return [];
    const root = libraryRoot();
    let changed: ReturnType<typeof newer> = [];
    try { if (root) changed = newer(this.open, libraryItems(root)); } catch { /* the note cannot be read: no marks; the commands say why */ }
    return projectFiles(this.open).map((project) => ({ project, newer: changed.find((n) => n.path === project.path) }));
  }

  getTreeItem({ project: f, newer: n }: ProjectNode): vscode.TreeItem {
    const effect = f.kind === 'effect';
    const row = new vscode.TreeItem(nameOf(f.path));
    row.id = `project:${f.path}`;
    row.description = [n ? `newer in the Library (v${n.item.asset.version})` : '', effect ? '' : 'particle system', isGames(f.path) ? "in place of the game's own" : '', f.path.split('\\').slice(0, -1).join('\\')].filter(Boolean).join(' · ');
    row.tooltip = `${f.path}\n${f.file}${n ? `\nThe EDGE Library has version ${n.item.asset.version}; this project took ${n.had ?? 'an older one'}. Refresh from Library takes the newer one.` : ''}`;
    row.iconPath = effect ? iconOf(kindOf(f.path)) : new vscode.ThemeIcon('circle-small-filled');
    row.contextValue = `edgefx.project.${f.kind}${n ? '.newer' : ''}`;
    row.command = effect ? { command: 'edgefx.openEffect', title: 'Open', arguments: [shownFile(f)] } : { command: 'edgefx.openInREDcode', title: 'Open in REDcode', arguments: [shownFile(f)] };
    return row;
  }
}
