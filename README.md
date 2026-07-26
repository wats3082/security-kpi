# security-kpi

React/Vite frontend with the shared portfolio-style layout and AWS serverless backend architecture.

## MVP scope

- KPI ingest endpoint
- KPI trend and summary dashboard endpoints
- Alert rules and alert event retrieval

## Repository layout

```text
frontend/      React + Vite client
backend/       API implementation
infra/cdk/     AWS CDK (API Gateway + Lambda + DynamoDB + Cognito)
infra/main.tf  Existing Terraform scaffold (optional path)
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

## CDK infrastructure

```bash
cd infra/cdk
npm install
npm run bootstrap
npm run deploy
```

## Planned API routes

- `POST /api/kpis`
- `GET /api/kpis`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/trends`
- `POST /api/alerts/rules`
- `GET /api/alerts/events`
