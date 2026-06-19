import { describe, expect, it } from 'vitest';

import { BaseOllamaAgent } from '../src/core/agents/base-ollama.agent';
import { AgentTypes } from '../src/models/simulation.model';

class TestAgent extends BaseOllamaAgent {
  constructor() {
    super(AgentTypes.ENVIRONMENTAL, {
      chat: async () => 'plain text response without json'
    } as never);
  }

  parse(content: string) {
    return this.parseAnalysis(content);
  }
}

describe('BaseOllamaAgent fallback parsing', () => {
  it('returns a safe fallback when the model output is not valid JSON', () => {
    const agent = new TestAgent();
    const result = agent.parse('plain text response without json');

    expect(result.summary).toContain('plain text response without json');
    expect(result.risks).toHaveLength(1);
    expect(result.opportunities).toHaveLength(0);
    expect(result.score).toBe(50);
    expect(result.confidence).toBe(0.3);
  });
});