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
import { STARTS } from '../../../src/work/create.ts';
import { SERVICE, price } from '../../../src/work/words.ts';
import { projectAt } from '../../../src/mcp/project.ts';
import { type BridgeClient, RedBridge, rednodeBridge } from '../../../src/mcp/redbridge.ts';
import { answerFree } from '../../../src/mcp/freeBridge.ts';
import { type Host, add, change, check, clone, create, describe, desk, find, givePictureTo, pack, parts, playIt, shatter, stopIt } from '../../../src/mcp/tools.ts';
import { MOTIONS } from '../../../src/shatter/motion.ts';
import { SHAPES } from '../../../src/shatter/shape.ts';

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
    // Ended after 15 minutes without a call, as REDcode's MCP server does, and at REDcode's Stop REDbridge (EDGEfx #2).
    own = new RedBridge({ exe: exe.path, gamePath: gameDir.path, dotnetRoot: findDotnet({ settings }), log, idleMs: 15 * 60_000 });
  }
  return own.client;
}
if (shared) log("using REDnode's REDbridge");
else answerFree(() => own);

/**
 * The modder's OpenAI key, read at each call: OPENAI_API_KEY, else REDcode's shared keys, through a REDbridge started
 * for that alone, as EDGEmat's server reads it. It goes to the image service and nowhere else.
 */
async function key(): Promise<string> {
  const set = env('OPENAI_API_KEY');
  if (set) return set;
  const how = "Set one in REDcode's Keys view in VS Code (every EDGE tool shares it), or OPENAI_API_KEY in this server's environment.";
  const exe = findBridge(arg('--bridge'), { settings });
  if (!exe) throw new Error(`No OpenAI key: REDbridge.exe, which reads REDcode's Keys, was not found. ${how}`);
  const keys = new RedBridge({ exe: exe.path, args: ['--keys'], dotnetRoot: findDotnet({ settings }) });
  try {
    const r = (await keys.call('keys.get', { service: SERVICE, tool: 'EDGEfx MCP' })) as { key: string | null; unreadable?: boolean };
    if (!r.key) throw new Error(r.unreadable ? "The OpenAI key in REDcode's Keys was saved by another Windows user. Set it again in REDcode's Keys view." : `There is no OpenAI key. ${how}`);
    return r.key;
  } finally { keys.stop(); }
}

const fixedProject = arg('--project') ?? env('EDGEFX_PROJECT');
const host: Host = {
  bridge,
  key,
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
  title: 'Check whether the game plays what an editor shows',
  description: "Each emitter keeps its settings twice: the readable modules editors such as WolvenKit show, and a packed copy in its render data, which the game plays. A change made to the modules alone does not show in the game. " +
    'This packs each emitter\'s modules again and compares them with the packed copy, and names every value that differs, with both values (such as "Life time: the editor shows 0.3 to 0.4 s; the game plays 0.348 s"). ' +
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
    'fx_change and fx_picture change the copy.',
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
    "fix writes what an editor shows into the packed copy the game plays, for a file fx_check says differs, such as one changed in WolvenKit. Use it only where the user wants the editor's values: a copy of a game effect may have come that way. " +
    "Each change goes into the emitter's readable side and its packed copy, which the game plays. An emitter whose packed copy EDGEfx cannot first reproduce is left as it is, and the answer says why. Then fx_play with file tries it in the game.",
  inputSchema: {
    file: onDisk,
    changes: z.array(z.object({
      what: z.enum(['size', 'count', 'life', 'speed', 'colour', 'hue', 'fix']),
      times: z.number().positive().optional().describe('For size, count, life and speed'),
      colour: z.string().optional().describe('For colour: red, orange, yellow, green, cyan, blue, purple, pink, white, or #rrggbb'),
      shift: z.number().min(0).max(1).optional().describe('For hue: how far round the colour wheel'),
    })).min(1),
    emitter: z.number().int().min(1).optional().describe('Only this emitter, counted over the whole file as fx_describe lists them, 1 for the first. Default: every emitter'),
  },
  annotations: WRITE,
  _meta: ASK_FIRST,
}, run((a) => change(host, a)));

const image = z.object({ file: z.string().describe('A picture on disk: PNG, JPG, TGA, BMP, TIF or DDS'), columns: z.number().int().min(1).max(64).optional(), rows: z.number().int().min(1).max(64).optional() }).optional();
const PAID = `Each call with drawFrom costs the user money (${price('sheet')} for a sheet) on their own OpenAI key, from REDcode's Keys or OPENAI_API_KEY. Say so and get their yes first. Do not call again to get a better one without asking.`;

server.registerTool('fx_create', {
  title: 'Create a new effect',
  description: "Makes a new effect on EDGEfx's Desk, as its Create view does. start says how it plays, or which effect of the game's it is a copy of. " +
    'Plain starts are one emitter with one picture sheet: once (one large burst), steady (one spot, again and again, until stopped), many (about fourteen small ones scattered, once), rising (they climb, again and again). ' +
    `The game's: ${STARTS.filter((s) => s.path).map((s) => `${s.id} (${s.label})`).join(', ')}. For any other effect of the game, fx_find and fx_clone. ` +
    "A plain one shows a puff of the game's smoke unless it gets a picture: image, one on disk (fx_desk lists those made from words before, free to use again), or drawFrom, a description an image service draws as a sheet of 64 frames of one motion, in white and grey, about a minute. colour tints it. " + PAID,
  inputSchema: {
    start: z.enum(STARTS.map((s) => s.id) as [string, ...string[]]).optional().describe('Default: once'),
    name: z.string().optional().describe('Its name on the Desk. Default: picked from drawFrom or start'),
    colour: z.string().optional().describe('red, orange, yellow, green, cyan, blue, purple, pink, white, or #rrggbb'),
    metres: z.number().min(0.01).max(50).optional().describe('Plain starts: how wide it is, 1.5 by default'),
    seconds: z.number().min(0.1).max(60).optional().describe('Plain starts: how long each particle lives and its sheet plays, 2 by default'),
    image: image.describe('Plain starts: a picture on disk, with its grid when it is a sheet. Its frames run along each row from the top left'),
    drawFrom: z.string().optional().describe('Plain starts: COSTS MONEY. What to draw, one thing, such as "a burst of magic with curling sparks". Leave colours to colour'),
  },
  annotations: { ...WRITE, destructiveHint: false, openWorldHint: true },
  _meta: ASK_FIRST,
}, run((a) => create(host, a)));

server.registerTool('fx_shatter', {
  title: 'Shatter a shape into burning pieces',
  description: "Makes a new effect on EDGEfx's Desk, as its Create view's Shatter does: a 3D shape breaks into pieces, one for each triangle (up to 90), and each piece carries a picture, the game's fire by default. " +
    `shape is a plain one (${SHAPES.map((s) => `${s.id}: ${s.label}`).join('; ')}), or glb a file of the modder's whose triangles become the pieces. ` +
    `motion: ${MOTIONS.map((m) => m.label).join('; ')}. It makes each piece's mesh through REDbridge, about half a second a piece. image or drawFrom gives the pieces another picture, as fx_create's. ` + PAID,
  inputSchema: {
    shape: z.enum(SHAPES.map((s) => s.id) as [string, ...string[]]).optional().describe('Default: sphere20'),
    glb: z.string().optional().describe('In place of shape: a .glb file on disk, its triangles the pieces'),
    motion: z.enum(MOTIONS.map((m) => m.id) as [string, ...string[]]).optional().describe('Default: burst'),
    strength: z.number().min(0.1).max(50).optional().describe('How fast a burst pushes the pieces out, metres a second, 3 by default; a fall and a drift take less of it'),
    metres: z.number().min(0.05).max(20).optional().describe('How wide the shape is, 1 by default'),
    seconds: z.number().min(0.5).max(30).optional().describe('How long each piece lives, 4 by default'),
    name: z.string().optional().describe('Its name on the Desk. Default: the shape and the motion'),
    colour: z.string().optional().describe("Turns the fire's colour: red, orange, yellow, green, cyan, blue, purple, pink, white, or #rrggbb"),
    image: image.describe('A picture on disk for the pieces, with its grid when it is a sheet'),
    drawFrom: z.string().optional().describe('COSTS MONEY. What to draw for the pieces, one thing'),
  },
  annotations: { ...WRITE, destructiveHint: false, openWorldHint: true },
  _meta: ASK_FIRST,
}, run((a) => shatter(host, a)));

server.registerTool('fx_picture', {
  title: "Change an emitter's picture",
  description: "Gives one emitter of an effect of the modder's own another picture sheet, and saves it: gameSheet, one of the game's (fx_describe names the sheets of any effect; one fits when its role is the same), image, one on disk, or drawFrom, drawn from a description. " +
    'Fire, smoke and sparks (role FireScatterAlpha) take a picture\'s brightness and shape, and their colour from heat: change that with fx_change. ' + PAID,
  inputSchema: {
    file: onDisk,
    emitter: z.number().int().min(1).optional().describe('The emitter, counted over the whole file as fx_describe lists them, 1 by default'),
    gameSheet: z.string().optional().describe("A texture of the game's, such as base\\fx\\_textures\\smoke\\fx_smoke_puff_8x8.xbm"),
    columns: z.number().int().min(1).max(64).optional().describe("For gameSheet: its grid, when it is not to be taken from the game's own use of it"),
    rows: z.number().int().min(1).max(64).optional(),
    image,
    drawFrom: z.string().optional().describe('COSTS MONEY. What to draw, one thing'),
    onePicture: z.boolean().optional().describe(`With drawFrom: one still picture (${price('one')}) in place of a sheet of 64 frames`),
    plays: z.object({ how: z.enum(['life', 'speed', 'one']), number: z.number().positive().optional() }).optional().describe("How its pictures play: life, that many over the particle's life (all of them by default); speed, that many a second; one, one at random. Default: as it is. After a new sheet, life is the safe choice"),
  },
  annotations: { ...WRITE, openWorldHint: true },
  _meta: ASK_FIRST,
}, run((a) => givePictureTo(host, a)));

server.registerTool('fx_parts', {
  title: "Add, move or take away an effect's parts",
  description: "Layers an effect of the modder's own, and saves it. add: another part, from start (a plain one or one of the game's, as fx_create has them) or from (one emitter of any effect of the game's, such as just the sparks of an explosion: fx_describe lists them). light: a light in a colour. at: when it starts, in seconds, so smoke can follow a burst. " +
    'remove: an emitter, or an item on the timeline such as a light. move: an item to another start. fx_describe gives the emitters and the items, and the answer here says what the effect is now: their numbers change when something is added or taken away. ' + PAID,
  inputSchema: {
    file: onDisk,
    do: z.enum(['add', 'light', 'remove', 'move']),
    start: z.enum(STARTS.map((s) => s.id) as [string, ...string[]]).optional().describe('add: what the part is, once by default'),
    from: z.string().optional().describe("add: an effect of the game's to take one emitter of, by its game path"),
    fromEmitter: z.number().int().min(1).optional().describe('add, with from: which emitter, counted over that whole effect, 1 by default'),
    name: z.string().optional().describe('add, with start: its name'),
    colour: z.string().optional().describe('add with a plain start, and light: red, orange, yellow, green, cyan, blue, purple, pink, white, or #rrggbb'),
    metres: z.number().min(0.01).max(50).optional(),
    seconds: z.number().min(0.1).max(60).optional(),
    image: image.describe('add, with a plain start: a picture on disk'),
    drawFrom: z.string().optional().describe('add, with a plain start: COSTS MONEY. What to draw, one thing'),
    at: z.number().min(0).max(120).optional().describe('When it starts, in seconds; 0 by default'),
    emitter: z.number().int().min(1).optional().describe('remove: the emitter, counted over the whole file'),
    item: z.number().int().min(1).optional().describe('remove or move: the item, from fx_describe'),
  },
  annotations: { ...WRITE, openWorldHint: true },
  _meta: ASK_FIRST,
}, run((a) => parts(host, a)));

server.registerTool('fx_play', {
  title: 'Play an effect in the game',
  description: "Plays an effect in the running game, in front of V or where V looks, in place of the one played before, until fx_stop. One that ends by itself plays again every few seconds. " +
    "A file of the modder's own (such as one on the Desk or in a project), or one emitter alone (solo), is first packed into EDGEfx's own archive, edgefx_try.archive, which EDGEfx's app swaps into the running game (Try in Game); it plays under edgefx\\try\\, so it never replaces a mod's file. " +
    "Needs Cyberpunk 2077 running with REDnode 0.78.1 or later and Codeware, a save loaded, and EDGEfx's app for REDnode (EDGEfx's Install App puts it in the game) (EDGEfx's docs, Play in the game); the first call asks the player to allow it in the game.",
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

server.registerTool('fx_pack', {
  title: 'Pack an effect for the game',
  description: "fx_play's first half, which changes nothing in the game: packs a file of the modder's own (or one emitter alone) into EDGEfx's own archive, edgefx_try.archive, in EDGEfx's own folder, and answers the archive and the request that plays it. " +
    "EDGEfx's app in the game then swaps the archive in and plays the request (its swap and play). A game effect needs no packing: its request alone. fx_play does all of it, and asks first.",
  inputSchema: {
    path: gamePath.optional(),
    file: onDisk.optional(),
    where: z.enum(['ahead', 'look']).optional().describe("'ahead' (the default): in front of V. 'look': where V looks"),
    ahead: z.number().min(0).max(60).optional().describe("Metres in front of V, for 'ahead'; by default 4, or 12 for an explosion"),
    solo: z.object({ particleSystem: z.number().int().min(1).optional().describe('Its particle system, as fx_describe lists them, 1 by default'), emitter: z.number().int().min(1).describe('The emitter, as fx_describe lists them, 1 for the first') }).optional().describe("Only this emitter makes particles"),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
}, run((a) => pack(host, a)));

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
