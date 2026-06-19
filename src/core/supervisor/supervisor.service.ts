import { OllamaService } from '../services/ollama.service';
import { agentPrompts } from '../../prompts/agent-prompts';
import { AgentAnalysis, AgentType, SupervisorResult } from '../../models/simulation.model';
import { tryParseJsonObject } from '../../utils/ollama-json';

function buildFallbackResult(analyses: Record<AgentType, AgentAnalysis>): SupervisorResult {
  const agentSummaries = Object.values(analyses).map(analysis => analysis.summary).filter(Boolean);
  const averageScore = Math.round(
    Object.values(analyses).reduce((sum, analysis) => sum + Number(analysis.score ?? 0), 0) /
      Math.max(Object.keys(analyses).length, 1)
  );

  return {
    summary: agentSummaries.length > 0 ? agentSummaries.join(' ') : 'No supervised output was produced.',
    esgScore: Math.max(0, Math.min(100, averageScore || 50)),
    environmentalRisk: analyses.ENVIRONMENTAL?.summary ?? '',
    financialRisk: analyses.FINANCIAL?.summary ?? '',
    regulatoryRisk: analyses.REGULATORY?.summary ?? '',
    reputationRisk: analyses.REPUTATIONAL?.summary ?? '',
    recommendations: [
      'Review agent-level findings and align mitigation actions.',
      'Validate the scenario assumptions before operational rollout.'
    ],
    confidence: 0.35
  };
}

export class SupervisorService {
  constructor(private readonly ollamaService: OllamaService = new OllamaService()) {}

  async supervise(analyses: Record<AgentType, AgentAnalysis>): Promise<SupervisorResult> {
    const content = await this.ollamaService.chat({
      messages: [
        { role: 'system', content: agentPrompts.SUPERVISOR },
        { role: 'user', content: JSON.stringify(analyses) }
      ]
    });

    const parsed = tryParseJsonObject<Partial<SupervisorResult>>(content);

    if (!parsed) {
      return buildFallbackResult(analyses);
    }

    return {
      summary: String(parsed.summary ?? ''),
      esgScore: Number(parsed.esgScore ?? 0),
      environmentalRisk: String(parsed.environmentalRisk ?? ''),
      financialRisk: String(parsed.financialRisk ?? ''),
      regulatoryRisk: String(parsed.regulatoryRisk ?? ''),
      reputationRisk: String(parsed.reputationRisk ?? ''),
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations.map(String) : [],
      confidence: Number(parsed.confidence ?? 0.7)
    };
  }
}