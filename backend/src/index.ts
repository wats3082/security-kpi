import express from 'express';
import { randomUUID } from 'node:crypto';
import { buildDashboard, KpiRecord, validateRecord } from './analytics';
import { sampleData } from './sampleData';

const app = express();
const port = Number(process.env.PORT) || 3000;
const records: KpiRecord[] = [...sampleData];

app.use(express.json({ limit: '32kb' }));
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || 'http://localhost:5173');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (_req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/health', (_req, res) => res.json({ status: 'ok', records: records.length }));
app.get('/api/kpis', (req, res) => {
  const metric = typeof req.query.metric === 'string' ? req.query.metric : undefined;
  const filtered = metric ? records.filter((record) => record.metric === metric) : records;
  res.json({ data: filtered, count: filtered.length });
});
app.post('/api/kpis', (req, res) => {
  const result = validateRecord(req.body);
  if (!result.ok) return res.status(422).json({ error: 'Validation failed', fields: result.errors });
  const record = { id: randomUUID(), ...result.value };
  records.push(record);
  return res.status(201).json({ data: record, dashboard: buildDashboard(records) });
});
app.get('/api/dashboard', (_req, res) => res.json({ data: buildDashboard(records) }));
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof SyntaxError) return res.status(400).json({ error: 'Malformed JSON body' });
  console.error(error);
  return res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  app.listen(port, () => console.log(`Security KPI API listening on http://localhost:${port}`));
}

export { app };
