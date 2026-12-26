// A view's Filter (src/filter.ts): every word as typed, in any order, in a name or path; it never adds; it clears.
// And where a view says what is on: in full on a line above the rows, a short word in the header.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Filter, viewState } from '../src/filter.ts';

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
  assert.match(f.emptied('effect on the Desk'), /No effect on the Desk has "Medium {3}fire" in its name or path\. Clear the Filter/);
  f.set('');
  assert.equal(f.on, false);
  assert.ok(f.keeps('lib_fire_small'));
});

test('the state: both in full on the line above the rows, a short word in the header, nothing when nothing is on', () => {
  assert.deepEqual(viewState({ shown: 5, of: 5 }), {});
  assert.deepEqual(viewState({ filter: 'badlands', shown: 1, of: 4 }), { short: 'filter', message: 'Filter "badlands": 1 of 4' });
  assert.deepEqual(viewState({ search: 'lib fire medium', hits: 4, shown: 4, of: 4 }), { short: 'search', message: 'Search "lib fire medium": 4 found' });
  assert.deepEqual(viewState({ search: 'lib fire medium', hits: 4, filter: 'badlands', shown: 1, of: 4 }), {
    short: 'search · filter',
    message: 'Search "lib fire medium": 4 found · Filter "badlands": 1 of 4',
  });
});
