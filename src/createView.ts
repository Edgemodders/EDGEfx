// The Create view: a new effect from the modder's words, from a plain start, or from a copy of one of the game's. It
// lands on the Desk and its page opens, as EDGEanim's Create does for animations.
import * as fs from 'node:fs';
import * as vscode from 'vscode';
import { COLOURS } from './effects/colours.ts';
import { createForm } from './effects/createHtml.ts';
import { type KeyState, fixKey, fromWords, keyState, onKeys } from './fromWords.ts';
import type { Hub } from './hub.ts';
import { EffectPage } from './page.ts';
import { cloneStem, print } from './particles/effect.ts';
import { game } from './redcode.ts';
import { applyChanges, said } from './work/changeIt.ts';
import { copyEffect } from './work/copy.ts';
import { BASE, PUFF, type Plain, STARTS, makeEffect } from './work/create.ts';
import { type Item, deskPath, freeName, nameProblem, newOnDesk } from './work/items.ts';
import { rootOf, writeTexture } from './work/ownPicture.ts';
import { readPng } from './work/png.ts';
import { SIDE, type Made, nameFrom, readWords } from './work/words.ts';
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
    const start = STARTS.find((s) => s.id === m.start) ?? STARTS[0];
    const words = m.words?.trim() ?? '';
    const [metres, seconds] = [Number(m.metres), Number(m.seconds)];
    const asked = m.name?.trim() || (words ? nameFrom(words) : start.path ? start.label.replace(',', '') : 'New Effect');
    const name = m.name?.trim() ? asked : freeName(asked);
    const wrong = nameProblem(name) ?? (start.path || (metres > 0 && metres <= 50 && seconds >= 0.1 && seconds <= 60) ? undefined : 'It can be from 0.01 to 50 metres across, and last from 0.1 to 60 seconds.');
    if (wrong) throw new Error(wrong); // before anything is paid for
    const { bridge, dir } = await game();
    const rgb = COLOURS[m.colour ?? ''] ?? COLOURS.white;
    let item: Item;
    if (start.path) {
      item = await newOnDesk(name, start.path, (file) => copyEffect(bridge, { path: start.path! }, deskPath(name), file));
      if (m.colour) {
        const r = await applyChanges(bridge, item.file, [{ what: 'colour', rgb }], undefined, dir);
        if (!r.saved) void vscode.window.showWarningMessage(`${name} keeps its colour: ${said(r.changed)}`);
      }
    } else {
      const base = JSON.parse((await bridge.toJson(BASE)).json ?? 'null');
      const build = (sheet: typeof PUFF, gamePath: string) => makeEffect(base, gamePath, { how: start.id as Plain, seconds, metres, rgb, sheet });
      build(PUFF, deskPath(name)); // it can be made: known before anything is paid for
      const made: Made | undefined = m.do === 'words' ? await fromWords('sheet', words) : undefined;
      const kept = (e: unknown) => { throw made ? new Error(`${e instanceof Error ? e.message : String(e)} Your new picture is kept: Picture... on any effect of yours shows it.`) : e; };
      item = await newOnDesk(name, undefined, async (file) => {
        const gamePath = deskPath(name);
        let sheet = PUFF;
        if (made) {
          sheet = { path: `${cloneStem(gamePath)}_picture.xbm`, columns: SIDE.sheet, rows: SIDE.sheet };
          const root = rootOf(file, gamePath);
          if (!root) throw new Error('The Desk has no place for its picture.');
          await writeTexture(bridge, readPng(fs.readFileSync(made.file)), 'Diffuse', root, sheet.path, this.hub.pictureStaging);
        }
        await bridge.fromJson(file, { json: print(build(sheet, gamePath)) });
      }).catch(kept);
    }
    this.post({ made: true });
    this.changed();
    await EffectPage.show(this.hub, shownItem(item, 'desk'));
  }
}
