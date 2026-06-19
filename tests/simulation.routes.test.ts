import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createSimulationMock: vi.fn(),
  executeSimulationMock: vi.fn(),
  getHistoryMock: vi.fn(),
  getSimulationExecutionsMock: vi.fn(),
  getSimulationOwnerIdMock: vi.fn(),
  getResultBySimulationMock: vi.fn(),
  getLogsBySimulationMock: vi.fn(),
  getExperimentRunsMock: vi.fn()
}));

vi.mock('../src/config/container', () => ({
  authService: {},
  simulationOrchestratorService: {
    createSimulation: mocks.createSimulationMock,
    executeSimulation: mocks.executeSimulationMock,
    getHistory: mocks.getHistoryMock,
    getSimulationExecutions: mocks.getSimulationExecutionsMock
  },
  simulationRepository: {
    getSimulationOwnerId: mocks.getSimulationOwnerIdMock,
    getResultBySimulation: mocks.getResultBySimulationMock,
    getLogsBySimulation: mocks.getLogsBySimulationMock,
    getExperimentRunsBySimulation: mocks.getExperimentRunsMock
  }
}));

import { createApp } from '../src/app';

const authHeader = {
  Authorization: `Bearer ${jwt.sign({ sub: 'user-1', email: 'alice@example.com', role: 'OPERATOR' }, process.env.JWT_SECRET as string)}`
};

const simulationId = '550e8400-e29b-41d4-a716-446655440000';

describe('Simulation routes', () => {
  beforeEach(() => {
    mocks.createSimulationMock.mockReset();
    mocks.executeSimulationMock.mockReset();
    mocks.getHistoryMock.mockReset();
    mocks.getSimulationExecutionsMock.mockReset();
    mocks.getSimulationOwnerIdMock.mockReset();
    mocks.getResultBySimulationMock.mockReset();
    mocks.getLogsBySimulationMock.mockReset();
    mocks.getExperimentRunsMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests', async () => {
    const response = await request(createApp()).get('/api/simulations');

    expect(response.status).toBe(401);
  });

  it('creates a simulation for the authenticated user', async () => {
    mocks.createSimulationMock.mockResolvedValue({
      id: simulationId,
      title: 'Cenário ESG',
      description: 'Teste',
      status: 'DRAFT',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      scenario: {
        sector: 'Agronegocio',
        region: 'Centro-Oeste',
        description: 'Descrição suficientemente longa',
        assumptions: [],
        constraints: [],
        metadata: {}
      }
    });

    const response = await request(createApp())
      .post('/api/simulations')
      .set(authHeader)
      .send({
        title: 'Cenário ESG',
        description: 'Teste',
        scenario: {
          sector: 'Agronegocio',
          region: 'Centro-Oeste',
          description: 'Descrição suficientemente longa',
          assumptions: [],
          constraints: [],
          metadata: {}
        }
      });

    expect(response.status).toBe(201);
    expect(response.body.id).toBe(simulationId);
    expect(mocks.createSimulationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        title: 'Cenário ESG'
      })
    );
  });

  it('returns paginated simulation history', async () => {
    mocks.getHistoryMock.mockResolvedValue({
      items: [
        {
          id: simulationId,
          title: 'Cenário ESG',
          description: 'Teste',
          status: 'DRAFT',
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
          scenario: null
        }
      ],
      total: 1
    });

    const response = await request(createApp())
      .get('/api/simulations?page=2&limit=5')
      .set(authHeader);

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(1);
    expect(mocks.getHistoryMock).toHaveBeenCalledWith('user-1', 2, 5);
  });

  it('returns the simulation result when the authenticated user owns it', async () => {
    mocks.getSimulationOwnerIdMock.mockResolvedValue('user-1');
    mocks.getResultBySimulationMock.mockResolvedValue({
      simulationId,
      summary: 'Resumo final',
      esgScore: 82,
      environmentalRisk: 'moderado',
      financialRisk: 'baixo',
      regulatoryRisk: 'baixo',
      reputationRisk: 'baixo',
      recommendations: ['Ação 1'],
      confidence: 0.93,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z')
    });

    const response = await request(createApp())
      .get(`/api/simulations/${simulationId}/result`)
      .set(authHeader);

    expect(response.status).toBe(200);
    expect(response.body.esgScore).toBe(82);
    expect(mocks.getSimulationOwnerIdMock).toHaveBeenCalledWith(simulationId);
  });

  it('returns simulation logs with filter support', async () => {
    mocks.getSimulationOwnerIdMock.mockResolvedValue('user-1');
    mocks.getLogsBySimulationMock.mockResolvedValue({
      items: [
        {
          id: 'log-1',
          simulationId,
          userId: 'user-1',
          level: 'ERROR',
          message: 'Simulation execution failed',
          context: null,
          createdAt: new Date('2026-01-01T00:00:00.000Z')
        }
      ],
      total: 1
    });

    const response = await request(createApp())
      .get(`/api/simulations/${simulationId}/logs?page=1&limit=10&level=ERROR`)
      .set(authHeader);

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(1);
    expect(mocks.getLogsBySimulationMock).toHaveBeenCalledWith({
      simulationId,
      page: 1,
      limit: 10,
      level: 'ERROR'
    });
  });

  it('returns experiment runs for the authenticated user', async () => {
    mocks.getSimulationOwnerIdMock.mockResolvedValue('user-1');
    mocks.getExperimentRunsMock.mockResolvedValue([
      {
        id: 'run-1',
        simulationId,
        userId: 'user-1',
        model: 'qwen3.5:9b',
        promptVersion: 'v1',
        status: 'COMPLETED',
        scenarioSnapshot: {
          sector: 'Agronegocio',
          region: 'Centro-Oeste',
          description: 'Descrição suficientemente longa'
        },
        agentOutputs: {
          ENVIRONMENTAL: { score: 70 }
        },
        supervisorOutput: {
          summary: 'Resumo final',
          esgScore: 82,
          environmentalRisk: 'moderado',
          financialRisk: 'baixo',
          regulatoryRisk: 'baixo',
          reputationRisk: 'baixo',
          recommendations: ['Ação 1'],
          confidence: 0.93
        },
        metrics: {
          agentCount: 5,
          esgScore: 82,
          confidence: 0.93
        },
        errorMessage: null,
        startedAt: new Date('2026-01-01T00:00:00.000Z'),
        finishedAt: new Date('2026-01-01T00:01:00.000Z'),
        durationMs: 60000,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:01:00.000Z')
      }
    ]);

    const response = await request(createApp())
      .get(`/api/simulations/${simulationId}/experiment-runs`)
      .set(authHeader);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(mocks.getExperimentRunsMock).toHaveBeenCalledWith(simulationId);
  });
});