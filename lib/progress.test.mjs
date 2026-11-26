import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeActivity, dayKey } from './progress.mjs';
test('uses India calendar boundary', () => {
  assert.equal(dayKey(new Date('2026-11-19T19:00:00Z')), '2026-11-20');
});
test('yesterday keeps a streak alive until today ends; duplicates do not inflate it', () => {
  const s = summarizeActivity(['2026-11-18','2026-11-19','2026-11-19'], '2026-11-20');
  assert.equal(s.current, 2); assert.equal(s.best, 2); assert.equal(s.today, 0);
});
test('a missed day resets current but preserves best, ignoring future dates', () => {
  const s = summarizeActivity(['2026-11-16','2026-11-17','2026-11-22'], '2026-11-20');
  assert.equal(s.current, 0); assert.equal(s.best, 2);
});
test('month and leap-year boundaries stay consecutive', () => {
  const s = summarizeActivity(['2024-02-28','2024-02-29','2024-03-01'], '2024-03-01');
  assert.equal(s.current, 3); assert.equal(s.today, 1);
});
