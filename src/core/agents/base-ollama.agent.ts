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

  private normalizeString(value: unknown): string {
    if (value == null) return '';

    if (typeof value === 'string') return value;

    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }

    if (typeof value === 'object') {
      if ('text' in (value as Record<string, unknown>)) {
        return this.normalizeString((value as Record<string, unknown>).text);
      }

      return JSON.stringify(value);
    }

    return String(value);
  }

  private normalizeStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];

    return value.map(item => this.normalizeString(item));
  }

  private normalizeScore(value: unknown, fallback: number): number {
    const score = Number(value);

    if (Number.isNaN(score)) return fallback;

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  private normalizeConfidence(value: unknown): number {
    const confidence = Number(value);

    if (Number.isNaN(confidence)) return 0.3;

    if (confidence <= 1) {
      return Math.max(0, Math.min(1, confidence));
    }

    return Math.max(0, Math.min(1, confidence / 100));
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
      summary: this.normalizeString(parsed.summary),
      risks: this.normalizeStringArray(parsed.risks),
      opportunities: this.normalizeStringArray(parsed.opportunities),
      score: this.normalizeScore(parsed.score, 50),
      confidence: this.normalizeConfidence(parsed.confidence),
      evidence: this.normalizeStringArray(parsed.evidence)
    };
  }
}