import test from 'node:test';
import assert from 'node:assert/strict';
import { diversifySwapSuggestions } from '../src/domain/swap-diversity.js';

const ownerByListing = new Map([
  ['a1', 'alice'], ['a2', 'alice'], ['b1', 'bob'], ['c1', 'carol'],
  ['d1', 'dan'], ['e1', 'erin'], ['f1', 'frank']
]);
const ownerOf = id => ownerByListing.get(id);

test('diversity softly promotes suggestions involving members not already shown', () => {
  const input = [
    { id: 'repeat', score: 95, listings: ['a1', 'b1'] },
    { id: 'fresh', score: 90, listings: ['c1', 'd1'] }
  ];
  const result = diversifySwapSuggestions(input, ownerOf);
  assert.deepEqual(result.map(item => item.id), ['repeat', 'fresh']);
  const withSmallerGap = diversifySwapSuggestions([
    { id: 'first', score: 95, listings: ['a1', 'b1'] },
    { id: 'fresh', score: 94, listings: ['c1', 'd1'] },
    { id: 'repeat', score: 93, listings: ['a2', 'b1'] }
  ], ownerOf);
  assert.deepEqual(withSmallerGap.map(item => item.id), ['first', 'fresh', 'repeat']);
  assert.equal(withSmallerGap[0].score, 95);
  assert.equal(withSmallerGap[1].score, 94);
});

test('diversity preserves every candidate and original order for exact ties', () => {
  const input = [
    { id: 'one', score: 80, listings: ['a1', 'b1'] },
    { id: 'two', score: 80, listings: ['c1', 'd1'] },
    { id: 'three', score: 80, listings: ['e1', 'f1'] }
  ];
  const result = diversifySwapSuggestions(input, ownerOf);
  assert.deepEqual(result.map(item => item.id), ['one', 'two', 'three']);
  assert.deepEqual(result.map(item => item.diversityRank), [1, 2, 3]);
});

test('diversity handles circular chains as a set of distinct participants', () => {
  const input = [
    { id: 'chain-a', score: 92, listings: ['a1', 'b1', 'c1'] },
    { id: 'chain-b', score: 90, listings: ['a2', 'b1', 'd1'] },
    { id: 'chain-c', score: 89, listings: ['e1', 'f1', 'd1'] }
  ];
  const result = diversifySwapSuggestions(input, ownerOf);
  assert.deepEqual(result.map(item => item.id), ['chain-a', 'chain-c', 'chain-b']);
  assert.equal(result.length, input.length);
  assert.equal(result[1].diversityPenalty, 0);
});

test('diversity validates its repeat penalty', () => {
  assert.throws(() => diversifySwapSuggestions([], ownerOf, { repeatPenalty: 21 }), /INVALID_REPEAT_PENALTY/);
});

test('diversity never lets a higher average hide a weaker barter link', () => {
  const input = [
    { id: 'fragile-average-high', score: 96, weakestLinkScore: 48, listings: ['a1', 'b1', 'c1'] },
    { id: 'balanced', score: 76, weakestLinkScore: 72, listings: ['d1', 'e1', 'f1'] }
  ];
  const result = diversifySwapSuggestions(input, ownerOf);
  assert.deepEqual(result.map(item => item.id), ['balanced', 'fragile-average-high']);
});
