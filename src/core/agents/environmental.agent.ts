import { AgentTypes } from '../../models/simulation.model';
import { BaseOllamaAgent } from './base-ollama.agent';

export class EnvironmentalAgent extends BaseOllamaAgent {
  constructor() {
    super(AgentTypes.ENVIRONMENTAL);
  }
}