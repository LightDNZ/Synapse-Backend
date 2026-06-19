import { OllamaService } from '../services/ollama.service';
import { agentPrompts } from '../../prompts/agent-prompts';
import { AgentAnalysis, AgentType, SupervisorResult } from '../../models/simulation.model';
import { tryParseJsonObject } from '../../utils/ollama-json';

function normalizeString(value: unknown): string {
  if (value == null) return '';

  if (typeof value === 'string') return value;

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (typeof value === 'object') {
    if ('text' in (value as Record<string, unknown>)) {
      return normalizeString((value as Record<string, unknown>).text);
    }

    return JSON.stringify(value);
  }

  return String(value);
}

function compactText(value: unknown): string {
  return normalizeString(value).replace(/\s+/g, ' ').trim();
}

function compactSentences(value: unknown): string {
  const text = compactText(value);

  if (!text) return '';

  return text
    .split(/(?<=[.!?])\s+/)
    .map(sentence => sentence.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(' ');
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const items = value.map(item => compactText(item)).filter(Boolean);

  return [...new Set(items)];
}

function normalizeScore(value: unknown, fallback: number): number {
  const score = Number(value);

  if (Number.isNaN(score)) return fallback;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function normalizeConfidence(value: unknown): number {
  const confidence = Number(value);

  if (Number.isNaN(confidence)) return 0.35;

  if (confidence <= 1) {
    return Math.max(0, Math.min(1, confidence));
  }

  return Math.max(0, Math.min(1, confidence / 100));
}

function buildFallbackResult(
  analyses: Record<AgentType, AgentAnalysis>
): SupervisorResult {
  const summaries = Object.values(analyses)
    .map(a => a.summary)
    .filter(Boolean);

  const averageScore = Math.round(
    Object.values(analyses).reduce((sum, a) => sum + a.score, 0) /
    Math.max(Object.keys(analyses).length, 1)
  );

  return {
    summary:
      summaries.length > 0
        ? compactSentences(summaries.join(' '))
        : 'No supervised output was produced.',

    esgScore: averageScore,

    environmentalRisk:
      compactText(
        analyses.ENVIRONMENTAL?.risks[0] ?? analyses.ENVIRONMENTAL?.summary ?? ''
      ),

    financialRisk:
      compactText(
        analyses.FINANCIAL?.risks[0] ?? analyses.FINANCIAL?.summary ?? ''
      ),

    regulatoryRisk:
      compactText(
        analyses.REGULATORY?.risks[0] ?? analyses.REGULATORY?.summary ?? ''
      ),

    reputationRisk:
      compactText(
        analyses.REPUTATIONAL?.risks[0] ?? analyses.REPUTATIONAL?.summary ?? ''
      ),

    recommendations: [
      'Review agent-level findings and align mitigation actions.',
      'Validate the scenario assumptions before operational rollout.',
      'Implement continuous ESG monitoring throughout the project lifecycle.'
    ],

    confidence: 0.35
  };
}

export class SupervisorService {
  constructor(
    private readonly ollamaService: OllamaService = new OllamaService()
  ) { }

  async supervise(
    analyses: Record<AgentType, AgentAnalysis>
  ): Promise<SupervisorResult> {

    const averageScore = Math.round(
      Object.values(analyses)
        .reduce((sum, analysis) => sum + analysis.score, 0) /
      Math.max(Object.keys(analyses).length, 1)
    );

    const averageConfidence = Math.round(
      Object.values(analyses)
        .reduce((sum, analysis) => sum + analysis.confidence, 0) /
      Math.max(Object.keys(analyses).length, 1)
    );

    const content = await this.ollamaService.chat({
      messages: [
        {
          role: 'system',
          content: agentPrompts.SUPERVISOR
        },
        {
          role: 'user',
          content: JSON.stringify(
            {
              averageScore,
              averageConfidence,
              analyses
            },
            null,
            2
          )
        }
      ]
    });

    const parsed =
      tryParseJsonObject<Partial<SupervisorResult>>(content);

    if (!parsed) {
      return buildFallbackResult(analyses);
    }

    return {
      summary: compactSentences(parsed.summary),

      esgScore: normalizeScore(
        parsed.esgScore,
        averageScore
      ),

      environmentalRisk: compactText(
        parsed.environmentalRisk
      ),

      financialRisk: compactText(
        parsed.financialRisk
      ),

      regulatoryRisk: compactText(
        parsed.regulatoryRisk
      ),

      reputationRisk: compactText(
        parsed.reputationRisk
      ),

      recommendations:
        normalizeStringArray(parsed.recommendations).length > 0
          ? normalizeStringArray(parsed.recommendations)
          : [
            'Engage stakeholders early and document the consultation process.',
            'Strengthen environmental mitigation and monitoring measures.',
            'Review compliance, licensing and compensation plans before execution.'
          ],
      confidence:
        parsed.confidence !== undefined
          ? normalizeConfidence(parsed.confidence)
          : averageConfidence
    };
  }
}