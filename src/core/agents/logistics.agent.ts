import { AgentTypes } from '../../models/simulation.model';
import { BaseOllamaAgent } from './base-ollama.agent';

export class LogisticsAgent extends BaseOllamaAgent {
  constructor() {
    super(AgentTypes.LOGISTICS);
  }
}