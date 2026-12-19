// What the list, the page and the commands share: the list of effects, an effect's reading, its
// pictures, and what plays in the game.
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { type Catalog, type Entry, entryOf, gameStamp, loadCatalog, readCatalog, saveCatalog } from './effects/catalog.ts';
import { type EffectInfo, describeEffect } from './effects/describe.ts';
import { readMaterials } from './particles/paint.ts';
import { onDisk } from './work/items.ts';
import { rootOf } from './work/ownPicture.ts';
import { readPng, resize, writePng } from './work/png.ts';
import { type PlayRequest, type Played, play, stop, swap } from './play.ts';
import { game } from './redcode.ts';

/** An effect a page can show: the game's, or one of the modder's, a file on disk. */
export interface Shown extends Entry {
  file?: string;
}

export class Hub {
  private reading: Promise<Catalog> | undefined;
  private readonly changed = new vscode.EventEmitter<void>();
  /** The list is there, or is read anew. */
  readonly onDidChange = this.changed.event;
  private readonly context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  get extensionUri(): vscode.Uri { return this.context.extensionUri; }
  get pictures(): string { return path.join(this.context.globalStorageUri.fsPath, 'pictures'); }
  private get listFile(): string { return path.join(this.context.globalStorageUri.fsPath, 'effects.json'); }

  /** The list of effects: the kept one, or read from the game once, with its progress shown. */
  catalog(): Promise<Catalog> {
    this.reading ??= this.read().catch((e) => { this.reading = undefined; throw e; });
    return this.reading;
  }

  private async read(): Promise<Catalog> {
    const { bridge, dir } = await game();
    const stamp = gameStamp(dir);
    const kept = loadCatalog(this.listFile, stamp);
    if (kept) return kept;
    return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "EDGEfx reads the game's effects, once", cancellable: true }, async (progress, token) => {
      let before = 0;
      const list = await readCatalog(stamp, bridge, (done, of) => {
        progress.report({ message: `${done} of ${of}`, increment: ((done - before) / of) * 100 });
        before = done;
      }, () => token.isCancellationRequested);
      saveCatalog(this.listFile, list);
      return list;
    });
  }

  /** Forgets the kept list, so it is read from the game again. */
  refresh(): void {
    fs.rmSync(this.listFile, { force: true });
    this.reading = undefined;
    this.changed.fire();
  }

  async effect(shown: Shown): Promise<{ entry: Shown; info: EffectInfo }> {
    const { bridge } = await game();
    const file = shown.path;
    const json = JSON.parse((await (shown.file ? bridge.fileToJson(shown.file) : bridge.toJson(file))).json ?? 'null');
    if (!json) throw new Error(`${shown.file ?? file} could not be read.`);
    const materials = shown.file ? await readMaterials(bridge, json) : undefined; // only one's own can be given a colour
    let info = describeEffect(file, json, undefined, materials);
    if (info.elsewhere.length) {
      const others = new Map<string, any>();
      for (const p of info.elsewhere) await bridge.toJson(p).then((r) => { const j = JSON.parse(r.json ?? 'null'); if (j?.Data?.RootChunk?.emitters) others.set(p, j); }).catch(() => undefined); // named on the page as not read
      if (others.size) info = describeEffect(file, json, others, materials);
    }
    // Its name, its kind and where it is are known from its row, and are not in the file.
    if (shown.file) return { entry: { ...entryOf(file, json), name: shown.name, kind: shown.kind, place: shown.place, file: shown.file }, info };
    const known = (await this.catalog()).entries.find((e) => e.path === file);
    return { entry: known ?? entryOf(file, json), info };
  }

  /** A texture as a PNG on disk, made once. */
  async picture(texture: string): Promise<string | undefined> {
    const file = path.join(this.pictures, `${crypto.createHash('sha1').update(texture.toLowerCase()).digest('hex')}.png`);
    if (fs.existsSync(file)) return file;
    try {
      fs.mkdirSync(this.pictures, { recursive: true });
      const { bridge } = await game();
      await bridge.toPng(texture, file);
      return fs.existsSync(file) ? file : undefined;
    } catch {
      return undefined;
    }
  }

  /** A sheet small enough for a gallery, made once. */
  async thumb(texture: string): Promise<string | undefined> {
    const small = path.join(this.pictures, `${crypto.createHash('sha1').update(texture.toLowerCase()).digest('hex')}-512.png`);
    if (fs.existsSync(small)) return small;
    // One at a time, with a pause between: shrinking a large sheet holds up the rest of EDGEfx.
    const made = this.shrinking.then(async () => { const file = await this.picture(texture); await new Promise((r) => setTimeout(r)); return file && this.shrink(file, small); });
    this.shrinking = made.catch(() => undefined);
    return made;
  }
  private shrinking: Promise<unknown> = Promise.resolve();
  /** A texture an effect names, as a picture: one of the modder's own beside it on disk, or the game's. */
  async pictureOf(shown: Shown, texture: string, small = false): Promise<string | undefined> {
    const root = shown.file && rootOf(shown.file, shown.path);
    const own = root ? onDisk(root, texture) : '';
    if (own && fs.existsSync(own)) return this.ownThumb(own);
    return small ? this.thumb(texture) : this.picture(texture);
  }
  /** The same for a texture of the modder's own, on disk. */
  async ownThumb(file: string): Promise<string | undefined> {
    const small = path.join(this.pictures, `own-${crypto.createHash('sha1').update(`${file.toLowerCase()}|${fs.statSync(file).mtimeMs}`).digest('hex')}.png`);
    if (fs.existsSync(small)) return small;
    const { bridge } = await game();
    if (!bridge.fileToPng) return undefined;
    const whole = path.join(this.pictures, 'own.png');
    try { fs.mkdirSync(this.pictures, { recursive: true }); await bridge.fileToPng(file, whole); return this.shrink(whole, small); } catch { return undefined; }
  }
  private shrink(file: string, small: string): string {
    try {
      const p = readPng(fs.readFileSync(file));
      const by = Math.min(1, 512 / Math.max(p.width, p.height));
      fs.writeFileSync(small, writePng(resize(p, Math.max(1, Math.round(p.width * by)), Math.max(1, Math.round(p.height * by)))));
      return small;
    } catch { return file; }
  }
  /** EDGEfx's own folder for making a texture of an image. */
  get pictureStaging(): string { return path.join(this.context.globalStorageUri.fsPath, 'making'); }

  /** Where Play plays, as the page last chose. */
  where: 'ahead' | 'look' = 'ahead';
  /** EDGEfx's own folder for packing what Try in Game plays. */
  get staging(): string { return path.join(this.context.globalStorageUri.fsPath, 'try'); }
  swap(archive: string): Promise<{ ms: number }> { return swap(archive); }
  play(request: PlayRequest): Promise<Played> { return play(request); }
  stop(): Promise<boolean> { return stop(); }
}
