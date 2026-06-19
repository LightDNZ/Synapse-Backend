import { EnvironmentalAgent } from './environmental.agent';
import { FinancialAgent } from './financial.agent';
import { LogisticsAgent } from './logistics.agent';
import { RegulatoryAgent } from './regulatory.agent';
import { ReputationalAgent } from './reputational.agent';

export function createAgents() {
  return [
    new EnvironmentalAgent(),
    new FinancialAgent(),
    new RegulatoryAgent(),
    new LogisticsAgent(),
    new ReputationalAgent()
  ];
}