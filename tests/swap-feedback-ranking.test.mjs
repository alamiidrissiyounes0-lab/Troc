import test from 'node:test';
import assert from 'node:assert/strict';
import { rankWithMemberFeedback } from '../src/domain/swap-feedback-ranking.js';

test('recent interest boosts more than old interest', () => {
  const now = Date.parse('2026-12-19T00:00:00Z');
  const recent = rankWithMemberFeedback(50, [{ feedback: 'INTERESTED', updatedAt: new Date(now).toISOString() }], now);
  const old = rankWithMemberFeedback(50, [{ feedback: 'INTERESTED', updatedAt: new Date(now - 30 * 86400000).toISOString() }], now);
  assert.equal(recent.score, 58);
  assert.equal(old.score, 54);
});

test('negative feedback fades with time but hidden listings remain excluded', () => {
  const now = Date.parse('2026-12-19T00:00:00Z');
  const recent = rankWithMemberFeedback(50, [{ feedback: 'NOT_INTERESTED', updatedAt: new Date(now).toISOString() }], now);
  const old = rankWithMemberFeedback(50, [{ feedback: 'NOT_INTERESTED', updatedAt: new Date(now - 30 * 86400000).toISOString() }], now);
  const hidden = rankWithMemberFeedback(50, [{ feedback: 'HIDE_LISTING', updatedAt: new Date(now - 365 * 86400000).toISOString() }], now);
  assert.equal(recent.score, 30);
  assert.equal(old.score, 40);
  assert.equal(hidden.hidden, true);
});

test('feedback ranking remains bounded', () => {
  assert.equal(rankWithMemberFeedback(99, [{ feedback: 'INTERESTED', updatedAt: new Date().toISOString() }]).score, 100);
  assert.equal(rankWithMemberFeedback(1, [{ feedback: 'NOT_INTERESTED', updatedAt: new Date().toISOString() }]).score, 0);
});
