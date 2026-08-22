export const METRICS = {
  patch_compliance: { label: 'Patch compliance', unit: '%', target: 95, direction: 'higher' },
  mfa_coverage: { label: 'MFA coverage', unit: '%', target: 98, direction: 'higher' },
  critical_vulnerabilities: { label: 'Critical vulnerabilities', unit: 'count', target: 5, direction: 'lower' },
  mean_time_to_remediate: { label: 'Mean time to remediate', unit: 'days', target: 14, direction: 'lower' },
  phishing_failure_rate: { label: 'Phishing failure rate', unit: '%', target: 5, direction: 'lower' },
} as const;

export type MetricName = keyof typeof METRICS;
export type KpiRecord = {
  id: string;
  metric: MetricName;
  value: number;
  businessUnit: string;
  timestamp: string;
};

export type ValidationResult =
  | { ok: true; value: Omit<KpiRecord, 'id'> }
  | { ok: false; errors: Record<string, string> };

export function validateRecord(input: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input || typeof input !== 'object') return { ok: false, errors: { body: 'A JSON object is required.' } };

  const body = input as Record<string, unknown>;
  const metric = typeof body.metric === 'string' ? body.metric : '';
  const value = typeof body.value === 'number' ? body.value : Number.NaN;
  const businessUnit = typeof body.businessUnit === 'string' ? body.businessUnit.trim() : '';
  const timestamp = typeof body.timestamp === 'string' ? body.timestamp : '';

  if (!(metric in METRICS)) errors.metric = `Use one of: ${Object.keys(METRICS).join(', ')}.`;
  if (!Number.isFinite(value) || value < 0) errors.value = 'Value must be a non-negative number.';
  if ((metric === 'patch_compliance' || metric === 'mfa_coverage' || metric === 'phishing_failure_rate') && value > 100) {
    errors.value = 'Percentage metrics cannot exceed 100.';
  }
  if (!businessUnit || businessUnit.length > 80) errors.businessUnit = 'Business unit must be 1-80 characters.';
  if (!timestamp || Number.isNaN(Date.parse(timestamp))) errors.timestamp = 'Timestamp must be a valid ISO date.';
  else if (new Date(timestamp).getTime() > Date.now() + 60_000) errors.timestamp = 'Timestamp cannot be in the future.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { metric: metric as MetricName, value, businessUnit, timestamp: new Date(timestamp).toISOString() },
  };
}

function score(metric: MetricName, value: number) {
  const def = METRICS[metric];
  const ratio = def.direction === 'higher' ? value / def.target : def.target / Math.max(value, 0.01);
  return Math.round(Math.min(100, Math.max(0, ratio * 100)));
}

export function buildDashboard(records: KpiRecord[]) {
  const current = Object.keys(METRICS).map((metric) => {
    const values = records
      .filter((record) => record.metric === metric)
      .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
    const latest = values[values.length - 1];
    const previous = values[values.length - 2];
    const def = METRICS[metric as MetricName];
    const value = latest?.value ?? 0;
    const delta = previous ? Number((value - previous.value).toFixed(1)) : 0;
    const onTarget = def.direction === 'higher' ? value >= def.target : value <= def.target;
    return { metric, ...def, value, delta, score: score(metric as MetricName, value), onTarget };
  });

  const postureScore = Math.round(current.reduce((sum, item) => sum + item.score, 0) / current.length);
  const atRisk = current.filter((item) => !item.onTarget).sort((a, b) => a.score - b.score);
  const recommendations = atRisk.slice(0, 3).map((item) => ({
    metric: item.metric,
    severity: item.score < 70 ? 'high' : 'medium',
    title: `${item.label} is outside target`,
    action: item.direction === 'higher'
      ? `Close the ${Number((item.target - item.value).toFixed(1))}${item.unit} gap to the ${item.target}${item.unit} target.`
      : `Reduce by ${Number((item.value - item.target).toFixed(1))} ${item.unit} to meet the ${item.target} ${item.unit} threshold.`,
  }));

  const trend = [...new Set(records.map((record) => record.timestamp.slice(0, 10)))]
    .sort()
    .map((date) => {
      const daily = records.filter((record) => record.timestamp.startsWith(date));
      const scores = daily.map((record) => score(record.metric, record.value));
      return { date, score: Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) };
    });

  return {
    generatedAt: new Date().toISOString(),
    postureScore,
    status: postureScore >= 90 ? 'strong' : postureScore >= 75 ? 'watch' : 'at-risk',
    targetsMet: current.length - atRisk.length,
    totalMetrics: current.length,
    current,
    trend,
    recommendations,
  };
}
