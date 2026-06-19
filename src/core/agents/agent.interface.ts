import { AgentAnalysis, AgentType, ScenarioInput } from '../../models/simulation.model';

export interface SimulationAgent {
  type: AgentType;
  execute(scenario: ScenarioInput): Promise<AgentAnalysis>;
}