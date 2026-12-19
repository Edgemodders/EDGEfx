// Picture...: the page that gives one emitter of the modder's own effect another sheet, from the game's effects or from
// an image of theirs, sets its grid and how it plays, saves it and plays it.
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { picturePage } from './effects/pictureHtml.ts';
import type { Hub, Shown } from './hub.ts';
import type { Play } from './particles/sheet.ts';
import { game } from './redcode.ts';
import { frameOf } from './webview.ts';
import { applyChanges, said } from './work/changeIt.ts';
import { newPicturePath, readPicture, rootOf, writeTexture } from './work/ownPicture.ts';
import { resize, writePng } from './work/png.ts';

export interface PictureState { entry: Shown; at: number }

interface Message { do?: string; path?: string; own?: string; columns?: number; rows?: number; how?: string; number?: number; play?: boolean }

export class PicturePage {
  private static open: PicturePage | undefined;
  private entry: Shown | undefined;
  private at = 0;
  private role = '';
  private own = new Map<string, string>(); // the images the modder picked, as this page names them, and where they are
  private readonly panel: vscode.WebviewPanel;
  private readonly hub: Hub;
  private readonly frame: ReturnType<typeof frameOf>;

  private constructor(panel: vscode.WebviewPanel, hub: Hub) {
    this.panel = panel;
    this.hub = hub;
    this.frame = frameOf(panel, hub.extensionUri, [vscode.Uri.file(hub.pictures)]);
    panel.onDidDispose(() => { if (PicturePage.open === this) PicturePage.open = undefined; });
    panel.webview.onDidReceiveMessage((m: Message) => {
      const told = (e: unknown) => void vscode.window.showErrorMessage(`EDGEfx: ${e instanceof Error ? e.message : String(e)}`);
      if (m.do === 'sheet' && m.path) void this.sheet(m.path);
      if (m.do === 'ownPicture') this.pick().catch(told);
      if (m.do === 'setPicture') this.save(m).catch(told);
    });
  }

  static async show(hub: Hub, entry: Shown, at: number, into?: vscode.WebviewPanel): Promise<void> {
    if (into) PicturePage.open = new PicturePage(into, hub);
    const page = (PicturePage.open ??= new PicturePage(vscode.window.createWebviewPanel('edgefx.picture', 'Picture', vscode.ViewColumn.Beside, { enableScripts: true, retainContextWhenHidden: true }), hub));
    page.entry = entry;
    page.at = at;
    if (!into) page.panel.reveal();
    await page.draw();
  }

  private async draw(): Promise<void> {
    const entry = this.entry!;
    const { info } = await this.hub.effect(entry);
    const e = info.systems.filter((s) => s.inside).flatMap((s) => s.emitters)[this.at];
    if (!e?.picture) throw new Error('This emitter draws no picture.');
    this.role = e.picture.role;
    this.panel.title = `Picture: ${e.name}`;
    const { sheets } = await this.hub.catalog();
    const state: PictureState = { entry, at: this.at };
    this.panel.webview.html = this.frame(picturePage(entry.name, e, sheets.filter((s) => s.role === this.role)), state);
  }

  private src(file: string | undefined): string | undefined {
    return file && this.panel.webview.asWebviewUri(vscode.Uri.file(file)).toString();
  }

  /** A sheet for the gallery: the game's, or one of the effect's own on disk. */
  private async sheet(p: string): Promise<void> {
    const root = this.entry?.file && rootOf(this.entry.file, this.entry.path);
    const own = root ? path.join(root, ...p.split('\\')) : '';
    const file = own && fs.existsSync(own) ? await this.hub.ownThumb(own) : await this.hub.thumb(p);
    void this.panel.webview.postMessage({ sheet: p, src: this.src(file) });
  }

  private async pick(): Promise<void> {
    const picked = await vscode.window.showOpenDialog({ canSelectMany: false, openLabel: 'Use This Image', title: 'An image of your own: one picture, or a sheet of them in rows', filters: { Images: ['png', 'jpg', 'jpeg', 'tga', 'bmp', 'tif', 'tiff', 'dds'] } });
    const file = picked?.[0]?.fsPath;
    if (!file) return;
    const { bridge } = await game();
    const p = await readPicture(bridge, file, this.hub.pictureStaging);
    const by = Math.min(1, 512 / Math.max(p.width, p.height));
    const thumb = path.join(this.hub.pictures, `own-${crypto.createHash('sha1').update(`${file}|${fs.statSync(file).mtimeMs}`).digest('hex')}.png`);
    fs.mkdirSync(path.dirname(thumb), { recursive: true });
    fs.writeFileSync(thumb, writePng(resize(p, Math.max(1, Math.round(p.width * by)), Math.max(1, Math.round(p.height * by)))));
    const name = path.basename(file);
    this.own.set(name, file);
    // A grid in the name, as the game's sheets have it: smoke_8x8.png.
    const [, columns, rows] = /(\d{1,2})x(\d{1,2})(?!\d)/i.exec(name) ?? [];
    void this.panel.webview.postMessage({ own: name, src: this.src(thumb), columns: Number(columns) || 1, rows: Number(rows) || 1 });
  }

  private async save(m: Message): Promise<void> {
    const entry = this.entry!;
    const file = entry.file!;
    const { bridge, dir } = await game();
    const { sheets } = await this.hub.catalog();
    let sheet: { path: string; columns: number; rows: number; noAlpha?: number; byRow?: number } = { path: m.path!, columns: m.columns!, rows: m.rows! };
    if (m.own) {
      const image = this.own.get(m.own);
      const root = rootOf(file, entry.path);
      if (!image || !root) throw new Error('Pick the image again.');
      const json = JSON.parse((await bridge.fileToJson(file)).json ?? 'null');
      const { info } = await this.hub.effect(entry);
      const was = info.systems.filter((s) => s.inside).flatMap((s) => s.emitters)[this.at]?.picture?.path;
      const to = newPicturePath(json, entry.path, root, was);
      await writeTexture(bridge, await readPicture(bridge, image, this.hub.pictureStaging), this.role, root, to, this.hub.pictureStaging);
      sheet = { ...sheet, path: to, noAlpha: 0 };
    } else {
      const known = sheets.find((s) => s.role === this.role && s.path === m.path);
      if (known) sheet = { ...sheet, noAlpha: known.noAlpha, byRow: known.byRow };
    }
    const play: Play | undefined = m.how === 'life' ? { how: 'life', pictures: m.number! } : m.how === 'speed' ? { how: 'speed', aSecond: m.number! } : m.how === 'one' ? { how: 'one' } : undefined;
    const r = await applyChanges(bridge, file, [{ what: 'picture', sheet, ...(play ? { play } : {}) }], this.at, dir);
    const one = r.changed[this.at];
    if (!r.saved) throw new Error(one?.skipped ? `${one.emitter} was left as it is: ${one.skipped}` : said(r.changed));
    void this.panel.webview.postMessage({ said: `Saved: ${one.did.join(', ')}.` });
    await vscode.commands.executeCommand('edgefx.refreshPage', entry);
    if (m.play) await vscode.commands.executeCommand('edgefx.play', entry);
  }
}
