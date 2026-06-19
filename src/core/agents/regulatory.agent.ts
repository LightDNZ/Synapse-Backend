import { AgentTypes } from '../../models/simulation.model';
import { BaseOllamaAgent } from './base-ollama.agent';

export class RegulatoryAgent extends BaseOllamaAgent {
  constructor() {
    super(AgentTypes.REGULATORY);
  }
}