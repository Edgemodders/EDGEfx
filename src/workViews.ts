// The views every EDGE tool has, for effects: the Desk (what EDGEfx works on, for EDGEfx alone), the
// Project (the open REDcode project's effect files) and the Library (what is kept for good, shared by the
// EDGE tools). Each follows its folder on disk, and shows its welcome text when it has nothing to list.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { kindOf } from './effects/catalog.ts';
import { iconOf } from './effectsView.ts';
import { Filter, viewState } from './filter.ts';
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

/** A line in a view that a filter emptied, saying so. */
export type Note = { note: string };

function noteRow(note: string): vscode.TreeItem {
  const row = new vscode.TreeItem(note, vscode.TreeItemCollapsibleState.None);
  row.tooltip = note;
  row.iconPath = new vscode.ThemeIcon('filter');
  return row;
}

/** What the three views share, their Filter among it. */
abstract class View<Node> implements vscode.TreeDataProvider<Node | Note> {
  protected readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  readonly filter = new Filter();
  view: vscode.TreeView<Node | Note> | undefined;
  /** The view's own words for its header, beside the filter's. */
  protected title: string | undefined;
  refresh(): void { this.changed.fire(); }
  /** Narrows the view to what has every word as typed in its name or path; an empty text shows all again. */
  narrow(text: string, context: string): void {
    this.filter.set(text);
    void vscode.commands.executeCommand('setContext', context, this.filter.on);
    this.header();
    this.refresh();
  }
  /** How many rows of effects the filter keeps, and of how many; set as the view lists them. */
  protected kept: number | undefined;
  protected of: number | undefined;
  /** The header (the view's own words, then a short word for the filter) and the line above the rows (the filter in full). */
  protected header(): void {
    if (!this.view) return;
    const state = viewState({ filter: this.filter.on && this.kept !== undefined ? this.filter.text : undefined, shown: this.kept ?? 0, of: this.of ?? 0 });
    this.view.description = [this.title, this.filter.on ? 'filter' : ''].filter(Boolean).join(' · ') || undefined;
    this.view.message = state.message;
  }
  /** Notes how many the filter kept, of how many, and shows it when it changed. */
  protected keptNow(n: number, of: number): void {
    if (n === this.kept && of === this.of) return;
    this.kept = n;
    this.of = of;
    this.header();
  }
  abstract getChildren(node?: Node | Note): (Node | Note)[];
  abstract getTreeItem(node: Node | Note): vscode.TreeItem;
}

export type DeskNode = { desk: Item } | { deskFolder: string };

/** Whether the filter keeps an effect on the Desk or in the Library: by its name, its game path, where it came from, or its folder. */
const keepsItem = (filter: Filter, i: Item) => filter.keeps(i.asset.name, i.asset.main, i.asset.from, i.place);

export class DeskView extends View<DeskNode> {
  /** The folders open now. VS Code forgets a row's state once a filter hid it, so the view keeps it, and a folder comes back as it was. */
  private readonly open = new Set<string>();
  /** The folders a filter opened that were folded: they fold again when it goes. Not the modder's own state, so never kept in open. */
  private readonly byFilter = new Set<string>();
  /**
   * The folders folded by hand while this filter is on. They stay folded as its words change and after the Clear, until a
   * new filter finds something in them (the owner's rule for every EDGE tool, 2026-12-25).
   */
  private readonly foldedUnder = new Set<string>();
  watch(): vscode.Disposable {
    fs.mkdirSync(deskRoot(), { recursive: true });
    const keep = (open: boolean) => (e: vscode.TreeViewExpansionEvent<DeskNode | Note>) => {
      if (!('deskFolder' in e.element)) return;
      const f = e.element.deskFolder;
      if (this.filter.on) {
        if (open) this.foldedUnder.delete(f); else this.foldedUnder.add(f);
        if (this.byFilter.has(f)) return; // the filter's own row: open or not, it was folded before the filter
      }
      if (open) this.open.add(f); else this.open.delete(f);
    };
    return vscode.Disposable.from(
      follow(deskRoot(), '**', () => this.refresh()),
      ...(this.view ? [this.view.onDidExpandElement(keep(true)), this.view.onDidCollapseElement(keep(false))] : []),
    );
  }
  getChildren(node?: DeskNode | Note): (DeskNode | Note)[] {
    if (node && !('deskFolder' in node)) return [];
    const items = deskItems();
    const kept = items.filter((i) => keepsItem(this.filter, i));
    if (!node) this.keptNow(kept.length, items.length);
    if (!node && this.filter.on && items.length && !kept.length) return [{ note: this.filter.emptied('effect on the Desk') }];
    // A folder stays while it holds an effect the filter keeps, or its own name has the words.
    const folders = node ? [] : deskFolders().filter((f) => !this.filter.on || this.filter.keeps(f) || kept.some((i) => i.place === f));
    const inFolder = node && this.filter.keeps(node.deskFolder) ? items : kept;
    return [...folders.map((deskFolder) => ({ deskFolder })), ...inFolder.filter((i) => i.place === (node?.deskFolder ?? '')).map((desk) => ({ desk }))];
  }
  /**
   * A filter also opens the folders that hold what it keeps, so the effects it keeps are seen. A folded one gets a row of
   * its own while the filter is on (another id, shown open), so VS Code drops it when the filter goes, and the folder's
   * own row comes back folded, as the modder left it. Opening it with reveal would count as opened by hand.
   * Worked out again at each change of words, so a folder that only the new words find opens too, but never one the
   * modder folded under this filter: that one keeps its own row, folded. The Clear forgets those folds, so the next
   * filter opens what it finds.
   */
  override narrow(text: string, context: string): void {
    this.filter.set(text);
    this.byFilter.clear();
    if (!this.filter.on) this.foldedUnder.clear();
    else for (const i of deskItems()) if (i.place && !this.open.has(i.place) && !this.foldedUnder.has(i.place) && keepsItem(this.filter, i)) this.byFilter.add(i.place);
    super.narrow(text, context);
  }
  /** For showing a row: the folder it is in. */
  getParent(node: DeskNode | Note): DeskNode | undefined { return 'desk' in node && node.desk.place ? { deskFolder: node.desk.place } : undefined; }
  getTreeItem(node: DeskNode | Note): vscode.TreeItem {
    if ('note' in node) return noteRow(node.note);
    if ('desk' in node) return itemRow(node.desk, 'desk');
    const opened = this.filter.on && this.byFilter.has(node.deskFolder);
    const row = new vscode.TreeItem(node.deskFolder, opened || this.open.has(node.deskFolder) ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed);
    // The same with a filter or without, so a folder stays open or closed as it was; but one the filter opened has its own.
    row.id = `deskFolder:${node.deskFolder}${opened ? ':filter' : ''}`;
    row.description = String(this.getChildren(node).length);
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
  /**
   * The Library's folders start open. Those folded by hand are kept here (VS Code forgets a row a filter hid), and a
   * filter opens the folded ones its matches are in, with rows of their own, as on the Desk (the owner's rule of
   * 2026-12-25; EDGEweb's run of 2026-12-28 found the Library had none of it).
   */
  private readonly folded = new Set<string>();
  private readonly byFilter = new Set<string>();
  private readonly foldedUnder = new Set<string>();

  /** Follows where the Library is, which any EDGE tool may set, and what is in it. */
  watch(): vscode.Disposable {
    const config = follow(path.dirname(libraryConfig()), path.basename(libraryConfig()), () => this.refresh());
    const keep = (open: boolean) => (e: vscode.TreeViewExpansionEvent<LibraryNode | Note>) => {
      if (!('folder' in e.element)) return;
      const f = e.element.folder;
      if (this.filter.on) {
        if (open) this.foldedUnder.delete(f); else this.foldedUnder.add(f);
        if (this.byFilter.has(f)) return; // the filter's own row: it was folded before the filter
      }
      if (open) this.folded.delete(f); else this.folded.add(f);
    };
    const rows = this.view ? [this.view.onDidExpandElement(keep(true)), this.view.onDidCollapseElement(keep(false))] : [];
    this.refresh();
    return new vscode.Disposable(() => { config.dispose(); this.followed?.dispose(); rows.forEach((r) => r.dispose()); });
  }

  /** A filter opens the folded folders its matches are in, every one on the way down, but none folded under this filter. */
  override narrow(text: string, context: string): void {
    this.filter.set(text);
    this.byFilter.clear();
    if (!this.filter.on) this.foldedUnder.clear();
    else if (this.root) {
      for (const i of libraryItems(this.root)) {
        if (!i.place || !keepsItem(this.filter, i)) continue;
        const parts = i.place.split('/');
        for (let k = 1; k <= parts.length; k++) {
          const f = parts.slice(0, k).join('/');
          if (this.folded.has(f) && !this.foldedUnder.has(f)) this.byFilter.add(f);
        }
      }
    }
    super.narrow(text, context);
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

  /** The modder's folders, those that hold effects (the filter keeps), and the effects in them. */
  getChildren(node?: LibraryNode | Note): (LibraryNode | Note)[] {
    if (node && !('folder' in node)) return [];
    if (!node) this.items = this.root ? libraryItems(this.root) : [];
    const kept = this.items.filter((i) => keepsItem(this.filter, i));
    if (!node) this.keptNow(kept.length, this.items.length);
    if (!node && this.filter.on && this.items.length && !kept.length) return [{ note: this.filter.emptied('effect in the Library') }];
    const at = node ? `${node.folder}/` : '';
    const folders = new Set(kept.filter((i) => i.place.startsWith(at) && i.place.length > at.length).map((i) => at + i.place.slice(at.length).split('/')[0]));
    return [...[...folders].map((folder) => ({ folder })), ...kept.filter((i) => i.place === (node?.folder ?? '')).map((library) => ({ library }))];
  }

  getTreeItem(node: LibraryNode | Note): vscode.TreeItem {
    if ('note' in node) return noteRow(node.note);
    if ('library' in node) return itemRow(node.library, 'library');
    const opened = this.filter.on && this.byFilter.has(node.folder);
    const row = new vscode.TreeItem(node.folder.split('/').pop()!, opened || !this.folded.has(node.folder) ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed);
    row.id = `folder:${node.folder}${opened ? ':filter' : ''}`;
    row.iconPath = vscode.ThemeIcon.Folder;
    return row;
  }
}

export type ProjectNode = { project: ProjectFile; newer?: { item: Item; had?: number } };

export class ProjectView extends View<ProjectNode> {
  private open: Project | undefined;
  private followed: vscode.Disposable | undefined;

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
    this.title = project?.name;
    this.header();
    this.refresh();
  }

  getChildren(node?: ProjectNode | Note): (ProjectNode | Note)[] {
    if (node || !this.open) return [];
    const root = libraryRoot();
    let changed: ReturnType<typeof newer> = [];
    try { if (root) changed = newer(this.open, libraryItems(root)); } catch { /* the note cannot be read: no marks; the commands say why */ }
    const files = projectFiles(this.open);
    const kept = files.filter((f) => this.filter.keeps(nameOf(f.path), f.path));
    this.keptNow(kept.length, files.length);
    if (this.filter.on && files.length && !kept.length) return [{ note: this.filter.emptied('file in the project') }];
    return kept.map((project) => ({ project, newer: changed.find((n) => n.path === project.path) }));
  }

  getTreeItem(node: ProjectNode | Note): vscode.TreeItem {
    if ('note' in node) return noteRow(node.note);
    const { project: f, newer: n } = node;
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
