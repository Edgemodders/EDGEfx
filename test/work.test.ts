// The Desk, the Library and the project (src/work/), in a folder of the test's own. Every name is made up.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { copyEffect } from '../src/work/copy.ts';
import { addToLibrary, copyName, deskFolders, deskItems, folderProblem, homePath, intoDeskFolder, deskPath, libraryFolders, libraryItems, libraryRoot, libraryToDesk, nameProblem, newOnDesk, onDesk, renameOnDesk, renameProblem, safeFolder, safeId, setLibraryRoot } from '../src/work/items.ts';
import { type Project, fileInProject, newer, noteOf, pathInProject, pathOutOfProject, projectFiles, readNote, setNote } from '../src/work/project.ts';

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-work-'));
let desk: string;
let root: string;
let project: Project;
let n = 0;
beforeEach(() => {
  const at = path.join(T, String(++n));
  desk = path.join(at, 'desk');
  root = path.join(at, 'library');
  const dir = path.join(at, 'mod');
  project = { name: 'My Mod', modName: 'My Mod', dir, archive: path.join(dir, 'source', 'archive') };
  fs.mkdirSync(project.archive, { recursive: true });
  fs.mkdirSync(root);
});
after(() => fs.rmSync(T, { recursive: true, force: true }));

const says = (text: string) => async (file: string) => fs.writeFileSync(file, text);
const read = (file: string) => fs.readFileSync(file, 'utf8');
const put = (gamePath: string, text = '') => { const f = fileInProject(project, gamePath); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f; };

test('a new effect on the Desk is an item of the Library\'s shape, at a game path of its own', async () => {
  const item = await newOnDesk('Blue Sparks!', 'game\\fx\\sparks.effect', says('blue'), desk);
  assert.equal(path.basename(item.folder), 'blue_sparks.effect.asset');
  assert.equal(path.relative(item.folder, item.file), path.join('source', 'archive', 'edgefx', 'blue_sparks.effect'));
  const { id, ...asset } = JSON.parse(read(path.join(item.folder, 'asset.json')));
  assert.match(id, /^[0-9a-f]{16}$/);
  assert.deepEqual(asset, { format: 1, name: 'Blue Sparks!', kind: 'effect', main: 'edgefx\\blue_sparks.effect', version: 1, from: 'game\\fx\\sparks.effect' });
  assert.equal(read(item.file), 'blue');
  assert.deepEqual(deskItems(desk), [item]);
});

test('a name is refused when nothing is left of it, or when it is taken', async () => {
  await newOnDesk('fire', undefined, says(''), desk);
  assert.match(nameProblem(' ', desk)!, /needs a name/);
  assert.match(nameProblem('火', desk)!, /A to Z/);
  assert.match(nameProblem('Fire', desk)!, /already has fire/);
  assert.equal(copyName('fire', desk), 'fire copy');
  await newOnDesk('fire copy', undefined, says(''), desk);
  assert.equal(copyName('fire', desk), 'fire copy 2');
  assert.equal(safeId('  Très-Blue  2 '), 'tr_s_blue_2');
});

test('an effect that could not be written leaves nothing on the Desk', async () => {
  await assert.rejects(newOnDesk('fire', undefined, async () => { throw new Error('no bridge'); }, desk), /no bridge/);
  await assert.rejects(newOnDesk('fire', undefined, async () => {}, desk), /could not be written/);
  assert.deepEqual(fs.readdirSync(desk), []);
  assert.equal(nameProblem('fire', desk), undefined);
});

test('the Library: an effect goes in the folder asked for, and again in its own place with a higher version', async () => {
  const item = await newOnDesk('Blue', undefined, says('one'), desk);
  const effect = { id: item.asset.id, name: 'Blue', main: item.asset.main };
  const first = await addToLibrary(root, 'Effects/Sparks', effect, says('one'));
  assert.deepEqual([first.place, first.asset.version, first.asset.id], ['Effects/Sparks', 1, item.asset.id]);
  const second = await addToLibrary(root, 'Elsewhere', effect, says('two'));
  assert.deepEqual([second.folder, second.asset.version, read(second.file)], [first.folder, 2, 'two']);
  // Another effect of the same name is another item.
  const other = await addToLibrary(root, 'Effects/Sparks', { name: 'Blue', main: deskPath('blue') }, says('other'));
  assert.equal(path.basename(other.folder), 'blue_2.effect.asset');
  assert.equal(libraryItems(root).length, 2);
  assert.deepEqual(libraryFolders(root), ['Effects', 'Effects/Sparks']);
});

test('an item keeps the old effect when the new one cannot be written', async () => {
  const item = await addToLibrary(root, '', { id: 'a', name: 'Blue', main: deskPath('blue') }, says('one'));
  await assert.rejects(addToLibrary(root, '', { id: 'a', name: 'Blue', main: deskPath('blue') }, async () => { throw new Error('full'); }), /full/);
  assert.deepEqual([read(item.file), libraryItems(root)[0].asset.version, fs.readdirSync(item.folder).sort()], ['one', 1, ['asset.json', 'source']]);
});

test('what other tools keep in the Library is passed over, and not walked into', async () => {
  const prop = path.join(root, 'drum.prop.asset');
  fs.mkdirSync(path.join(prop, 'inside', 'x.effect.asset'), { recursive: true });
  fs.writeFileSync(path.join(prop, 'asset.json'), '{"kind":"prop","id":"p","main":"a.ent"}');
  fs.mkdirSync(path.join(root, 'broken.effect.asset'));
  fs.writeFileSync(path.join(root, 'broken.effect.asset', 'asset.json'), '{');
  fs.mkdirSync(path.join(root, 'leaves.effect.asset'));
  fs.writeFileSync(path.join(root, 'leaves.effect.asset', 'asset.json'), JSON.stringify({ kind: 'effect', id: 'l', main: '..\\..\\..\\..\\x.effect' }));
  assert.deepEqual([libraryItems(root), libraryFolders(root)], [[], []]);
});

test("a folder that could leave the Library, or that Windows does not allow, is refused", () => {
  assert.equal(safeFolder('/Effects\\Fire/'), 'Effects/Fire');
  for (const bad of ['../x', 'a/./b', 'a:b', 'ends.', 'x.effect.asset', 'y.bake']) assert.throws(() => safeFolder(bad));
});

test('the root every tool shares: what else its file holds stays, and one that cannot be read is not written over', () => {
  const file = path.join(T, `${n}`, 'EDGE', 'library.json');
  assert.equal(libraryRoot(file), undefined);
  setLibraryRoot(root, file);
  fs.writeFileSync(file, JSON.stringify({ ...JSON.parse(read(file)), more: 1 }));
  setLibraryRoot(root, file);
  assert.deepEqual(JSON.parse(read(file)), { root, more: 1 });
  assert.equal(libraryRoot(file), root);
  fs.writeFileSync(file, 'half');
  assert.throws(() => setLibraryRoot(root, file));
  assert.equal(read(file), 'half');
});

test("a Library item copied to the Desk takes the place of the Desk's copy of it, and of nothing else", async () => {
  await newOnDesk('Blue', undefined, says('mine'), desk);
  const item = await addToLibrary(root, '', { name: 'Blue', main: deskPath('blue') }, says('kept'));
  const copy = await libraryToDesk(item, desk);
  assert.equal(path.basename(copy.folder), 'blue_2.effect.asset');
  assert.equal(onDesk(item.asset.id, desk)!.folder, copy.folder);
  fs.writeFileSync(item.file, 'newer');
  assert.equal(read((await libraryToDesk(item, desk)).file), 'newer');
  assert.equal(deskItems(desk).length, 2);
});

test("the project's effects and particle systems are listed by game path, and nothing else is", () => {
  put('my_mod\\fx\\b.effect'); put('my_mod\\fx\\a.particle'); put('my_mod\\a.mesh'); put('Upper\\C.effect');
  assert.deepEqual(projectFiles(project).map((f) => [f.path, f.kind]), [['my_mod\\fx\\a.particle', 'particle'], ['my_mod\\fx\\b.effect', 'effect'], ['upper\\c.effect', 'effect']]);
  assert.deepEqual(projectFiles({ ...project, archive: path.join(T, 'none') }), []);
});

test("an effect from the Desk goes under the mod's own name, and back; any other path stays", () => {
  assert.equal(pathInProject(project, 'edgefx\\blue.effect'), 'my_mod\\fx\\blue.effect');
  assert.equal(pathOutOfProject(project, 'my_mod\\fx\\blue.effect'), 'edgefx\\blue.effect');
  for (const same of ['base\\fx\\blue.effect', 'my_mod\\other\\blue.effect']) assert.deepEqual([pathInProject(project, same), pathOutOfProject(project, same)], [same, same]);
});

test("the came-from note: EDGEfx's entry is made, replaced and taken out, and the other tools' stay", async () => {
  const note = path.join(project.dir, 'source', 'library.json');
  const theirs = { id: 'p', kind: 'prop', path: 'drum.prop.asset', added: 'x', by: 'edgefab', files: ['source/archive/a.ent'] };
  fs.writeFileSync(note, JSON.stringify({ format: 1, items: [theirs], more: 1 }));
  const file = put('my_mod\\fx\\blue.effect');
  const item = await addToLibrary(root, 'Effects', { name: 'Blue', main: deskPath('blue') }, says('one'));
  setNote(project, file, item);
  setNote(project, file, item);
  const { added, ...entry } = noteOf(project, file)!;
  assert.deepEqual(entry, { id: item.asset.id, kind: 'effect', path: 'Effects/blue.effect.asset', version: 1, by: 'edgefx', files: ['source/archive/my_mod/fx/blue.effect'] });
  assert.ok(Date.parse(added));
  assert.deepEqual([readNote(project).items.length, readNote(project).items[0], readNote(project).more], [2, theirs, 1]);

  assert.deepEqual(newer(project, libraryItems(root)), []);
  await addToLibrary(root, '', { id: item.asset.id, name: 'Blue', main: item.asset.main }, says('two'));
  assert.deepEqual(newer(project, libraryItems(root)).map((x) => [x.path, x.had, x.item.asset.version]), [['my_mod\\fx\\blue.effect', 1, 2]]);

  setNote(project, file);
  assert.deepEqual(readNote(project).items, [theirs]);
  fs.writeFileSync(note, 'half');
  assert.throws(() => setNote(project, file, item), /cannot be read/);
  assert.equal(read(note), 'half');
});

test('a copy that keeps its path is the same file; one that does not is written through REDbridge', async () => {
  const from = put('a\\x.effect', 'bytes');
  const to = path.join(project.dir, 'y.effect');
  const wrote: string[] = [];
  const json = (type: string) => JSON.stringify({ Data: { RootChunk: { $type: type, offset: 5 } } }).replace('5', '-0');
  const bridge = (type: string) => ({ toJson: async () => ({ json: null }), fileToJson: async () => ({ json: json(type) }), fromJson: async (_: string, source: { json: string }) => wrote.push(source.json) });
  await copyEffect(bridge('worldEffect'), { path: 'a\\x.effect', file: from }, 'a\\x.effect', to);
  assert.deepEqual([read(to), wrote], ['bytes', []]);
  await copyEffect(bridge('worldEffect'), { path: 'a\\x.effect', file: from }, 'a\\y.effect', to);
  assert.deepEqual(wrote, [json('worldEffect')]); // the sign of -0 too
  await assert.rejects(copyEffect(bridge('CMesh'), { path: 'a\\x.effect', file: from }, 'a\\y.effect', to), /could not be read as an effect/);
  await assert.rejects(copyEffect(bridge('worldEffect'), { path: 'game\\gone.effect' }, 'a\\y.effect', to), /gone\.effect could not be read/);
});

test('a new name on the Desk: the folder, the file and the game path follow, and the id stays', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-rename-'));
  const write = async (file: string) => fs.writeFileSync(file, 'fx');
  const item = await newOnDesk('Blue Fire', 'base\\fx\\fire.effect', write, root);
  await newOnDesk('Taken', undefined, write, root);
  assert.match(renameProblem(item, 'taken', root) ?? '', /already has taken/);
  assert.equal(renameProblem(item, 'BLUE fire', root), undefined);
  const capitals = await renameOnDesk(item, 'BLUE fire', async () => assert.fail('nothing to write'), root);
  assert.deepEqual([capitals.asset.name, capitals.folder], ['BLUE fire', item.folder]);
  const renamed = await renameOnDesk(capitals, 'Green Fire', write, root);
  assert.deepEqual([renamed.asset.id, renamed.asset.main, renamed.asset.from], [item.asset.id, 'edgefx\\green_fire.effect', 'base\\fx\\fire.effect']);
  assert.ok(fs.existsSync(renamed.file) && !fs.existsSync(item.folder));
  // A copy that cannot be written leaves the old one as it was.
  await assert.rejects(renameOnDesk(renamed, 'Red Fire', async () => { throw new Error('full'); }, root), /full/);
  assert.deepEqual(deskItems(root).map((i) => i.asset.name).sort(), ['Green Fire', 'Taken']);
});

test('folders on the Desk: a group goes into one, made again in place, and an effect moves in and out', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-folders-'));
  const write = async (file: string) => fs.writeFileSync(file, 'fx');
  const paths: string[] = [];
  const group = async (file: string, gamePath: string) => { paths.push(gamePath); fs.writeFileSync(file, 'fx'); };
  const one = await intoDeskFolder('Blackwall Blue', 'wall', 'ep1\\a\\wall.effect', group, root);
  const two = await intoDeskFolder('Blackwall Blue', 'wall', 'ep1\\b\\wall.effect', group, root); // another of the same name
  assert.deepEqual([one, two].map((i) => [i.asset.name, i.place]), [['wall', 'Blackwall Blue'], ['wall copy', 'Blackwall Blue']]);
  assert.deepEqual(paths, ['edgefx\\blackwall_blue\\wall.effect', 'edgefx\\blackwall_blue\\wall_copy.effect']);
  const again = await intoDeskFolder('Blackwall Blue', 'wall', 'ep1\\a\\wall.effect', group, root);
  assert.deepEqual([again.asset.id, again.asset.version, deskItems(root).length], [one.asset.id, 2, 2]);
  assert.equal(nameProblem('wall', root), undefined); // a folder's names are its own
  const out = await renameOnDesk(again, 'wall', write, root, '');
  assert.deepEqual([out.place, out.asset.main, out.asset.id], ['', 'edgefx\\wall.effect', one.asset.id]);
  assert.deepEqual(deskFolders(root), ['Blackwall Blue']);
  await renameOnDesk(two, 'wall two', write, root, '');
  assert.deepEqual(deskFolders(root), []); // an empty folder goes
  for (const bad of ['', '火', 'a/b', 'x.asset', 'dot.']) assert.ok(folderProblem(bad), bad);
  assert.equal(folderProblem('Songbird, blue'), undefined);
});

test('Use the game path: a copy goes by the effect it came from, and what has a path of its own by that', () => {
  assert.equal(homePath({ main: 'edgefx\\test_fire.effect', from: 'base\\fx\\_library\\fire\\lib_fire_medium.effect' }), 'base\\fx\\_library\\fire\\lib_fire_medium.effect');
  assert.equal(homePath({ main: 'edgefx\\mine.effect' }), 'edgefx\\mine.effect');
  assert.equal(homePath({ main: 'my_mod\\fx\\a.effect', from: 'base\\fx\\a.effect' }), 'my_mod\\fx\\a.effect');
});
