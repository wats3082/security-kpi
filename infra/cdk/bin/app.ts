#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { SecurityKpiStack } from '../lib/security-kpi-stack';

const app = new App();

new SecurityKpiStack(app, 'SecurityKpiStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
});
