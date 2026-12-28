// The Effects view: every effect of the game, by kind and by where it belongs. A click opens its page,
// the button on a row plays it. Search decides which effects are in the view, by loose words that may begin any of an
// effect's words (its path, kind, emitters, loops, light, sound); Filter narrows what is there to those with every word
// as typed in their name or path. Both show in full on a line above the rows, with a short word in the header, and one
// Clear button takes the filter off first, then the search.
import * as vscode from 'vscode';
import { type Entry, KIND_ORDER, matches, wanted } from './effects/catalog.ts';
import { Filter, viewState } from './filter.ts';
import { FoldRule } from './foldRule.ts';
import type { Hub } from './hub.ts';

export type Node = { kind: string; entries: Entry[] } | { kind: string; place: string; entries: Entry[] } | { entry: Entry } | { note: string };

const ICONS: Record<string, string> = {
  Explosions: 'flame', 'Muzzle flashes': 'target', 'Bullet trails': 'arrow-right', Blood: 'heart', 'Breaking things': 'extensions', Impacts: 'record', Electricity: 'zap', Sparks: 'sparkle',
  Fire: 'flame', 'Smoke and steam': 'cloud', 'Water and liquids': 'beaker', 'Holograms and glitches': 'broadcast', 'Lights and lasers': 'lightbulb', 'Marks and decals': 'paintcan', Nature: 'bug', 'On the screen': 'device-desktop', Other: 'symbol-misc',
};

export const iconOf = (kind: string) => new vscode.ThemeIcon(ICONS[kind] ?? 'symbol-misc');

const group = (entries: Entry[], by: (e: Entry) => string) => {
  const out = new Map<string, Entry[]>();
  for (const e of entries) { const k = by(e); const l = out.get(k); if (l) l.push(e); else out.set(k, [e]); }
  return out;
};

export class EffectsView implements vscode.TreeDataProvider<Node> {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  private words: string[] = [];
  /** A search or a filter that left few effects shows them all at once. */
  private few = false;
  text = '';
  readonly filter = new Filter();
  view: vscode.TreeView<Node> | undefined;
  /** Which kinds and places are open, by the owner's rule for every EDGE tool (src/foldRule.ts). They start folded. */
  private readonly rows = new FoldRule(false);

  private readonly hub: Hub;

  constructor(hub: Hub) {
    this.hub = hub;
    hub.onDidChange(() => this.changed.fire());
  }

  private static keyOf(node: Node): string | undefined {
    return 'entries' in node ? `${node.kind}|${'place' in node ? node.place : ''}` : undefined;
  }

  /** Notes the rows folded and opened by hand. */
  follow(): vscode.Disposable {
    if (!this.view) return new vscode.Disposable(() => undefined);
    const keep = (open: boolean) => (e: vscode.TreeViewExpansionEvent<Node>) => {
      const key = EffectsView.keyOf(e.element);
      if (key) this.rows.note(key, open);
    };
    return vscode.Disposable.from(this.view.onDidExpandElement(keep(true)), this.view.onDidCollapseElement(keep(false)));
  }

  /** Searches: the view then has the effects with every word of a text; an empty text clears the search, and the filter stays. */
  find(text: string): void {
    this.text = text.trim();
    this.words = wanted(text);
    this.rows.search(this.words.length > 0);
    void vscode.commands.executeCommand('setContext', 'edgefx.finding', this.words.length > 0);
    this.changed.fire();
  }

  /** Narrows what the view has; an empty text clears the filter, and the search stays. */
  narrow(text: string): void {
    this.filter.set(text);
    this.rows.filter(this.filter.on);
    void vscode.commands.executeCommand('setContext', 'edgefx.filtering.effects', this.filter.on);
    this.changed.fire();
  }

  /** What the view shows. Nothing with neither a search nor a filter: the whole game is no group. */
  async found(): Promise<Entry[]> {
    if (!this.words.length && !this.filter.on) return [];
    return (await this.hub.catalog()).entries.filter((e) => matches(e, this.words) && this.filter.keeps(e.name, e.path));
  }

  async getChildren(node?: Node): Promise<Node[]> {
    if (!node) {
      let all: Entry[];
      try { all = (await this.hub.catalog()).entries; } catch (e) { this.tell(undefined); return [{ note: e instanceof Error ? e.message : String(e) }]; }
      const hits = all.filter((e) => matches(e, this.words));
      const found = hits.filter((e) => this.filter.keeps(e.name, e.path));
      this.few = (this.words.length > 0 || this.filter.on) && found.length <= 60;
      const state = viewState({ search: this.words.length ? this.text : undefined, hits: hits.length, filter: this.filter.on ? this.filter.text : undefined, shown: found.length, of: hits.length });
      this.tell(state.short ?? `${all.length}`, state.message);
      if (!hits.length) return [{ note: 'Clear the Search: no effect has all those words. Or search with fewer, such as "steam".' }];
      if (!found.length) return [{ note: this.filter.emptied(this.words.length ? 'effect the search found' : 'effect') }];
      const kinds = group(found, (e) => e.kind);
      return KIND_ORDER.filter((k) => kinds.has(k)).map((kind) => ({ kind, entries: kinds.get(kind)! }));
    }
    if ('entry' in node || 'note' in node) return [];
    if ('place' in node) return node.entries.map((entry) => ({ entry }));
    if (node.entries.length <= 30) return node.entries.map((entry) => ({ entry }));
    return [...group(node.entries, (e) => e.place)].sort((a, b) => a[0].localeCompare(b[0])).map(([place, entries]) => ({ kind: node.kind, place, entries }));
  }

  /** The header (the count, or a short word for what is on) and the line above the rows (the search and the filter in full). */
  private tell(text: string | undefined, message?: string): void {
    if (!this.view) return;
    this.view.description = text;
    this.view.message = message;
  }

  getTreeItem(node: Node): vscode.TreeItem {
    const { Collapsed, Expanded, None } = vscode.TreeItemCollapsibleState;
    if ('note' in node) { const item = new vscode.TreeItem(node.note, None); item.tooltip = node.note; item.iconPath = new vscode.ThemeIcon('info'); return item; }
    if ('entry' in node) {
      const e = node.entry;
      const item = new vscode.TreeItem(e.name, None);
      item.description = [e.loops ? 'loops' : '', ...e.also].filter(Boolean).join(' · ');
      item.tooltip = `${e.path}\n${e.loops ? 'Plays until it is stopped' : `Plays once, ${Number(e.length.toPrecision(3))} s`}; ${e.emitters} ${e.emitters === 1 ? 'emitter' : 'emitters'}${e.also.length ? `; also ${e.also.join(', ')}` : ''}`;
      item.contextValue = 'edgefx.effect';
      item.iconPath = new vscode.ThemeIcon('circle-small-filled');
      item.command = { command: 'edgefx.openEffect', title: 'Open', arguments: [e] };
      return item;
    }
    const key = EffectsView.keyOf(node)!;
    // The state from the rule; the id changes with the rule's context, and with whether the words leave few (a broad
    // filter narrowed to a few matches opens them: EDGEweb's run of 2026-12-28), so VS Code takes it rather than its own
    // memory. A fold by hand is in the rule, so a new id keeps it.
    const item = new vscode.TreeItem('place' in node ? node.place : node.kind, this.rows.isOpen(key, this.few) ? Expanded : Collapsed);
    item.id = `${this.rows.context}|${this.few ? 'few' : 'many'}|${key}`;
    item.description = String(node.entries.length);
    item.iconPath = 'place' in node ? vscode.ThemeIcon.Folder : iconOf(node.kind);
    return item;
  }
}
