// A view's Filter (src/filter.ts): every word as typed, in any order, in a name or path; it never adds; it clears.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Filter } from '../src/filter.ts';

test('a filter keeps the rows with every word as typed, in any order, in the name or the path', () => {
  const f = new Filter();
  assert.equal(f.on, false);
  assert.ok(f.keeps('anything')); // off: everything stays
  f.set('  Medium   fire ');
  assert.equal(f.text, 'Medium   fire');
  assert.ok(f.keeps('lib_fire_medium', 'base\\fx\\_library\\fire\\lib_fire_medium.effect'));
  assert.ok(f.keeps('My Blue Fire', 'edgefx\\medium.effect')); // one word in each field
  assert.ok(!f.keeps('lib_fire_small', 'base\\fx\\_library\\fire\\lib_fire_small.effect')); // "medium" in neither
  assert.ok(!f.keeps('mediumfir')); // as typed: no loose matching
  assert.equal(f.label(), 'filter "Medium   fire"');
  assert.match(f.emptied('effect on the Desk'), /No effect on the Desk has "Medium {3}fire" in its name or path\. Clear the Filter/);
  f.set('');
  assert.equal(f.on, false);
  assert.equal(f.label(), '');
  assert.ok(f.keeps('lib_fire_small'));
});
