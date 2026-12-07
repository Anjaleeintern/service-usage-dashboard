import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMetrics, isValidDate, isValidNumber, normalizeRecords } from '../server/data.js';

test('normalizes casing and removes exact duplicate rows', () => {
  const row = { date: '2026-10-01', service: 'Payments-API', requests: 12 };
  const result = normalizeRecords([row, { ...row }, { ...row, requests: 13 }]);
  assert.equal(result.length, 2);
  assert.equal(result[0].service, 'payments-api');
  assert.equal(row.service, 'Payments-API');
});

test('calculates totals from valid requests and finds the highest volume service', () => {
  const result = calculateMetrics([
    { service: 'alpha', requests: 10 },
    { service: 'beta', requests: 25 },
    { service: 'alpha', requests: 5 },
    { service: 'ignored', requests: -1 },
  ]);
  assert.deepEqual(result, { requests: 40, activeServices: 2, leader: { name: 'beta', requests: 25 } });
});

test('accepts real calendar dates and non-negative finite numbers only', () => {
  assert.equal(isValidDate('2026-10-30'), true);
  assert.equal(isValidDate('2026-02-30'), false);
  assert.equal(isValidDate('not-a-date'), false);
  assert.equal(isValidNumber(0), true);
  assert.equal(isValidNumber(null), false);
  assert.equal(isValidNumber(-0.1), false);
});
