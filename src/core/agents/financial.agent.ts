import { AgentTypes } from '../../models/simulation.model';
import { BaseOllamaAgent } from './base-ollama.agent';

export class FinancialAgent extends BaseOllamaAgent {
  constructor() {
    super(AgentTypes.FINANCIAL);
  }
}