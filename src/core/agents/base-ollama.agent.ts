import { OllamaService } from '../services/ollama.service';
import { agentPrompts } from '../../prompts/agent-prompts';
import { AgentAnalysis, AgentType, ScenarioInput } from '../../models/simulation.model';
import { SimulationAgent } from './agent.interface';
import { tryParseJsonObject } from '../../utils/ollama-json';

export abstract class BaseOllamaAgent implements SimulationAgent {
  constructor(
    public readonly type: AgentType,
    protected readonly ollamaService: OllamaService = new OllamaService()
  ) {}

  async execute(scenario: ScenarioInput): Promise<AgentAnalysis> {
    const content = await this.ollamaService.chat({
      messages: [
        { role: 'system', content: agentPrompts[this.type] },
        { role: 'user', content: JSON.stringify(scenario) }
      ]
    });

    return this.parseAnalysis(content);
  }

  protected parseAnalysis(content: string): AgentAnalysis {
    const parsed = tryParseJsonObject<Partial<AgentAnalysis>>(content);

    if (!parsed) {
      const fallbackSummary = content.trim().slice(0, 500);

      return {
        summary: fallbackSummary,
        risks: fallbackSummary ? [fallbackSummary] : [],
        opportunities: [],
        score: 50,
        confidence: 0.3,
        evidence: fallbackSummary ? [fallbackSummary] : []
      };
    }

    return {
      summary: String(parsed.summary ?? ''),
      risks: Array.isArray(parsed.risks) ? parsed.risks.map(String) : [],
      opportunities: Array.isArray(parsed.opportunities) ? parsed.opportunities.map(String) : [],
      score: Number(parsed.score ?? 50),
      confidence: Number(parsed.confidence ?? 0.7),
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence.map(String) : []
    };
  }
}