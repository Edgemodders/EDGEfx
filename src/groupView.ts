// Recolour a Group: several effects on one page, one colour for all. For the game's it asks where the new ones go: a
// folder on the Desk, or the open project in place of the game's own. The modder's own are changed where they are. Effects picked while the
// page is open are added to it, so a group can be gathered from more than one search.
import * as fs from 'node:fs';
import * as vscode from 'vscode';
import { type GroupRow, groupPage } from './effects/colourHtml.ts';
import type { Hub, Shown } from './hub.ts';
import { game, redcode } from './redcode.ts';
import { frameOf } from './webview.ts';
import { nearestName } from './effects/colours.ts';
import { colour } from './work/changeIt.ts';
import { deskFolders, deskItems, folderProblem, intoDeskFolder, tidyFolder } from './work/items.ts';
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
  private readonly done: (folder?: string) => void;

  private constructor(panel: vscode.WebviewPanel, hub: Hub, done: (folder?: string) => void) {
    this.panel = panel;
    this.hub = hub;
    this.done = done;
    frameOf(panel, hub.extensionUri);
    panel.onDidDispose(() => { if (GroupPage.open === this) GroupPage.open = undefined; });
    panel.webview.onDidReceiveMessage((m: { do?: string; hex?: string; keys?: string[] }) => {
      if (m.do === 'groupOff') this.off = new Set(m.keys);
      if (m.do === 'recolour' && m.hex) this.recolour(m.hex).catch((e) => void vscode.window.showErrorMessage(`EDGEfx: ${e instanceof Error ? e.message : String(e)}`));
    });
  }

  /** Opens the page with these, or adds them to the one that is open when they are of the same sort. */
  static async show(hub: Hub, picked: Shown[], done: (folder?: string) => void): Promise<void> {
    if (!picked.length && !GroupPage.open) throw new Error('Pick some effects first: find them, or hold Ctrl and click several.');
    const open = GroupPage.open ?? new GroupPage(vscode.window.createWebviewPanel('edgefx.group', 'Recolour a Group', vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true }), hub, done);
    GroupPage.open = open;
    if (open.list.length && !!open.list[0].file !== !!picked[0]?.file) { open.list = []; open.off.clear(); open.results.clear(); }
    for (const e of picked) if (!open.list.some((x) => keyOf(x) === keyOf(e))) open.list.push(e);
    open.panel.reveal();
    await open.draw();
  }

  static async restore(hub: Hub, panel: vscode.WebviewPanel, state: GroupState, done: (folder?: string) => void): Promise<void> {
    const page = new GroupPage(panel, hub, done);
    GroupPage.open = page;
    page.list = state.list.filter((e) => !e.file || fs.existsSync(e.file));
    page.off = new Set(state.off);
    page.hex = state.hex;
    await page.draw();
  }

  private async draw(): Promise<void> {
    const rows = this.list.map((e): GroupRow => ({ key: keyOf(e), name: e.name, detail: e.path, off: this.off.has(keyOf(e)), result: this.results.get(keyOf(e)) }));
    const state: GroupState = { list: this.list, off: [...this.off], hex: this.hex };
    this.panel.webview.html = frameOf(this.panel, this.hub.extensionUri)(groupPage(rows, this.hex, !!this.list[0]?.file), state);
  }

  /** Asks where the new ones go. Nothing when the modder thinks better of it. */
  private async where(rgb: [number, number, number], list: Shown[]): Promise<{ project: Project } | { folder: string } | undefined> {
    const project = await redcode().then((api) => api.project(), () => undefined);
    const desk = { label: '$(folder) On the Desk, in a folder', detail: 'To look at, play and change one by one first. From there the whole folder can go into a project' };
    const own = { label: project ? `$(replace-all) In ${project.name}, in place of the game's own` : "$(replace-all) In a project, in place of the game's own", detail: project ? 'With the mod installed, the game plays these everywhere it played its own' : 'Open a project in REDcode first' };
    const pick = await vscode.window.showQuickPick([desk, own], { title: `Recolour ${list.length} effects`, placeHolder: 'Where should the new ones go?', ignoreFocusOut: true });
    if (!pick) return undefined;
    if (pick === own) {
      if (!project) throw new Error("No REDcode project is open. Open one to put effects in place of the game's own.");
      const there = list.filter((e) => fs.existsSync(fileInProject(project, e.path))).length;
      if (there && (await vscode.window.showWarningMessage(`${project.name} already has ${there} of these ${list.length}. Replace ${there === 1 ? 'it' : 'them'}?`, { modal: true, detail: "They are made anew from the game's own, in the colour you chose. Other changes made to them are lost." }, 'Replace')) !== 'Replace') return undefined;
      return { project };
    }
    const typed = await vscode.window.showInputBox({ title: 'A Folder on the Desk', prompt: 'For the recoloured effects. An existing folder can be named too', value: `Recoloured ${nearestName(rgb)}`, validateInput: folderProblem, ignoreFocusOut: true });
    if (typed === undefined) return undefined;
    const folder = deskFolders().find((f) => f.toLowerCase() === typed.trim().toLowerCase()) ?? typed.trim();
    const again = deskItems().filter((i) => i.place === folder && list.some((e) => e.path === i.asset.from)).length;
    if (again && (await vscode.window.showWarningMessage(`${folder} on the Desk already has ${again} of these ${list.length}. Replace ${again === 1 ? 'it' : 'them'}?`, { modal: true, detail: "They are made anew from the game's own, in the colour you chose. Other changes made to them are lost. What else is in the folder stays." }, 'Replace')) !== 'Replace') return undefined;
    return { folder };
  }

  private async recolour(hex: string): Promise<void> {
    if (this.busy) return;
    const rgb = colour(hex);
    const list = this.list.filter((e) => !this.off.has(keyOf(e)));
    if (!list.length) throw new Error('Tick at least one effect.');
    const own = !!list[0].file;
    const to = own ? undefined : await this.where(rgb, list);
    if (!own && !to) return;
    const project = to && 'project' in to ? to.project : undefined;
    const folder = to && 'folder' in to ? to.folder : '';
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
            } else result = await this.toDesk(e, folder, rgb, bridge);
          } catch (err) {
            result = { ok: false, text: err instanceof Error ? err.message : String(err) };
          }
          this.results.set(keyOf(e), result);
        }
      });
    } finally {
      this.busy = false;
    }
    tidyFolder(folder); // when none of them had a colour
    this.done(folder || undefined);
    await this.draw();
    const did = [...this.results.values()].filter((r) => r.ok).length;
    const at = own ? '' : project ? ` They are in ${project.name}, in place of the game's own.` : did ? ` They are on the Desk, in ${folder}. Open any of them to change it, or right-click the folder to put all of them in a project.` : '';
    const left = did < list.length ? ` The other ${list.length - did} had no colour to change, or could not be: the list says why.` : '';
    const says = `${did} of ${list.length} effects recoloured.${at}${left}`;
    void this.panel.webview.postMessage({ said: says });
    void vscode.window.showInformationMessage(says);
  }

  /** A copy on the Desk, written only when a colour of it changed. */
  private async toDesk(e: Shown, folder: string, rgb: [number, number, number], bridge: Awaited<ReturnType<typeof game>>['bridge']): Promise<{ ok: boolean; text: string }> {
    let result = { ok: false, text: '' };
    const none = new Error('none');
    try {
      await intoDeskFolder(folder, e.name, e.path, async (file, gamePath) => {
        result = inShort(await recolouredCopy(bridge, { path: e.path }, gamePath, file, rgb));
        if (!result.ok) throw none;
      });
    } catch (err) { if (err !== none) throw err; }
    return result;
  }
}
