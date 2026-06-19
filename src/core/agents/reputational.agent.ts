import { AgentTypes } from '../../models/simulation.model';
import { BaseOllamaAgent } from './base-ollama.agent';

export class ReputationalAgent extends BaseOllamaAgent {
  constructor() {
    super(AgentTypes.REPUTATIONAL);
  }
}