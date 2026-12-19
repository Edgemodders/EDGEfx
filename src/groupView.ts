// Recolour a Group: several effects on one page, one colour for all. The game's go into the open project in place of
// the game's own, or to the Desk as copies; the modder's own are changed where they are. Effects picked while the
// page is open are added to it, so a group can be gathered from more than one search.
import * as fs from 'node:fs';
import * as vscode from 'vscode';
import { type GroupRow, groupPage } from './effects/colourHtml.ts';
import type { Hub, Shown } from './hub.ts';
import { game, redcode } from './redcode.ts';
import { frameOf } from './webview.ts';
import { colour } from './work/changeIt.ts';
import { copyName, deskPath, newOnDesk } from './work/items.ts';
import { type Project, fileInProject, setNote } from './work/project.ts';
import { inShort, recolourInPlace, recolouredCopy } from './work/recolour.ts';

const keyOf = (e: Shown) => e.file ?? e.path;

export interface GroupState { list: Shown[]; off: string[]; hex: string }

export class GroupPage {
  private static open: GroupPage | undefined;
  private list: Shown[] = [];
  private off = new Set<string>();
  private hex = '#286eff';
  private results = new Map<string, { ok: boolean; text: string }>();
  private busy = false;
  private readonly panel: vscode.WebviewPanel;
  private readonly hub: Hub;
  private readonly done: () => void;

  private constructor(panel: vscode.WebviewPanel, hub: Hub, done: () => void) {
    this.panel = panel;
    this.hub = hub;
    this.done = done;
    frameOf(panel, hub.extensionUri);
    panel.onDidDispose(() => { if (GroupPage.open === this) GroupPage.open = undefined; });
    panel.webview.onDidReceiveMessage((m: { do?: string; hex?: string; where?: string; key?: string; on?: boolean; keys?: string[] }) => {
      if (m.do === 'groupOff') this.off = new Set(m.keys);
      if (m.do === 'recolour' && m.hex) this.recolour(m.hex, m.where).catch((e) => void vscode.window.showErrorMessage(`EDGEfx: ${e instanceof Error ? e.message : String(e)}`));
    });
  }

  /** Opens the page with these, or adds them to the one that is open when they are of the same sort. */
  static async show(hub: Hub, picked: Shown[], done: () => void): Promise<void> {
    if (!picked.length && !GroupPage.open) throw new Error('Pick some effects first: find them, or hold Ctrl and click several.');
    const open = GroupPage.open ?? new GroupPage(vscode.window.createWebviewPanel('edgefx.group', 'Recolour a Group', vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true }), hub, done);
    GroupPage.open = open;
    if (open.list.length && !!open.list[0].file !== !!picked[0]?.file) { open.list = []; open.off.clear(); open.results.clear(); }
    for (const e of picked) if (!open.list.some((x) => keyOf(x) === keyOf(e))) open.list.push(e);
    open.panel.reveal();
    await open.draw();
  }

  static async restore(hub: Hub, panel: vscode.WebviewPanel, state: GroupState, done: () => void): Promise<void> {
    const page = new GroupPage(panel, hub, done);
    GroupPage.open = page;
    page.list = state.list.filter((e) => !e.file || fs.existsSync(e.file));
    page.off = new Set(state.off);
    page.hex = state.hex;
    await page.draw();
  }

  private async draw(): Promise<void> {
    const project = await redcode().then((api) => api.project(), () => undefined);
    const rows = this.list.map((e): GroupRow => ({ key: keyOf(e), name: e.name, detail: e.path, off: this.off.has(keyOf(e)), result: this.results.get(keyOf(e)) }));
    const state: GroupState = { list: this.list, off: [...this.off], hex: this.hex };
    this.panel.webview.html = frameOf(this.panel, this.hub.extensionUri)(groupPage(rows, this.hex, !!this.list[0]?.file, project?.name), state);
  }

  private async recolour(hex: string, where: string | undefined): Promise<void> {
    if (this.busy) return;
    const rgb = colour(hex);
    const list = this.list.filter((e) => !this.off.has(keyOf(e)));
    if (!list.length) throw new Error('Tick at least one effect.');
    const own = !!list[0].file;
    let project: Project | undefined;
    if (!own && where === 'project') {
      project = (await redcode()).project();
      if (!project) throw new Error("No REDcode project is open. Open one to put effects in place of the game's own.");
      const there = list.filter((e) => fs.existsSync(fileInProject(project!, e.path))).length;
      if (there && (await vscode.window.showWarningMessage(`${project.name} already has ${there} of these ${list.length}. Replace ${there === 1 ? 'it' : 'them'}?`, { modal: true, detail: "They are made anew from the game's own, in the colour you chose. Other changes made to them are lost." }, 'Replace')) !== 'Replace') return;
    }
    this.busy = true;
    this.hex = hex;
    this.results.clear();
    try {
      const { bridge, dir } = await game();
      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'EDGEfx recolours the group', cancellable: true }, async (progress, token) => {
        for (const [n, e] of list.entries()) {
          if (token.isCancellationRequested) break;
          progress.report({ message: `${n + 1} of ${list.length}: ${e.name}`, increment: 100 / list.length });
          let result: { ok: boolean; text: string };
          try {
            if (own) result = inShort(await recolourInPlace(bridge, e.file!, rgb, dir));
            else if (project) {
              const file = fileInProject(project, e.path);
              result = inShort(await recolouredCopy(bridge, { path: e.path }, e.path, file, rgb));
              if (result.ok) setNote(project, file);
            } else result = await this.toDesk(e, rgb, bridge);
          } catch (err) {
            result = { ok: false, text: err instanceof Error ? err.message : String(err) };
          }
          this.results.set(keyOf(e), result);
        }
      });
    } finally {
      this.busy = false;
    }
    this.done();
    await this.draw();
    const did = [...this.results.values()].filter((r) => r.ok).length;
    void this.panel.webview.postMessage({ said: `${did} of ${list.length} recoloured${own ? '' : project ? `, in ${project.name} in place of the game's own` : ', on the Desk'}.${did < list.length ? ' The list says what became of the others.' : ''}` });
  }

  /** A copy on the Desk, written only when a colour of it changed. */
  private async toDesk(e: Shown, rgb: [number, number, number], bridge: Awaited<ReturnType<typeof game>>['bridge']): Promise<{ ok: boolean; text: string }> {
    const name = copyName(e.name);
    let result = { ok: false, text: '' };
    const none = new Error('none');
    try {
      await newOnDesk(name, e.path, async (file) => {
        result = inShort(await recolouredCopy(bridge, { path: e.path }, deskPath(name), file, rgb));
        if (!result.ok) throw none;
      });
    } catch (err) { if (err !== none) throw err; }
    return result;
  }
}
