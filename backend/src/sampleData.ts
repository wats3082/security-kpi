import { KpiRecord, MetricName } from './analytics';

const snapshots: Array<[string, number[]]> = [
  ['2026-07-01', [88, 91, 18, 24, 9.2]],
  ['2026-07-08', [90, 93, 15, 21, 8.1]],
  ['2026-07-15', [92, 94, 12, 19, 7.4]],
  ['2026-07-22', [93, 96, 9, 17, 6.2]],
  ['2026-07-29', [96, 97, 7, 15, 4.8]],
  ['2026-08-05', [94, 99, 12, 16, 3.9]],
];
const metrics: MetricName[] = [
  'patch_compliance',
  'mfa_coverage',
  'critical_vulnerabilities',
  'mean_time_to_remediate',
  'phishing_failure_rate',
];

export const sampleData: KpiRecord[] = snapshots.flatMap(([date, values], dateIndex) =>
  metrics.map((metric, metricIndex) => ({
    id: `demo-${dateIndex}-${metricIndex}`,
    metric,
    value: values[metricIndex],
    businessUnit: 'Enterprise',
    timestamp: `${date}T12:00:00.000Z`,
  })),
);
