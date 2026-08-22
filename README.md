# Sentinel KPIs

A portfolio-grade security analytics dashboard that turns operational control measurements into a normalized posture score and prioritized remediation queue.

[**View the live interactive demo**](https://wats3082.github.io/System-security-kpi/)

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6)
![React](https://img.shields.io/badge/React-18-61dafb)
![Node](https://img.shields.io/badge/Node-20-5fa04e)
![AWS](https://img.shields.io/badge/AWS-CDK-ff9900)

## What it demonstrates

- **Validated KPI ingestion:** strict metric allow-list, domain bounds, ISO timestamp checks, body-size limits, and field-level `422` errors.
- **Security analytics:** target-normalized scoring across unlike units, trend generation, target compliance, and severity-ranked recommendations.
- **Decision-focused UX:** responsive posture overview, six-week trend visualization, target variance, data freshness, and an actionable risk queue.
- **Resilient demo:** realistic six-week seed data keeps the dashboard useful when the API is offline, with an explicit demo-state banner.
- **Cloud-ready design:** AWS CDK foundation for API Gateway, Lambda, DynamoDB, and Cognito plus secure Terraform defaults.

## Quick start

Requires Node.js 20+.

```bash
# Terminal 1
cd backend
npm install
npm run dev

# Terminal 2
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to `http://localhost:3000`.

The GitHub Pages build is intentionally read-only: it uses the labeled demo dataset and makes no backend requests. Pushes to `main` deploy `frontend/dist` through `.github/workflows/pages.yml` with the repository-specific Vite asset base.

```bash
# API tests and production builds
cd backend && npm test && npm run build
cd ../frontend && npm run build
```

## API

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/health` | Service and record-count health |
| `GET` | `/api/kpis?metric=...` | Retrieve observations, optionally by metric |
| `POST` | `/api/kpis` | Validate and ingest an observation |
| `GET` | `/api/dashboard` | Calculate posture, trends, and recommendations |

Example ingestion:

```bash
curl -X POST http://localhost:3000/api/kpis \
  -H "Content-Type: application/json" \
  -d '{"metric":"critical_vulnerabilities","value":4,"businessUnit":"Enterprise","timestamp":"2026-08-05T12:00:00Z"}'
```

Supported metrics are patch compliance, MFA coverage, critical vulnerabilities, mean time to remediate, and phishing failure rate.

## Scoring model

Each latest metric is normalized against its target:

```text
higher-is-better = min(100, value / target * 100)
lower-is-better  = min(100, target / value * 100)
```

The posture score is the mean of current normalized scores. Failed targets are sorted by score, and scores below 70 become high-severity recommendations. This makes distinct units comparable while preserving their raw values and targets in the UI.

## Architecture

```text
React/Vite dashboard
        |
        | /api (Vite proxy in development)
        v
Express/TypeScript API
        |
        +-- validation and normalization
        +-- posture/trend/risk calculation
        +-- in-memory demo repository

Production path: API Gateway -> Lambda -> DynamoDB
                 Cognito for authenticated access
```

| Directory | Responsibility |
|---|---|
| `frontend/` | Dashboard, visualization, ingest form, offline demo state |
| `backend/` | API, validation, analytics engine, sample data, tests |
| `infra/cdk/` | Serverless AWS foundation |
| `infra/main.tf` | Alternative secure-by-default Terraform scaffold |

The in-memory repository intentionally keeps local setup zero-dependency. A production implementation would replace it with DynamoDB conditional writes, retain immutable observations and score provenance, and publish threshold transitions to EventBridge.

## Interview talking points

- **Decision:** Normalize every KPI to a 0-100 target score before aggregation. **Tradeoff:** easy executive comparison, but equal weighting is a simplification; production weights should reflect control criticality.
- **Decision:** Return the recalculated dashboard with successful ingestion. **Tradeoff:** excellent read-after-write UX at demo scale; at high volume, asynchronous materialized views would reduce write latency.
- **Decision:** Keep a clearly labeled client-side demo snapshot. **Capability:** the project remains explorable without cloud credentials while never disguising stale data as live.
- **Measurable behavior:** five metric types, six weekly trend points, percentage range enforcement, future-date rejection, three posture bands, and ranked high/medium recommendations.
- **Scaling path:** schema-versioned events, idempotency keys, DynamoDB streams, weighted business-unit rollups, Cognito authorization, CloudWatch SLOs, and EventBridge/SNS alerts.

## Infrastructure

The CDK stack provisions API Gateway, Lambda, DynamoDB, and Cognito:

```bash
cd infra/cdk
npm install
npm run build
npm run synth
```

For Terraform, provide the sensitive database value through `TF_VAR_database_password`; do not commit secrets.
