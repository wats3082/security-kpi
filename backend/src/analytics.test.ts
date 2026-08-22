import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDashboard, validateRecord } from './analytics';
import { sampleData } from './sampleData';

test('rejects invalid and future KPI values with field-level errors', () => {
  const result = validateRecord({
    metric: 'patch_compliance',
    value: 104,
    businessUnit: '',
    timestamp: 'not-a-date',
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.deepEqual(Object.keys(result.errors).sort(), ['businessUnit', 'timestamp', 'value']);
});

test('normalizes valid KPI records', () => {
  const result = validateRecord({
    metric: 'mfa_coverage',
    value: 99,
    businessUnit: '  Enterprise  ',
    timestamp: '2026-08-05',
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.businessUnit, 'Enterprise');
    assert.equal(result.value.timestamp, '2026-08-05T00:00:00.000Z');
  }
});

test('calculates posture, trends, targets, and prioritized recommendations', () => {
  const dashboard = buildDashboard(sampleData);
  assert.equal(dashboard.postureScore, 86);
  assert.equal(dashboard.targetsMet, 2);
  assert.equal(dashboard.trend.length, 6);
  assert.equal(dashboard.recommendations[0].metric, 'critical_vulnerabilities');
  assert.equal(dashboard.recommendations[0].severity, 'high');

  const degraded = buildDashboard([
    ...sampleData,
    { id: 'new', metric: 'critical_vulnerabilities', value: 20, businessUnit: 'Enterprise', timestamp: '2026-08-06T12:00:00Z' },
  ]);
  assert.equal(degraded.targetsMet, 2);
  assert.equal(degraded.recommendations[0].metric, 'critical_vulnerabilities');
  assert.equal(degraded.recommendations[0].severity, 'high');
});
