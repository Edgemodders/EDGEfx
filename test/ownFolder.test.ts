// A script clears only a folder it made (tools/own-folder.mjs; the owner's rule for every EDGE tool, 2026-12-26).
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { freshOwnFolder, removeOwnFolder } from '../tools/own-folder.mjs';

test('a folder without the mark is refused and left whole; one with it is cleared and marked again', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-own-'));
  try {
    const theirs = path.join(root, 'theirs');
    fs.mkdirSync(theirs);
    fs.writeFileSync(path.join(theirs, 'keep.txt'), 'x');
    assert.throws(() => freshOwnFolder(theirs, 'a test'), /was not made by a test/);
    removeOwnFolder(theirs);
    assert.ok(fs.existsSync(path.join(theirs, 'keep.txt')));

    const mine = path.join(root, 'mine');
    freshOwnFolder(mine, 'a test'); // new: made and marked
    fs.writeFileSync(path.join(mine, 'old.txt'), 'x');
    freshOwnFolder(mine, 'a test'); // marked: cleared
    assert.deepEqual(fs.readdirSync(mine), ['.edgefx-own']);
    removeOwnFolder(mine);
    assert.ok(!fs.existsSync(mine));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
