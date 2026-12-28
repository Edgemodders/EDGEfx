// The fold rule (src/foldRule.ts), for the Effects view's kinds and places, which start folded and which a search or
// a filter opens by itself when it leaves few: the owner's rule of 2026-12-25, in the cases of EDGEweb's runs of 2026-12-28.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FoldRule } from '../src/foldRule.ts';

const few = true; // what the search or the filter opens by itself

test('folded under a filter: stays folded as the words change and after the Clear; a new filter opens it; its Clear folds it again', () => {
  for (const searching of [false, true]) {
    const r = new FoldRule();
    if (searching) r.search(true);
    r.filter(true);
    assert.equal(r.isOpen('Fire', few), true, 'opened by the filter');
    r.note('Fire', false);
    r.filter(true); // other words
    assert.equal(r.isOpen('Fire', few), false, 'the words changed');
    r.filter(false);
    assert.equal(r.isOpen('Fire', few), false, `after the Clear${searching ? ', with a search on' : ''}`);
    r.filter(true);
    assert.equal(r.isOpen('Fire', few), true, 'a new filter that finds something in it opens it');
    r.filter(false);
    assert.equal(r.isOpen('Fire', few), false, "and that filter's Clear folds it again (EDGEweb's rerun, 2 of 2)");
  }
});

test('a row nobody touched under the filter goes back to how it was before it', () => {
  const r = new FoldRule();
  r.note('Fire', false); // folded by hand before (folded is how they start)
  r.note('Muzzle flashes', true); // opened by hand before
  r.note('Bullet trails', true);
  r.filter(true);
  assert.equal(r.isOpen('Fire', few), true, 'the filter opens it by itself');
  assert.equal(r.isOpen('Muzzle flashes', false), false, 'a filter that leaves many opens nothing by itself');
  r.filter(false);
  assert.equal(r.isOpen('Fire', few), false, 'folded again, as before');
  assert.equal(r.isOpen('Muzzle flashes', few), true, 'open again, as before');
  assert.equal(r.isOpen('Bullet trails', few), true);
});

test('with a search on, the filter goes back to how the search had it', () => {
  const r = new FoldRule();
  r.search(true);
  r.note('Fire', false); // folded under the search
  r.note('Smoke', true);
  r.filter(true);
  assert.equal(r.isOpen('Fire', few), true, 'a new filter opens what it finds');
  r.note('Smoke', false); // folded under the filter
  r.filter(false);
  assert.equal(r.isOpen('Fire', few), false, 'back to how the search had it');
  assert.equal(r.isOpen('Smoke', few), false, 'a fold under the filter holds after its Clear');
  assert.equal(r.isOpen('Steam', few), true, "one nobody touched: as the search opens it");
});

test('a new search opens what it finds, even a row folded under an earlier filter', () => {
  const r = new FoldRule();
  r.filter(true);
  r.note('Fire', false);
  r.filter(false);
  assert.equal(r.isOpen('Fire', few), false, 'folded after the Clear');
  r.search(true);
  assert.equal(r.isOpen('Fire', few), true, "a new search's hits are not hidden (EDGEweb's side finding, 3 of 3)");
  r.note('Fire', false);
  r.search(true); // other words
  assert.equal(r.isOpen('Fire', few), true, 'each new search opens what it finds');
  r.search(false);
  assert.equal(r.isOpen('Fire', few), false, 'with neither on: as the modder last left it');
});

test("the context changes when the rule may give other states, and not while a filter's words change", () => {
  const r = new FoldRule();
  const at = [r.context];
  r.filter(true); at.push(r.context);
  r.filter(true); at.push(r.context);
  r.filter(false); at.push(r.context);
  r.search(true); at.push(r.context);
  assert.deepEqual(at, [0, 1, 1, 2, 3]);
});
