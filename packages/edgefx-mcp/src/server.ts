// EDGEfx's MCP server: an assistant finds Cyberpunk 2077's effects, reads them in plain words, checks
// them, plays them in the running game, and copies them to the Desk, a project or the EDGE Library.
//
//   edgefx-mcp [--project <WolvenKit project>] [--bridge <REDbridge.exe or its folder>] [--game <Cyberpunk 2077 folder>]
//
// Options win, then the variables EDGEFX_PROJECT, REDBRIDGE_EXE, EDGEFX_GAME_PATH; then REDcode's and
// EDGEdeck's VS Code settings, read from their file; then the copies of REDbridge REDnode, EDGEdeck or
// REDcode fetched, and Steam's libraries. Inside REDnode (REDNODE_BRIDGE_URL and REDNODE_BRIDGE_TOKEN set)
// it uses REDnode's REDbridge. stdout is the MCP channel; logs go to stderr. The tools' logic is
// EDGEfx's src/mcp/tools.ts. The shape follows EDGEhack's server (MIT, Edgemodders).
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import * as os from 'node:os';
import * as path from 'node:path';
import { z } from 'zod';
import { findBridge, findDotnet, findGame, vscodeUserSettings } from '../../../src/mcp/locate.ts';
import { projectAt } from '../../../src/mcp/project.ts';
import { type BridgeClient, RedBridge, rednodeBridge } from '../../../src/mcp/redbridge.ts';
import { type Host, add, change, check, clone, describe, desk, find, playIt, stopIt } from '../../../src/mcp/tools.ts';

declare const __VERSION__: string;

const log = (line: string) => process.stderr.write(`[edgefx-mcp] ${line}\n`);
const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  const v = i >= 0 ? process.argv[i + 1] : undefined;
  return v && v.trim() ? v.trim() : undefined;
};
const env = (name: string) => (process.env[name]?.trim() ? process.env[name]!.trim() : undefined);

const settings = vscodeUserSettings();
const shared = rednodeBridge();
const gameDir = findGame(arg('--game'), { settings });
let own: RedBridge | undefined;

async function bridge(): Promise<BridgeClient> {
  if (shared) return shared;
  if (!own) {
    const exe = findBridge(arg('--bridge'), { settings });
    if (!exe) throw new Error("REDbridge.exe was not found. Pass --bridge or set REDBRIDGE_EXE, or get REDbridge with REDcode in VS Code or with REDnode's Mod Manager.");
    if (!gameDir) throw new Error('The Cyberpunk 2077 folder was not found. Pass --game or set EDGEFX_GAME_PATH.');
    log(`REDbridge ${exe.path} (${exe.from}), game ${gameDir.path} (${gameDir.from})`);
    own = new RedBridge({ exe: exe.path, gamePath: gameDir.path, dotnetRoot: findDotnet({ settings }), log });
  }
  return own.client;
}
if (shared) log("using REDnode's REDbridge");

const fixedProject = arg('--project') ?? env('EDGEFX_PROJECT');
const host: Host = {
  bridge,
  game: () => gameDir?.path,
  storage: path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'EDGEfx', 'mcp'),
  project(given) {
    const p = given?.trim() || fixedProject;
    if (p) return projectAt(p);
    try { return projectAt(process.cwd()); } catch { return undefined; }
  },
  version: __VERSION__,
};

const text = (value: unknown): CallToolResult => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });
const failure = (e: unknown): CallToolResult => ({ isError: true, content: [{ type: 'text', text: e instanceof Error ? e.message : String(e) }] });
const run = <A>(fn: (a: A) => Promise<unknown>) => async (a: A): Promise<CallToolResult> => {
  try { return text(await fn(a)); } catch (e) { return failure(e); }
};

const READ = { readOnlyHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };
// Claude Code asks the player before every call of a tool with this, in every permission mode.
const ASK_FIRST = { 'anthropic/requiresUserInteraction': true };

const gamePath = z.string().describe("An effect's game path, such as base\\fx\\_library\\fire\\lib_fire_medium.effect, from fx_find");
const onDisk = z.string().describe('An .effect or .particle file on disk, such as one in a WolvenKit project or on the Desk (fx_desk gives their files)');
const project = z.string().optional().describe("A WolvenKit project: its folder or .cpmodproj file. Default: the server's own, or the folder it runs in");

const server = new McpServer({ name: 'edgefx', version: __VERSION__ });

server.registerTool('fx_find', {
  title: "Find the game's effects",
  description: "Searches the visual effects of the user's own Cyberpunk 2077 (sparks, fire, smoke, explosions, muzzle flashes and about 4,400 more) by words. Every word has to begin one of an effect's words: its path, its kind (Fire, Sparks, Smoke and steam, Explosions...), where it belongs, its emitters' names, 'loops' or 'once', and whether it has light, sound, decals or screen effects. " +
    'Answers each effect with its game path, for fx_describe, fx_check, fx_play and fx_clone. The first call reads every effect of the game, about 20 s; then the list is kept until the game updates.',
  inputSchema: { query: z.string().optional().describe("Words, such as 'looping steam with sound' or 'blue sparks'. Empty lists every effect"), limit: z.number().int().min(1).max(500).optional().describe('At most so many, 50 by default') },
  annotations: READ,
}, run((a) => find(host, a)));

server.registerTool('fx_describe', {
  title: 'Describe an effect',
  description: 'An effect in plain words, as EDGEfx\'s page says it: whether it loops and how long it is, its timeline (particles, lights, sounds, decals, screen effects), and each emitter: how many particles, how long they live, their size, how they move, how they are drawn, their material, colour and picture sheet. ' +
    'Says only what the file says: a colour that comes from a material\'s temperature is given as that. Give path for a game effect, or file for one on disk.',
  inputSchema: { path: gamePath.optional(), file: onDisk.optional() },
  annotations: READ,
}, run((a) => describe(host, a)));

server.registerTool('fx_check', {
  title: "Check an effect's packed copy",
  description: "Each emitter keeps its settings twice: the readable modules editors such as WolvenKit show, and a packed copy in its render data, which the game plays. A change made to the modules alone does not show in the game. " +
    'This packs each emitter\'s modules again and compares them with the packed copy, and names every value that differs, with both values (such as "Life time: the readable side says 0.3 to 0.4; the packed copy says 0.348"). ' +
    'Answers each emitter\'s verdict (same, rounding, differs, unsure, cannot) and a Markdown report to show or pass on. Give path for a game effect, or file for an .effect or .particle on disk.',
  inputSchema: { path: gamePath.optional(), file: onDisk.optional() },
  annotations: READ,
}, run((a) => check(host, a)));

server.registerTool('fx_desk', {
  title: "The modder's own effects",
  description: "The effects on EDGEfx's Desk (copies being worked on), in the EDGE Library (the modder's store of finished work, shared by every EDGE tool, with a version each), and the .effect and .particle files of a WolvenKit project. Names, game paths, files and versions, for fx_add, fx_describe and fx_check.",
  inputSchema: { project },
  annotations: READ,
}, run((a) => desk(host, a)));

server.registerTool('fx_clone', {
  title: 'Clone an effect to the Desk',
  description: "Copies one of the game's effects to EDGEfx's Desk under a name of the modder's, with its particle systems renamed beside it, so the game's own file is not touched and the copy does not replace it. Its game path is edgefx\\<name>.effect until it goes into a project. " +
    'Changing a copy is not in EDGEfx yet.',
  inputSchema: { path: gamePath, name: z.string().describe('A name for the copy, such as "Blue sparks". Letters, digits and spaces; it has to be new on the Desk') },
  annotations: WRITE,
  _meta: ASK_FIRST,
}, run((a) => clone(host, a)));

server.registerTool('fx_add', {
  title: 'Add an effect to a project or the Library',
  description: "Copies an effect from the Desk or the EDGE Library into a WolvenKit project (to: project), or from the Desk into the EDGE Library (to: library). In a project, an effect from the Desk goes under the mod's own name, <mod>\\fx\\<name>.effect, so two mods never ship the same path; one taken from the Library is noted in the project's source/library.json, as every EDGE tool does. " +
    'Refuses to write over a file or a Library item unless replace is true.',
  inputSchema: {
    effect: z.string().describe("The effect's name, id or folder, from fx_desk"),
    to: z.enum(['project', 'library']),
    project,
    folder: z.string().optional().describe("For the Library: the modder's folder in it, with / between folders, such as Effects/Fire. Default: its top folder"),
    replace: z.boolean().optional(),
  },
  annotations: WRITE,
  _meta: ASK_FIRST,
}, run((a) => add(host, a)));

server.registerTool('fx_change', {
  title: 'Change an effect in plain terms',
  description: "Changes a copy of the modder's own (a file on the Desk, in a project or in the Library: never the game's, which fx_clone copies first) and saves it in place. " +
    "size, count, life and speed by so many times (2 is twice, 0.5 half): how big the particles are, how many there are, how long each lives, how fast they start. colour sets the colour of materials that have one, and turns fire, sparks and lightning, whose colour comes from heat, as near to it as their hue goes (Color, Tint, EmissiveColor); hue turns fire, smoke and lightning, whose colour comes from a temperature, round the colour wheel (shift from 0 to 1). " +
    "Each change goes into the emitter's readable side and its packed copy, which the game plays. An emitter whose packed copy EDGEfx cannot first reproduce is left as it is, and the answer says why. Then fx_play with file tries it in the game.",
  inputSchema: {
    file: onDisk,
    changes: z.array(z.object({
      what: z.enum(['size', 'count', 'life', 'speed', 'colour', 'hue']),
      times: z.number().positive().optional().describe('For size, count, life and speed'),
      colour: z.string().optional().describe('For colour: red, orange, yellow, green, cyan, blue, purple, pink, white, or #rrggbb'),
      shift: z.number().min(0).max(1).optional().describe('For hue: how far round the colour wheel'),
    })).min(1),
    emitter: z.number().int().min(1).optional().describe('Only this emitter, counted over the whole file as fx_describe lists them, 1 for the first. Default: every emitter'),
  },
  annotations: WRITE,
  _meta: ASK_FIRST,
}, run((a) => change(host, a)));

server.registerTool('fx_play', {
  title: 'Play an effect in the game',
  description: "Plays an effect in the running game, in front of V or where V looks, in place of the one played before, until fx_stop. One that ends by itself plays again every few seconds. " +
    "A file of the modder's own (such as one on the Desk or in a project), or one emitter alone (solo), is first packed into EDGEfx's own archive, edgefx_try.archive, which EDGEfx's app swaps into the running game (Try in Game); it plays under edgefx\\try\\, so it never replaces a mod's file. " +
    "Needs Cyberpunk 2077 running with REDnode 0.78.1 or later and Codeware, a save loaded, and EDGEfx's app 0.2.0 for REDnode switched on (EDGEfx's docs, Play in the game); the first call asks the player to allow it in the game.",
  inputSchema: {
    path: gamePath.optional(),
    file: onDisk.optional(),
    where: z.enum(['ahead', 'look']).optional().describe("'ahead' (the default): in front of V. 'look': where V looks, on the wall or floor a line from the camera meets"),
    ahead: z.number().min(0).max(60).optional().describe("Metres in front of V, for 'ahead'; by default 4, or 12 for an explosion"),
    solo: z.object({ particleSystem: z.number().int().min(1).optional().describe('Its particle system, as fx_describe lists them, 1 by default'), emitter: z.number().int().min(1).describe('The emitter, as fx_describe lists them, 1 for the first') }).optional().describe("Only this emitter makes particles; the effect's lights and sounds still play"),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  _meta: ASK_FIRST,
}, run((a) => playIt(host, a)));

server.registerTool('fx_stop', {
  title: 'Stop what plays',
  description: 'Stops the effect fx_play started, in the running game. Answers whether anything was playing.',
  inputSchema: {},
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
}, run(() => stopIt(host)));

server.connect(new StdioServerTransport()).then(
  () => log(`EDGEfx ${__VERSION__} ready${gameDir ? `; game ${gameDir.path}` : '; no game folder found yet'}`),
  (e) => { log(`could not start: ${e instanceof Error ? e.message : String(e)}`); process.exit(1); },
);
