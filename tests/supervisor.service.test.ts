import { describe, expect, it } from 'vitest';

import { SupervisorService } from '../src/core/supervisor/supervisor.service';
import { AgentTypes } from '../src/models/simulation.model';

describe('SupervisorService fallback aggregation', () => {
  it('produces a deterministic fallback response when supervisor output is invalid', async () => {
    const supervisor = new SupervisorService({
      chat: async () => 'this is not valid json'
    } as never);

    const analyses = {
      ENVIRONMENTAL: {
        summary: 'Environmental risk is moderate.',
        risks: ['water stress'],
        opportunities: ['efficiency gains'],
        score: 70,
        confidence: 0.9,
        evidence: ['water usage']
      },
      FINANCIAL: {
        summary: 'Financial outlook is stable.',
        risks: ['FX exposure'],
        opportunities: ['export upside'],
        score: 65,
        confidence: 0.85,
        evidence: ['margin expansion']
      },
      REGULATORY: {
        summary: 'Regulatory compliance is acceptable.',
        risks: ['new requirements'],
        opportunities: ['certification gains'],
        score: 60,
        confidence: 0.8,
        evidence: ['license review']
      },
      LOGISTICS: {
        summary: 'Logistics is manageable.',
        risks: ['transport delays'],
        opportunities: ['route optimization'],
        score: 75,
        confidence: 0.82,
        evidence: ['carrier coverage']
      },
      REPUTATIONAL: {
        summary: 'Reputation remains positive.',
        risks: ['media scrutiny'],
        opportunities: ['ESG leadership'],
        score: 80,
        confidence: 0.88,
        evidence: ['investor sentiment']
      },
      SUPERVISOR: {
        summary: 'Supervisor input is not used here.',
        risks: [],
        opportunities: [],
        score: 0,
        confidence: 0,
        evidence: []
      }
    };

    const result = await supervisor.supervise(analyses as never);

    expect(result.summary.length).toBeGreaterThan(0);
    expect(result.esgScore).toBeGreaterThanOrEqual(0);
    expect(result.esgScore).toBeLessThanOrEqual(100);
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.confidence).toBeCloseTo(0.35, 2);
  });
});