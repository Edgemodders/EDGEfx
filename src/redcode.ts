// REDcode, which EDGEfx builds on (extensionDependencies): its running REDbridge reads the game's files.
// Found at runtime and never imported: the interfaces below copy the parts of REDcodeApi version 1 that
// EDGEfx uses (https://edgemodders.github.io/REDcode/api.html).
import * as vscode from 'vscode';
import type { Project } from './work/project.ts';

export const REDCODE = 'edgemodders.redcode-cyberpunk';

export interface Bridge {
  readonly running?: boolean;
  search(query: string, limit?: number): Promise<{ total?: number; items: { name?: string | null }[] }>;
  toJson(path: string, outFile?: string): Promise<{ json: string | null }>;
  toPng(path: string, outFile: string): Promise<unknown>;
  /** A file on disk, as toJson gives a game file. */
  fileToJson(file: string): Promise<{ json: string | null }>;
  fromJson(outFile: string, source: { json: string }): Promise<unknown>;
  /** A texture on disk as a PNG. */
  fileToPng?(file: string, outFile: string): Promise<unknown>;
  /** Any common picture as a PNG. */
  imageToPng?(file: string, outFile: string): Promise<unknown>;
  /** Makes a game file of a raw one: an .xbm of a PNG, at the same place under the other folder. */
  importFile?(file: string, rawDir: string, archiveDir: string, keep?: boolean, template?: string, texture?: string): Promise<{ ok?: boolean }>;
  /** Packs a folder of files at their game paths into an archive. */
  pack?(dir: string, outDir: string, modName: string): Promise<unknown>;
}

/** The AI service keys every EDGE tool shares. REDcode asks the modder once whether a tool may read one. */
export interface Keys {
  get(service: string, caller: string): Promise<string | undefined>;
  /** Asks for a key in a password box, and keeps it for every tool. */
  ask(service: string, caller: string): Promise<string | undefined>;
  /** What is known of a key, never the key, and nothing is asked. */
  status?(service: string, caller: string): Promise<{ set: boolean; unreadable: boolean; access: 'allowed' | 'denied' | 'unasked' }>;
  onDidChange?: vscode.Event<string>;
}

/** The running game in an editor tab (REDcode #58). A REDcode without it has no gameTab. */
export interface GameTab {
  /** Whether this install can do it now. */
  readonly available: boolean;
  /** Starts the game in a tab, or docks the one that runs. `beside`: next to the active editor, not over it. */
  open(options?: { beside?: boolean }): Promise<void>;
}

interface REDcodeApi {
  readonly apiVersion: 1;
  bridge(): Bridge | undefined;
  gamePath(): string | undefined;
  readonly keys?: Keys;
  readonly gameTab?: GameTab;
  /** Opens a file in REDcode's CR2W editor, read-only for a game path. */
  openFile?(target: string): Promise<void>;
  /** The open project, and when another one is opened or it is closed. */
  project(): Project | undefined;
  onDidChangeProject: vscode.Event<Project | undefined>;
  /** Selects a file of the open project in REDcode's Project view. */
  revealInProject?(file: string): Promise<boolean>;
}

/** REDcode's API, activating REDcode if needed. Throws in words for the modder. */
export async function redcode(): Promise<REDcodeApi> {
  const ext = vscode.extensions.getExtension<Partial<REDcodeApi> | undefined>(REDCODE);
  if (!ext) throw new Error('EDGEfx needs REDcode for Cyberpunk 2077. Install it from the Extensions view.');
  const api = ext.isActive ? ext.exports : await ext.activate();
  if (!api || api.apiVersion !== 1 || typeof api.bridge !== 'function') throw new Error('EDGEfx needs a newer REDcode. Update it in the Extensions view.');
  return api as REDcodeApi;
}

/** REDcode's running REDbridge and the game folder it reads. REDcode may still be starting it, so this waits a little. */
export async function game(): Promise<{ bridge: Bridge; dir: string }> {
  const api = await redcode();
  for (let i = 0; i < 40; i++) {
    const bridge = api.bridge();
    const dir = api.gamePath();
    if (bridge && bridge.running !== false && dir) return { bridge, dir };
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(api.gamePath() ? "REDcode's REDbridge is not running. Open REDcode's side bar, or run REDcode: Restart REDbridge." : "REDcode does not know where Cyberpunk 2077 is. Open REDcode's side bar and pick the game folder.");
}

/** REDcode's game tab, when this REDcode has one that works here. Read anew each time: it can change while VS Code runs. */
export async function gameTab(): Promise<GameTab | undefined> {
  let tab: GameTab | undefined;
  try { tab = (await redcode()).gameTab; } catch { /* no REDcode, so no tab */ }
  if (tab?.available !== true) tab = undefined;
  void vscode.commands.executeCommand('setContext', 'edgefx.gameTab', !!tab); // the side bar's icon follows
  return tab;
}
