// The Create view: a new effect from the modder's words, from a plain start, or from a copy of one of the game's. It
// lands on the Desk and its page opens, as EDGEanim's Create does for animations.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { COLOURS } from './effects/colours.ts';
import { GLB_START, createForm } from './effects/createHtml.ts';
import { type Motion, MOTIONS } from './shatter/motion.ts';
import { SHAPES, type ShapeId } from './shatter/shape.ts';
import { shatterOnDesk } from './work/shatterIt.ts';
import { type KeyState, fixKey, fromWords, keyState, onKeys } from './fromWords.ts';
import type { Hub } from './hub.ts';
import { EffectPage } from './page.ts';
import { game } from './redcode.ts';
import { STARTS } from './work/create.ts';
import { createOnDesk } from './work/makeIt.ts';
import { SIDE, readWords } from './work/words.ts';
import { shownItem } from './workViews.ts';

interface Form { do?: string; state?: KeyState; words?: string; start?: string; colour?: string; metres?: string; seconds?: string; name?: string; motion?: string; strength?: string; across?: string; life?: string }

export class CreateView implements vscode.WebviewViewProvider {
  private view: vscode.WebviewView | undefined;
  private listening = false;
  private readonly hub: Hub;
  private readonly changed: () => void;
  constructor(hub: Hub, changed: () => void) { this.hub = hub; this.changed = changed; }

  async focus(): Promise<void> {
    await vscode.commands.executeCommand('edgefx.create.focus');
    this.post({ focus: true });
  }

  private post(m: unknown): void { void this.view?.webview.postMessage(m); }

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    const media = vscode.Uri.joinPath(this.hub.extensionUri, 'media');
    const w = view.webview;
    w.options = { enableScripts: true, localResourceRoots: [media] };
    const at = (f: string) => w.asWebviewUri(vscode.Uri.joinPath(media, f));
    w.html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${w.cspSource}; script-src ${w.cspSource};">
<link rel="stylesheet" href="${at('create.css')}"><link rel="stylesheet" href="${at('buttons.css')}"></head>
<body>${createForm()}<script src="${at('create.js')}"></script></body></html>`;
    w.onDidReceiveMessage((m: Form) => void this.on(m).catch((e) => void vscode.window.showErrorMessage(`EDGEfx: ${e instanceof Error ? e.message : String(e)}`)));
    view.onDidChangeVisibility(() => { if (view.visible) void this.key(); });
    view.onDidDispose(() => { this.view = undefined; });
  }

  private async key(): Promise<void> {
    this.post({ key: await keyState() });
    if (!this.listening) { this.listening = true; await onKeys(() => void this.key()).catch(() => { this.listening = false; }); }
  }

  private async on(m: Form): Promise<void> {
    if (m.do === 'ready') await this.key();
    if (m.do === 'key') { await fixKey(m.state); await this.key(); }
    if (m.do === 'read') this.post({ read: readWords(m.words ?? '') });
    if (m.do === 'words' || m.do === 'new') await this.make(m);
  }

  private async make(m: Form): Promise<void> {
    if (m.start === GLB_START || SHAPES.some((s) => s.id === m.start)) return this.shatter(m);
    const words = m.words?.trim() ?? '';
    const { bridge, dir } = await game();
    const { item, note } = await createOnDesk(bridge, {
      start: m.start || STARTS[0].id, name: m.name, words, rgb: COLOURS[m.colour ?? ''], metres: Number(m.metres), seconds: Number(m.seconds),
      ...(m.do === 'words' ? { draw: async () => ({ file: (await fromWords('sheet', words)).file, columns: SIDE.sheet, rows: SIDE.sheet }) } : {}),
    }, this.hub.pictureStaging, dir);
    if (note) void vscode.window.showWarningMessage(note);
    this.post({ made: true });
    this.changed();
    await EffectPage.show(this.hub, shownItem(item, 'desk'));
  }

  /** Shatter: a shape broken into pieces that each carry the picture. A 3D file of the modder's is asked for here. */
  private async shatter(m: Form): Promise<void> {
    let shape: ShapeId | { glb: string } = m.start as ShapeId;
    if (m.start === GLB_START) {
      const fab = path.join(process.env.LOCALAPPDATA ?? '', 'EDGEfab');
      const [picked] = await vscode.window.showOpenDialog({
        title: 'A 3D shape to shatter: each triangle becomes a piece, up to 90', openLabel: 'Shatter', canSelectMany: false,
        filters: { 'Binary glTF': ['glb'] }, ...(fs.existsSync(fab) ? { defaultUri: vscode.Uri.file(fab) } : {}),
      }) ?? [];
      if (!picked) return;
      shape = { glb: picked.fsPath };
    }
    const words = m.words?.trim() ?? '';
    const motion = (MOTIONS.find((x) => x.id === m.motion)?.id ?? 'burst') as Motion;
    const { bridge, dir } = await game();
    const { item, pieces, note } = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'EDGEfx: shattering' }, (p) => {
      let last = 0;
      return shatterOnDesk(bridge, {
        shape, motion, strength: Number(m.strength), metres: Number(m.across), seconds: Number(m.life), name: m.name, rgb: COLOURS[m.colour ?? ''],
        ...(m.do === 'words' ? { draw: async () => ({ file: (await fromWords('sheet', words)).file, columns: SIDE.sheet, rows: SIDE.sheet }) } : {}),
      }, this.hub.pictureStaging, dir, undefined, (done, of) => { p.report({ message: `piece ${done} of ${of}`, increment: ((done - last) / of) * 100 }); last = done; });
    });
    if (note) void vscode.window.showWarningMessage(note);
    void vscode.window.showInformationMessage(`EDGEfx: ${item.asset.name} is on the Desk, in ${pieces} pieces.`);
    this.post({ made: true });
    this.changed();
    await EffectPage.show(this.hub, shownItem(item, 'desk'));
  }
}
