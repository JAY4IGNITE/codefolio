import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAnalytics } from './services/analytics.ts';
import { computeChecksum, workspaceDossierSchema } from './services/backup.ts';
import { getPlatformProvider, providerRegistry } from './services/platform-providers.ts';
import { HttpError, failure } from './server.ts';

test('Analytics: computes platform distributions, velocity, and consistency metrics', () => {
  const mockRecords = [
    {
      id: '1',
      kind: 'profile',
      data: { platform: 'LeetCode', username: 'alice', solved: 300, rating: 1800 },
    },
    {
      id: '2',
      kind: 'profile',
      data: { platform: 'Codeforces', username: 'alice', solved: 100, rating: 1400 },
    },
    {
      id: '3',
      kind: 'problem',
      data: {
        title: 'Two Sum',
        platform: 'LeetCode',
        topic: 'Arrays · Hash Table',
        difficulty: 'Easy',
        url: '',
        due: '2026-11-20',
        completed: '2026-11-24',
      },
    },
    {
      id: '4',
      kind: 'problem',
      data: {
        title: 'Trapping Rain Water',
        platform: 'LeetCode',
        topic: 'Two Pointers · Dynamic Programming',
        difficulty: 'Hard',
        url: '',
        due: '2026-11-22',
        completed: '2026-11-25',
      },
    },
    {
      id: '5',
      kind: 'settings',
      data: { weeklyGoal: 5 },
    },
  ];

  const summary = computeAnalytics(mockRecords);

  assert.equal(summary.totalSolvedAcrossPlatforms, 400);
  assert.equal(summary.platformDistribution.length, 2);

  const lc = summary.platformDistribution.find((p) => p.platform === 'LeetCode');
  assert.equal(lc?.percentage, 75);

  const cf = summary.platformDistribution.find((p) => p.platform === 'Codeforces');
  assert.equal(cf?.percentage, 25);

  assert.equal(summary.difficultyDistribution.easy, 1);
  assert.equal(summary.difficultyDistribution.hard, 1);
  assert.equal(summary.totalLoggedProblems, 2);
  assert.equal(summary.totalCompletedProblems, 2);
  assert.equal(summary.completionRate, 100);

  // Velocity checks
  assert.ok(summary.velocity.last7Days >= 1);
  assert.equal(summary.weeklyGoalConsistency.weeklyGoal, 5);
});

test('Backup: verifies checksum determinism and detects tampered data', async () => {
  const originalData = JSON.stringify([{ id: 'test', kind: 'problem', data: { title: 'Q1' } }]);
  const hash1 = await computeChecksum(originalData);
  const hash2 = await computeChecksum(originalData);

  assert.equal(hash1, hash2, 'Checksum must be deterministic');
  assert.equal(typeof hash1, 'string');
  assert.equal(hash1.length, 64, 'SHA-256 output must be 64 hex characters');

  const tamperedData = JSON.stringify([{ id: 'test', kind: 'problem', data: { title: 'Q2' } }]);
  const hashTampered = await computeChecksum(tamperedData);
  assert.notEqual(hash1, hashTampered, 'Modified payload must produce distinct checksum');
});

test('Backup: schema validates clean dossier structure and rejects malformed versions', () => {
  const validDossier = {
    version: '1.1.0',
    exportedAt: '2026-11-25T12:00:00.000Z',
    checksum: 'a'.repeat(64),
    counts: { profiles: 1, problems: 1, notes: 0, settings: 0, total: 2 },
    records: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        kind: 'profile',
        data: { platform: 'LeetCode', username: 'test' },
        updatedAt: '2026-11-25T12:00:00.000Z',
      },
    ],
  };

  assert.equal(workspaceDossierSchema.safeParse(validDossier).success, true);

  const invalidVersion = { ...validDossier, version: '9.9.9' };
  assert.equal(workspaceDossierSchema.safeParse(invalidVersion).success, false);
});

test('Platform Providers: registry validates supported and rejects invalid platforms', () => {
  assert.ok(getPlatformProvider('LeetCode'));
  assert.ok(getPlatformProvider('Codeforces'));
  assert.ok(getPlatformProvider('CodeChef'));
  assert.ok(getPlatformProvider('HackerRank'));

  assert.throws(() => getPlatformProvider('NonExistentPlatform'), /Unsupported platform provider/);
});

test('Server: formats HttpErrors with status, code, and tracking requestId', async () => {
  const err = new HttpError(404, 'Problem not found', 'PROBLEM_NOT_FOUND');
  const res = failure(err);

  assert.equal(res.status, 404);
  assert.ok(res.headers.get('X-Request-Id'));
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');

  const body = await res.json();
  assert.equal(body.error, 'Problem not found');
  assert.equal(body.code, 'PROBLEM_NOT_FOUND');
  assert.ok(body.requestId);
});
