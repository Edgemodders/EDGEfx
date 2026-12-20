// The Create view: a new effect from the modder's words, from a plain start, or from a copy of one of the game's. It
// lands on the Desk and its page opens, as EDGEanim's Create does for animations.
import * as vscode from 'vscode';
import { COLOURS } from './effects/colours.ts';
import { createForm } from './effects/createHtml.ts';
import { type KeyState, fixKey, fromWords, keyState, onKeys } from './fromWords.ts';
import type { Hub } from './hub.ts';
import { EffectPage } from './page.ts';
import { game } from './redcode.ts';
import { STARTS } from './work/create.ts';
import { createOnDesk } from './work/makeIt.ts';
import { SIDE, readWords } from './work/words.ts';
import { shownItem } from './workViews.ts';

interface Form { do?: string; state?: KeyState; words?: string; start?: string; colour?: string; metres?: string; seconds?: string; name?: string }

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
}
