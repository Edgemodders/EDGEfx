// The effect page: what an effect plays, in plain words, with its timeline, its emitters and their
// picture sheets. One page that shows the effect picked last, so browsing does not pile up tabs.
import * as vscode from 'vscode';
import { layoutOf } from './effects/describe.ts';
import { esc } from './effects/html.ts';
import { render } from './effects/pageHtml.ts';
import { gameTab } from './redcode.ts';
import type { Hub, Shown } from './hub.ts';
import { requestFor } from './play.ts';
import { frameOf } from './webview.ts';

export class EffectPage {
  private static open: EffectPage | undefined;
  private entry: Shown | undefined;
  private textures: string[] = [];
  private turn = 0;

  private readonly panel: vscode.WebviewPanel;
  private readonly hub: Hub;
  private readonly frame: ReturnType<typeof frameOf>;

  private constructor(panel: vscode.WebviewPanel, hub: Hub) {
    this.panel = panel;
    this.hub = hub;
    // The storage as a file: URI, or no picture in it would load.
    this.frame = frameOf(panel, hub.extensionUri, [vscode.Uri.file(hub.pictures)]);
    panel.onDidDispose(() => { if (EffectPage.open === this) EffectPage.open = undefined; });
    panel.webview.onDidReceiveMessage((m: { do?: string; ahead?: number; where?: string; system?: number; emitter?: number; at?: number; hex?: string; item?: number; name?: string; start?: number; only?: number | 'light'; play?: boolean; ruid?: string; layout?: string; file?: string }) => {
      if (m.do === 'ready') { void this.pictures(); this.light(); if (this.wheel) { this.wheel = false; void panel.webview.postMessage({ colour: true }); } }
      const run = (command: string, ...args: unknown[]) => void vscode.commands.executeCommand(command, ...args);
      if (!this.entry) return;
      if (m.do === 'play') run('edgefx.play', this.entry, m.ahead, m.where);
      if (m.do === 'solo') run('edgefx.play', this.entry, m.ahead, m.where, { system: m.system, emitter: m.emitter });
      if (m.do === 'stop') run('edgefx.stop');
      if (m.do === 'gameTab') run('edgefx.gameTab');
      if (m.do === 'clone') run('edgefx.desk.clone', this.entry);
      if (m.do === 'change') run('edgefx.change', this.entry);
      if (m.do === 'setColour') run('edgefx.change', this.entry, { colour: m.hex, only: m.only, play: m.play });
      if (m.do === 'picture') run('edgefx.picture', this.entry, m.at);
      if (m.do === 'check') run('edgefx.check', this.entry);
      if (m.do === 'addPart') run('edgefx.part.add', this.entry);
      if (m.do === 'addLight') run('edgefx.part.light', this.entry);
      // What the page that was clicked showed: what the effect was made of, and an item's own id. Not this page's newest.
      if (m.do === 'removePart') run('edgefx.part.remove', this.entry, { emitter: m.at }, m.name, m.layout);
      if (m.do === 'removeItem') run('edgefx.part.remove', this.entry, { item: m.item }, m.name, m.layout, m.ruid);
      if (m.do === 'start') run('edgefx.part.start', this.entry, m.item, m.start, m.ruid, m.file);
      if (m.do === 'copy') run('edgefx.copyPath', this.entry);
      if (m.do === 'open') run('edgefx.openInREDcode', this.entry);
    });
  }

  /** Shows an effect's page, in the page already open when there is one. */
  static async show(hub: Hub, entry: Shown): Promise<void> {
    if (!EffectPage.open) {
      EffectPage.open = new EffectPage(vscode.window.createWebviewPanel('edgefx.effect', 'Effect', vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true }), hub);
    }
    const page = EffectPage.open;
    page.panel.reveal(undefined, true);
    await page.load(entry);
  }

  /** The page again, in the tab VS Code brought back after a window reload. */
  static async restore(hub: Hub, panel: vscode.WebviewPanel, entry: Shown): Promise<void> {
    EffectPage.open = new EffectPage(panel, hub);
    await EffectPage.open.load(entry);
  }

  /** Whether the page shows this file. */
  static shows(file: string): boolean { return EffectPage.open?.entry?.file === file; }

  /** Opens an effect's page with the colour wheel up. */
  static async pickColour(hub: Hub, entry: Shown): Promise<void> {
    const open = EffectPage.open;
    if (open?.entry?.path === entry.path && open.entry.file === entry.file) { open.panel.reveal(undefined, false); void open.panel.webview.postMessage({ colour: true }); return; }
    const page = EffectPage.show(hub, entry);
    if (EffectPage.open) EffectPage.open.wheel = true;
    await page;
  }
  private wheel = false;

  /** What the game said, on the page. */
  static say(text: string): void {
    void EffectPage.open?.panel.webview.postMessage({ said: text });
  }

  private static now: { path: string; file?: string; keep?: { system: number; emitter: number } } | undefined;
  /** What plays now, so the page can keep its button lit. Nothing, once it is stopped. */
  static playing(now?: typeof EffectPage.now): void {
    EffectPage.now = now;
    EffectPage.open?.light();
  }
  private light(): void {
    const now = EffectPage.now;
    void this.panel.webview.postMessage({ playing: now && this.entry && now.path === this.entry.path && now.file === this.entry.file ? { keep: now.keep } : null });
  }

  private async load(entry: Shown): Promise<void> {
    const turn = ++this.turn;
    this.entry = entry;
    this.textures = [];
    this.panel.title = entry.name;
    this.panel.webview.html = this.shell('<p class="loading">Reading the effect…</p>');
    try {
      const [{ entry: full, info }, tab] = await Promise.all([this.hub.effect(entry), gameTab()]);
      if (turn !== this.turn) return; // another effect was picked meanwhile
      this.entry = full;
      this.textures = [...new Set(info.systems.flatMap((s) => s.emitters.map((e) => e.picture?.path)).filter((p): p is string => !!p))];
      this.panel.webview.html = this.shell(render(full, info, requestFor(full).ahead, !!full.file, this.hub.where, !!tab) + (full.file ? `<i hidden data-layout="${esc(layoutOf(info))}"></i>` : '')); // what a Remove from this page was drawn from
      if (!tab) void this.waitForTab(turn);
    } catch (e) {
      if (turn === this.turn) this.panel.webview.html = this.shell(`<p class="error">${esc(e instanceof Error ? e.message : String(e))}</p>`);
    }
  }

  /** REDcode says no for some seconds after it starts, until its REDbridge has answered: the button comes when it says yes. */
  private async waitForTab(turn: number): Promise<void> {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      if (turn !== this.turn || EffectPage.open !== this) return;
      if (await gameTab()) { void this.panel.webview.postMessage({ gameTab: true }); return; }
    }
  }

  private async pictures(): Promise<void> {
    const turn = this.turn;
    for (const texture of this.textures) {
      const file = this.entry && await this.hub.pictureOf(this.entry, texture);
      if (turn !== this.turn) return;
      void this.panel.webview.postMessage({ picture: texture, src: file && this.panel.webview.asWebviewUri(vscode.Uri.file(file)).toString() });
    }
  }

  private shell(body: string): string {
    return this.frame(body, { entry: this.entry });
  }
}
