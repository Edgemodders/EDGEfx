// EDGEfx's extension (docs/design.md): the game's effects in the side bar, each with a page that says what
// it plays, and Play in the running game (X1); and the modder's own effects, in the Desk, Project and
// Library views every EDGE tool has.
import * as vscode from 'vscode';
import { EffectsView, type Node } from './effectsView.ts';
import { Hub, type Shown } from './hub.ts';
import { placeOf } from './effects/catalog.ts';
import { CREATE_URL, DOCS_URL, LIBRARY_URL, PLAY_URL, WIKI_URL, WORK_URL } from './links.ts';
import { CreateView } from './createView.ts';
import { EffectPage } from './page.ts';
import { NotPlayed, requestFor, whereWords } from './play.ts';
import { gameTab, redcode } from './redcode.ts';
import { registerParts } from './partCommands.ts';
import { registerWork } from './workCommands.ts';
import { checkFile } from './particles/check.ts';
import { showReport } from './checkView.ts';
import { GroupPage, type GroupState } from './groupView.ts';
import { PicturePage, type PictureState } from './pictureView.ts';
import { connectAssistant, installServer, registerWithEditor } from './mcp.ts';
import { gameAppFolder, installApp, putInGame } from './gameApp.ts';
import { type Which, prepare } from './work/tryIt.ts';
import { applyChanges, colour, said } from './work/changeIt.ts';
import type { Change } from './particles/change.ts';
import { deskItems } from './work/items.ts';
import { game } from './redcode.ts';
import { type EdgefxApi, type Needs, makeApi } from './api.ts';
import { DeskView, LibraryView, type DeskNode, type LibraryNode, type ProjectNode, ProjectView, shownFile, shownItem } from './workViews.ts';

/**
 * Opens a page of EDGEfx's docs or wiki in the editor's own browser, in a tab with its own "Open in External Browser"
 * (the owner's word, 2026-12-22, for every EDGE tool's books); else in VS Code's Simple Browser, still a tab (an older
 * VS Code, VSCodium: EDGEhack's way); in the system browser only where the editor has neither.
 */
async function openPage(url: string): Promise<void> {
  for (const command of ['workbench.action.browser.open', 'simpleBrowser.show']) {
    try { await vscode.commands.executeCommand(command, url); return; } catch { /* not in this editor: the next way */ }
  }
  await vscode.env.openExternal(vscode.Uri.parse(url));
}

export function activate(context: vscode.ExtensionContext): EdgefxApi {
  const hub = new Hub(context);
  const api = makeApi({
    game: async () => { const g = await game(); return { bridge: g.bridge as unknown as Awaited<ReturnType<Needs['game']>>['bridge'], dir: g.dir }; },
    get staging() { return hub.staging; },
    swap: (archive) => hub.swap(archive), play: (request) => hub.play(request), stop: () => hub.stop(),
  }, String(context.extension.packageJSON.version));
  const out = vscode.window.createOutputChannel('EDGEfx');
  // The server the modder's assistants run is refreshed by an installed EDGEfx at each start, never by an F5 window,
  // whose work in progress would then run in their assistant (EDGEfab's b90ce1d). Connect an Assistant puts it in place
  // for a pick that uses it, in either.
  if (context.extensionMode !== vscode.ExtensionMode.Development) installServer(context.extensionPath, (l) => out.appendLine(l));
  const appIn = installApp(context.extensionPath, (l) => out.appendLine(l));
  context.subscriptions.push(out, ...registerWithEditor(String(context.extension.packageJSON.version), (l) => out.appendLine(l)));
  const effects = new EffectsView(hub);
  effects.view = vscode.window.createTreeView('edgefx.effects', { treeDataProvider: effects, showCollapseAll: true, canSelectMany: true });
  const desk = new DeskView();
  desk.view = vscode.window.createTreeView('edgefx.desk', { treeDataProvider: desk, canSelectMany: true });
  const project = new ProjectView();
  const library = new LibraryView();
  project.view = vscode.window.createTreeView('edgefx.project', { treeDataProvider: project, canSelectMany: true });
  library.view = vscode.window.createTreeView('edgefx.library', { treeDataProvider: library });

  /** Asks what a view's filter keeps, with what it keeps now; an empty answer clears it. */
  const askFilter = async (name: string, now: string, narrow: (text: string) => void): Promise<void> => {
    const text = await vscode.window.showInputBox({ title: `Filter ${name}`, prompt: 'Keeps the rows with every word, as typed, in their name or path. It adds none, and stays until cleared.', value: now });
    if (text !== undefined) narrow(text);
  };
  const searchEffects = async () => {
    const text = await vscode.window.showInputBox({ title: 'Search the Effects', prompt: 'Loose words an effect should have, such as: steam, blue sparks, looping fire with sound. A word may be the start of one.', value: effects.text });
    if (text !== undefined) effects.find(text);
  };
  const filterEffects = () => askFilter('the Effects', effects.filter.text, (t) => effects.narrow(t));
  const filterDesk = () => askFilter('the Desk', desk.filter.text, (t) => desk.narrow(t, 'edgefx.filtering.desk'));
  const filterProject = () => askFilter('the Project', project.filter.text, (t) => project.narrow(t, 'edgefx.filtering.project'));
  const filterLibrary = () => askFilter('the Library', library.filter.text, (t) => library.narrow(t, 'edgefx.filtering.library'));

  /** An effect from a row, from the page, or picked from the list when the command came by itself. */
  const chosen = async (from: Node | DeskNode | LibraryNode | ProjectNode | Shown | string | undefined): Promise<Shown | undefined> => {
    // A game path alone, as another EDGE tool sends it (edgemodders.opens in package.json, EDGEfx #3), or { path, name }
    // as EDGEdb sent it before: the game's own entry, else one named from the file.
    const bare = from && typeof from === 'object' && 'path' in from && !('kind' in from) ? (from as { path: unknown }).path : undefined;
    if (typeof from === 'string' || typeof bare === 'string') {
      const at = String(typeof from === 'string' ? from : bare).trim();
      if (!/\.effect$/i.test(at)) throw new Error(`EDGEfx opens effects (.effect), not ${at}.`);
      const { entries } = await hub.catalog();
      return entries.find((e) => e.path.toLowerCase() === at.toLowerCase()) ?? { path: at, name: at.split('\\').pop()!.replace(/\.effect$/i, ''), kind: 'Other', place: placeOf(at), loops: false, length: 0, emitters: 0, also: [], beams: false, words: '' };
    }
    if (from && 'entry' in from) return from.entry;
    if (from && 'path' in from) return from;
    if (from && 'project' in from) return shownFile(from.project);
    if (from && 'desk' in from) return shownItem(from.desk, 'desk');
    if (from && 'library' in from) return shownItem(from.library, 'library');
    const { entries } = await hub.catalog();
    const pick = await vscode.window.showQuickPick(entries.map((entry) => ({ label: entry.name, description: `${entry.kind} · ${entry.place}`, entry })), { placeHolder: "One of the game's effects", matchOnDescription: true });
    return pick?.entry;
  };
  const command = (id: string, run: (...args: any[]) => unknown) => vscode.commands.registerCommand(id, async (...args: any[]) => {
    try { await run(...args); } catch (e) { void vscode.window.showErrorMessage(`EDGEfx: ${e instanceof Error ? e.message : String(e)}`); }
  });

  // While something plays, Stop is in the status bar and beside every effect: Play on a row has no page to stop it from.
  const stopItem = vscode.window.createStatusBarItem('edgefx.stop', vscode.StatusBarAlignment.Left);
  stopItem.name = 'EDGEfx: Stop What Plays in the Game';
  stopItem.command = 'edgefx.stop';
  let last: [name?: string, e?: Shown, keep?: Which] = [];
  const playing = (name?: string, e?: Shown, keep?: Which): void => {
    last = [name, e, keep];
    void vscode.commands.executeCommand('setContext', 'edgefx.playing', !!name);
    EffectPage.playing(name && e ? { path: e.path, file: e.file, keep } : undefined);
    stopItem.command = 'edgefx.stop';
    if (!name) { stopItem.hide(); return; }
    stopItem.text = `$(debug-stop) Stop ${name}`;
    stopItem.tooltip = `${name} plays in the game. Click to stop it.`;
    stopItem.show();
  };

  /** Work that takes over a second shows its progress in a notification. The button that started it only shows the press. */
  const progress = <T>(title: string, work: Promise<T>): Promise<T> => {
    const timer = setTimeout(() => void vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title }, () => work.then(() => undefined, () => undefined)), 1000);
    return work.finally(() => clearTimeout(timer));
  };

  /** While one is on its way to the game: rows have no button to show it on, and two at once would meet in the same folder. */
  let sending = false;
  const onItsWay = (name: string): void => {
    stopItem.command = undefined;
    stopItem.text = `$(sync~spin) Playing ${name}...`;
    stopItem.tooltip = `${name} is on its way to the game.`;
    stopItem.show();
  };

  /** Says why the game did not play, and what to do about it. */
  const notPlayed = async (e: NotPlayed): Promise<void> => {
    EffectPage.say(e.message);
    const how = 'How to Play Live';
    const text = {
      noRednode: 'Start Cyberpunk 2077 with REDnode and load a save, then press Play again.',
      oldRednode: `${e.message} Update REDnode.`,
      noGame: 'The game is still starting. Load a save, then press Play again.',
      noApp: "EDGEfx's small app for REDnode is not running in the game. Install it, or switch EDGEfx on in REDnode's Mod Manager if it is there.",
      olderApp: e.message,
      denied: "The game said no. EDGEfx's request was denied in REDnode's Editor request window; REDnode asks again after the game is restarted.",
      failed: `The game could not play it: ${e.message}`,
    }[e.why];
    const put = e.why === 'olderApp' ? 'Update App' : 'Install App';
    const buttons = e.why === 'noApp' || e.why === 'olderApp' ? [put, how] : e.why === 'failed' ? [] : [how];
    const pressed = await vscode.window.showWarningMessage(text, ...buttons);
    if (pressed === how) void openPage(PLAY_URL);
    if (pressed === put) await vscode.commands.executeCommand('edgefx.installApp', e.why === 'olderApp');
  };

  /** Puts EDGEfx's app in REDnode's apps folder in the game, after the player's yes. */
  const installInGame = async (update = false): Promise<void> => {
    const { dir } = await game();
    const word = update ? 'Update App' : 'Install App';
    const yes = await vscode.window.showWarningMessage(update ? "Update EDGEfx's app in the game?" : "Put EDGEfx's app in the game?", { modal: true, detail: `Two small files go in ${gameAppFolder(dir)}. They play effects when you press Play Live, and do nothing else. To remove the app, delete that folder.` }, word);
    if (yes !== word) return;
    const to = putInGame(appIn, dir);
    out.appendLine(`The app for REDnode: put in the game, ${to}`);
    void vscode.window.showInformationMessage("EDGEfx's app is in the game. With the game running, press Play Live again, and Allow in the game. To play copies of your own, also allow EDGEfx to swap archives, in REDnode's Mod Manager.");
  };

  const refreshWork = (folder?: string) => { desk.refresh(); project.refresh(); library.refresh(); if (folder) void desk.showFolder(folder); };
  const create = new CreateView(hub, () => refreshWork());
  void gameTab();
  /** A page whose tab VS Code brings back after a window reload. */
  const comesBack = (type: string, restore: (panel: vscode.WebviewPanel, state: any) => Promise<void>) => vscode.window.registerWebviewPanelSerializer(type, {
    async deserializeWebviewPanel(panel, state) {
      try { if (!state) throw new Error('nothing was kept'); await restore(panel, state); } catch (e) { out.appendLine(`A tab could not be brought back: ${e instanceof Error ? e.message : String(e)}`); panel.dispose(); }
    },
  });

  context.subscriptions.push(
    comesBack('edgefx.effect', (panel, state: { entry: Shown }) => EffectPage.restore(hub, panel, state.entry)),
    comesBack('edgefx.picture', (panel, state: PictureState) => PicturePage.show(hub, state.entry, state.at, panel)),
    command('edgefx.picture', async (from, at?: number) => {
      const e = await chosen(from);
      if (!e) return;
      if (!e.file) throw new Error("This is the game's own effect. Clone it to the Desk, and change the copy.");
      await PicturePage.show(hub, e, at ?? 0);
    }),
    command('edgefx.refreshPage', async (e: Shown) => { if (e.file && EffectPage.shows(e.file)) await EffectPage.show(hub, e); }),
    comesBack('edgefx.check', (panel, state: { path: string; file?: string }) => showCheck(context.extensionUri, state.path, state.file, panel)),
    comesBack('edgefx.group', (panel, state: GroupState) => GroupPage.restore(hub, panel, state, refreshWork)),
    command('edgefx.recolourGroup', async (row, rows?: unknown) => {
      const nodes = (Array.isArray(rows) && rows.length ? rows : row ? [row] : []) as (Node | DeskNode | ProjectNode)[];
      const picked = (await Promise.all(nodes.map(async (n) => ('entries' in n ? n.entries : 'note' in n ? [] : 'deskFolder' in n ? deskItems().filter((i) => i.place === n.deskFolder).map((i) => shownItem(i, 'desk')) : [await chosen(n)])))).flat().filter((e): e is Shown => !!e && /\.effect$/i.test(e.path));
      await GroupPage.show(hub, picked, refreshWork);
    }),
    // On the view's title, which hands over the selected row: every effect the search left, whatever is selected.
    command('edgefx.recolourFound', async () => GroupPage.show(hub, await effects.found(), refreshWork)),
    effects.view, stopItem,
    vscode.window.registerWebviewViewProvider('edgefx.create', create, { webviewOptions: { retainContextWhenHidden: true } }),
    command('edgefx.create', () => create.focus()),
    desk.view, project.view, library.view,
    desk.watch(), project.watch(), library.watch(), effects.follow(),
    ...registerParts(hub, command),
    ...registerWork(context, hub, command, { desk, project, library }, chosen as (from: unknown) => Promise<Shown | undefined>),
    command('edgefx.openEffect', async (from) => { const e = await chosen(from); if (e) await EffectPage.show(hub, e); }),
    command('edgefx.play', async (from, ahead?: number, where?: string, keep?: Which) => {
      const chosenOne = await chosen(from);
      if (!chosenOne) return;
      if (sending) { EffectPage.say('The one before is still on its way to the game.'); return; }
      sending = true;
      let before = last; // what plays until the game takes this one
      onItsWay(chosenOne.name);
      let sent = (): void => undefined;
      void progress(`EDGEfx puts ${chosenOne.name} in the game. The first time, press Allow there.`, new Promise<void>((done) => { sent = done; }));
      try {
        // A copy of the modder's own: its page's reading knows whether it loops and how long it is.
        const e = chosenOne.file ? (await hub.effect(chosenOne)).entry : chosenOne;
        if (where === 'ahead' || where === 'look') hub.where = where;
        const request = { ...requestFor(e, typeof ahead === 'number' ? ahead : undefined), where: hub.where };
        EffectPage.say('Asking the game. The first time, press Allow in the game.');
        let only = '';
        if (e.file || keep) {
          // Try in Game: packed into EDGEfx's own archive, swapped into the running game, played from there.
          if (!context.globalState.get('edgefx.tried')) {
            void vscode.window.showInformationMessage("Try in Game puts EDGEfx's own archive, edgefx_try.archive, in the game's archive/pc/mod and swaps it into the running game. It holds only what you try, under edgefx\\try\\, so it never replaces a mod's file.");
            await context.globalState.update('edgefx.tried', true);
          }
          EffectPage.say('Packing it for the game...');
          const { bridge } = await game();
          if (!bridge.pack) throw new Error('Try in Game needs a REDcode that can pack. Update REDcode in the Extensions view.');
          const tried = await prepare(bridge as Parameters<typeof prepare>[0], { path: e.path, file: e.file }, hub.staging, keep);
          EffectPage.say('Putting it in the game...');
          before = [];
          await hub.swap(tried.archive);
          request.path = tried.path;
          only = tried.kept ?? '';
          out.appendLine(`Tried in the game: ${e.file ?? e.path}${only && `, only ${only}`}`);
        }
        before = [];
        const played = await hub.play(request);
        before = [only ? `${only} of ${e.name}` : e.name, chosenOne, keep];
        EffectPage.say(`${only ? `Only ${only}` : e.name} plays ${whereWords(request, played)}${request.again ? ', again and again' : ''}, until you press Stop.${only ? ' The effect itself is not changed: Play Live plays all of it.' : ''}`);
      } catch (err) {
        if (err instanceof NotPlayed) void notPlayed(err); // its message stays until it is closed; the button need not
        else throw err;
      } finally {
        sending = false;
        sent();
        playing(...before);
      }
    }),
    command('edgefx.stop', async () => {
      try {
        const stopped = await hub.stop();
        playing();
        EffectPage.say(stopped ? 'Stopped.' : 'Nothing was playing.');
      } catch (err) {
        if (!(err instanceof NotPlayed)) throw err;
        if (err.why === 'noRednode' || err.why === 'noApp') playing(); // the game or its app is gone, and what played with it
        void notPlayed(err);
      }
    }),
    // REDcode's own tab (REDcode #58): the page has the button only where this REDcode can do it.
    command('edgefx.gameTab', async () => {
      const tab = await gameTab();
      if (!tab) throw new Error('This REDcode cannot run the game in a tab. Update it in the Extensions view.');
      await tab.open({ beside: true });
    }),
    // Search decides what is in the Effects view; Filter narrows what a view shows (EDGEweb's conventions, "Search and Filter").
    command('edgefx.find', searchEffects),
    // The same, with the magnifier filled, shown while a search is on (the owner's rule for every EDGE tool, 2026-12-28;
    // EDGEweb's font, media/edge-search-filled.ttf, since VS Code has no filled magnifier).
    command('edgefx.findChange', searchEffects),
    command('edgefx.showAll', () => effects.find('')),
    // Each Filter... has a second command, the same but with the funnel filled, shown while that view's filter is on
    // (the owner's rule for every EDGE tool, 2026-12-25; EDGEdeck's filterChange).
    command('edgefx.effects.filter', filterEffects),
    command('edgefx.effects.filterChange', filterEffects),
    command('edgefx.effects.clearFilter', () => effects.narrow('')),
    command('edgefx.desk.filter', filterDesk),
    command('edgefx.desk.filterChange', filterDesk),
    command('edgefx.desk.clearFilter', () => desk.narrow('', 'edgefx.filtering.desk')),
    command('edgefx.project.filter', filterProject),
    command('edgefx.project.filterChange', filterProject),
    command('edgefx.project.clearFilter', () => project.narrow('', 'edgefx.filtering.project')),
    command('edgefx.library.filter', filterLibrary),
    command('edgefx.library.filterChange', filterLibrary),
    command('edgefx.library.clearFilter', () => library.narrow('', 'edgefx.filtering.library')),
    command('edgefx.refresh', () => hub.refresh()),
    command('edgefx.copyPath', async (from) => { const e = await chosen(from); if (e) { await vscode.env.clipboard.writeText(e.path); EffectPage.say('The path is on the clipboard.'); } }),
    command('edgefx.openInREDcode', async (from) => {
      const e = await chosen(from);
      if (!e) return;
      const api = await redcode();
      if (!api.openFile) throw new Error('Opening a file needs a newer REDcode. Update it in the Extensions view.');
      await api.openFile(e.file ?? e.path);
    }),
    command('edgefx.check', async (from) => {
      const e = await chosen(from);
      if (e) await showCheck(context.extensionUri, e.path, e.file);
    }),
    // From the report's button: what the editor shows goes into the copy the game plays.
    command('edgefx.fix', async (of: { path: string; file?: string }) => {
      if (!of?.file) throw new Error("This is the game's own effect. Clone it to the Desk, and fix the copy.");
      const { bridge, dir } = await game();
      const r = await applyChanges(bridge, of.file, [{ what: 'fix' }], undefined, dir);
      void vscode.window.showInformationMessage(`${of.path.split(/[\\/]/).pop()}: ${said(r.changed)}`);
      await showCheck(context.extensionUri, of.path, of.file);
    }),
    command('edgefx.checkFile', async () => {
      const picked = await vscode.window.showOpenDialog({ canSelectMany: false, openLabel: 'Check', title: 'Check an effect or particle file', filters: { 'Effects and particle systems': ['effect', 'particle'] } });
      if (picked?.[0]) await showCheck(context.extensionUri, picked[0].fsPath.split(/[\\/]/).pop()!, picked[0].fsPath);
    }),
    command('edgefx.change', async (from, picked?: { colour?: string; only?: number | 'light'; play?: boolean }) => {
      const e = await chosen(from);
      if (!e) return;
      if (!e.file) throw new Error("This is the game's own effect. Clone it to the Desk, and change the copy.");
      const { bridge, dir } = await game();
      const make = async (change: Change, only?: number | 'light'): Promise<void> => {
        const r = await applyChanges(bridge, e.file!, [change], only, dir);
        void vscode.window.showInformationMessage(`${e.name}: ${said(r.changed)}`);
        if (r.saved) await EffectPage.show(hub, e);
      };
      if (picked?.colour) { // from the colour wheel on the page
        await make({ what: 'colour', rgb: colour(picked.colour) }, picked.only);
        if (picked.play) await vscode.commands.executeCommand('edgefx.play', e);
        return;
      }
      const kinds = [
        { label: '$(screen-full) Bigger or smaller', what: 'size', ask: 'How many times as big? 2 is twice the size, 0.5 half' },
        { label: '$(symbol-number) More or fewer', what: 'count', ask: 'How many times as many particles? 2 is twice as many, 0.5 half' },
        { label: '$(watch) Live longer or shorter', what: 'life', ask: 'How many times as long does each particle live? 2 is twice as long' },
        { label: '$(dashboard) Faster or slower', what: 'speed', ask: 'How many times as fast do particles start? 2 is twice as fast' },
        { label: '$(symbol-color) Colour, on a wheel', what: 'colour', ask: '' },
      ] as const;
      const kind = await vscode.window.showQuickPick(kinds, { title: `Change ${e.name}`, placeHolder: 'What should change?' });
      if (!kind) return;
      if (kind.what === 'colour') { await EffectPage.pickColour(hub, e); return; }
      const typed = await vscode.window.showInputBox({ title: `Change ${e.name}: ${kind.label.replace(/^\$\([^)]+\) /, '')}`, prompt: kind.ask, validateInput: (v) => (Number(v) > 0 ? undefined : 'Type a number above 0.') });
      if (typed === undefined) return;
      const { info } = await hub.effect(e);
      const names = info.systems.filter((s) => s.inside).flatMap((s) => s.emitters.map((x) => x.name));
      let only: number | undefined;
      if (names.length > 1) {
        const which = await vscode.window.showQuickPick([{ label: 'Every emitter', at: -1 }, ...names.map((label, at) => ({ label: `${at + 1}  ${label}`, at }))], { title: `Change ${e.name}`, placeHolder: 'Which emitters?' });
        if (!which) return;
        only = which.at < 0 ? undefined : which.at;
      }
      await make({ what: kind.what, times: Number(typed) }, only);
    }),
    command('edgefx.installApp', (update?: unknown) => installInGame(update === true)),
    command('edgefx.connectAssistant', () => connectAssistant(context, out)),
    command('edgefx.openDocs', () => openPage(DOCS_URL)),
    // The book in the side bar's top header (viewContainer/title): shown by EDGEkit, which allows that menu for the EDGE tools.
    command('edgefx.openWiki', () => openPage(WIKI_URL)),
    command('edgefx.docs.create', () => openPage(CREATE_URL)),
    command('edgefx.docs.desk', () => openPage(`${WORK_URL}#the-desk`)),
    command('edgefx.docs.project', () => openPage(`${WORK_URL}#the-project`)),
    command('edgefx.docs.library', () => openPage(LIBRARY_URL)),
  );
  return api; // for other extensions, such as EDGEfactory's blocks (src/api.ts, docs/api.md)
}

/** Checks a file's packed copies and shows what it found, in a report a modder can read or pass on. */
async function showCheck(extensionUri: vscode.Uri, path: string, file?: string, into?: vscode.WebviewPanel): Promise<void> {
  const { bridge } = await game();
  const json = JSON.parse((await (file ? bridge.fileToJson(file) : bridge.toJson(path))).json ?? 'null');
  if (!json) throw new Error(`${file ?? path} could not be read.`);
  const made = `EDGEfx ${vscode.extensions.getExtension('edgemodders.edgefx')?.packageJSON.version ?? ''} on ${new Date().toISOString().slice(0, 10)}`;
  showReport(extensionUri, file ?? path, checkFile(path, json), made, { path, file }, into);
}

export function deactivate(): void {}
