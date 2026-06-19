import { prismaClient } from '../database/prisma/client';
import { SimulationRepository } from '../core/repositories/simulation.repository';
import { AgentExecutionStatus, AgentType, ExperimentRun, ExperimentRunStatus, LogEntry, LogLevel, SimulationCreateInput, SimulationStatus, SimulationSummary, SupervisorResult } from '../models/simulation.model';

function mapSimulation(record: {
  id: string;
  title: string;
  description: string | null;
  status: SimulationStatus;
  scenario?: { input: unknown } | null;
  createdAt: Date;
  updatedAt: Date;
}): SimulationSummary {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    status: record.status,
    scenario: (record.scenario?.input as SimulationCreateInput['scenario'] | null) ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

type PrismaLogRecord = {
  id: string;
  simulationId: string | null;
  userId: string | null;
  level: LogLevel;
  message: string;
  context: unknown;
  createdAt: Date;
};

export class PrismaSimulationRepository implements SimulationRepository {
  async createDraft(input: SimulationCreateInput): Promise<SimulationSummary> {
    const simulation = await prismaClient.simulation.create({
      data: {
        userId: input.userId,
        title: input.title,
        description: input.description,
        status: 'DRAFT',
        scenario: {
          create: {
            sector: input.scenario.sector,
            region: input.scenario.region,
            input: input.scenario as any,
            ...(input.scenario.metadata !== undefined
              ? { metadata: input.scenario.metadata as any }
              : {})
          }
        }
      },
      include: {
        scenario: true
      }
    });

    return mapSimulation(simulation);
  }

  async findById(id: string): Promise<SimulationSummary | null> {
    const simulation = await prismaClient.simulation.findUnique({
      where: { id },
      include: { scenario: true }
    });

    return simulation ? mapSimulation(simulation) : null;
  }

  async listByUser(input: {
    userId: string;
    page: number;
    limit: number;
  }): Promise<{
    items: SimulationSummary[];
    total: number;
  }> {
    const [total, simulations] = await Promise.all([
      prismaClient.simulation.count({ where: { userId: input.userId } }),
      prismaClient.simulation.findMany({
        where: { userId: input.userId },
        include: { scenario: true },
        orderBy: { createdAt: 'desc' },
        skip: (input.page - 1) * input.limit,
        take: input.limit
      })
    ]);

    return {
      items: simulations.map(mapSimulation),
      total
    };
  }

  async markProcessing(id: string): Promise<void> {
    await prismaClient.simulation.update({
      where: { id },
      data: { status: 'PROCESSING' }
    });
  }

  async markCompleted(id: string): Promise<void> {
    await prismaClient.simulation.update({
      where: { id },
      data: { status: 'COMPLETED' }
    });
  }

  async markFailed(id: string): Promise<void> {
    await prismaClient.simulation.update({
      where: { id },
      data: { status: 'FAILED' }
    });
  }

  async createAgentExecution(input: {
    simulationId: string;
    agentType: AgentType;
    model: string;
    promptVersion?: string;
    inputPayload: unknown;
    timeoutMs?: number;
  }): Promise<{ id: string }> {
    const execution = await prismaClient.agentExecution.create({
      data: {
        simulationId: input.simulationId,
        agentType: input.agentType,
        status: 'RUNNING',
        model: input.model,
        promptVersion: input.promptVersion,
        inputPayload: input.inputPayload as any,
        timeoutMs: input.timeoutMs,
        startedAt: new Date()
      }
    });

    return { id: execution.id };
  }

  async updateAgentExecution(input: {
    id: string;
    status: AgentExecutionStatus;
    outputPayload?: unknown;
    errorMessage?: string;
    startedAt?: Date;
    finishedAt?: Date;
    durationMs?: number;
  }): Promise<void> {
    await prismaClient.agentExecution.update({
      where: { id: input.id },
      data: {
        status: input.status,
        outputPayload: input.outputPayload as any,
        errorMessage: input.errorMessage,
        startedAt: input.startedAt,
        finishedAt: input.finishedAt,
        durationMs: input.durationMs
      }
    });
  }

  async saveAgentResponse(input: {
    simulationId: string;
    agentExecutionId: string;
    agentType: AgentType;
    content: import('../models/simulation.model').AgentAnalysis;
    tokensUsed?: number;
    latencyMs?: number;
  }): Promise<void> {
    await prismaClient.agentResponse.create({
      data: {
        simulationId: input.simulationId,
        agentExecutionId: input.agentExecutionId,
        agentType: input.agentType,
        content: input.content as any,
        tokensUsed: input.tokensUsed,
        latencyMs: input.latencyMs
      }
    });
  }

  async saveResult(input: { simulationId: string; result: SupervisorResult }): Promise<void> {
    await prismaClient.simulationResult.upsert({
      where: { simulationId: input.simulationId },
      update: {
        summary: input.result.summary,
        esgScore: input.result.esgScore,
        environmentalRisk: input.result.environmentalRisk,
        financialRisk: input.result.financialRisk,
        regulatoryRisk: input.result.regulatoryRisk,
        reputationRisk: input.result.reputationRisk,
        recommendations: input.result.recommendations as any,
        confidence: input.result.confidence,
        supervisorResponse: input.result as any
      },
      create: {
        simulationId: input.simulationId,
        summary: input.result.summary,
        esgScore: input.result.esgScore,
        environmentalRisk: input.result.environmentalRisk,
        financialRisk: input.result.financialRisk,
        regulatoryRisk: input.result.regulatoryRisk,
        reputationRisk: input.result.reputationRisk,
        recommendations: input.result.recommendations as any,
        confidence: input.result.confidence,
        supervisorResponse: input.result as any
      }
    });
  }

  async createExperimentRun(input: {
    simulationId: string;
    userId: string;
    model: string;
    promptVersion?: string;
    scenarioSnapshot: unknown;
  }): Promise<{ id: string }> {
    const experimentRun = await prismaClient.experimentRun.create({
      data: {
        simulationId: input.simulationId,
        userId: input.userId,
        model: input.model,
        promptVersion: input.promptVersion,
        scenarioSnapshot: input.scenarioSnapshot as any,
        status: 'RUNNING',
        startedAt: new Date()
      }
    });

    return { id: experimentRun.id };
  }

  async updateExperimentRun(input: {
    id: string;
    status: ExperimentRunStatus;
    agentOutputs?: unknown;
    supervisorOutput?: unknown;
    metrics?: Record<string, unknown>;
    errorMessage?: string;
    startedAt?: Date;
    finishedAt?: Date;
    durationMs?: number;
  }): Promise<void> {
    await prismaClient.experimentRun.update({
      where: { id: input.id },
      data: {
        status: input.status,
        agentOutputs: input.agentOutputs as any,
        supervisorOutput: input.supervisorOutput as any,
        metrics: input.metrics as any,
        errorMessage: input.errorMessage,
        startedAt: input.startedAt,
        finishedAt: input.finishedAt,
        durationMs: input.durationMs
      }
    });
  }

  async getExperimentRunsBySimulation(simulationId: string): Promise<ExperimentRun[]> {
    const runs = await prismaClient.experimentRun.findMany({
      where: { simulationId },
      orderBy: { createdAt: 'desc' }
    });

    return runs.map((run: {
      id: string;
      simulationId: string;
      userId: string;
      model: string;
      promptVersion: string | null;
      status: ExperimentRunStatus;
      scenarioSnapshot: unknown;
      agentOutputs: unknown;
      supervisorOutput: unknown;
      metrics: unknown;
      errorMessage: string | null;
      startedAt: Date | null;
      finishedAt: Date | null;
      durationMs: number | null;
      createdAt: Date;
      updatedAt: Date;
    }) => ({
      id: run.id,
      simulationId: run.simulationId,
      userId: run.userId,
      model: run.model,
      promptVersion: run.promptVersion,
      status: run.status,
      scenarioSnapshot: run.scenarioSnapshot as any,
      agentOutputs: (run.agentOutputs as Record<string, unknown> | null) ?? null,
      supervisorOutput: (run.supervisorOutput as SupervisorResult | null) ?? null,
      metrics: (run.metrics as Record<string, unknown> | null) ?? null,
      errorMessage: run.errorMessage,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      durationMs: run.durationMs,
      createdAt: run.createdAt,
      updatedAt: run.updatedAt
    }));
  }

  async getExecutionsBySimulation(simulationId: string) {
    return prismaClient.agentExecution.findMany({
      where: { simulationId },
      orderBy: { createdAt: 'asc' }
    });
  }

  async getSimulationOwnerId(simulationId: string): Promise<string | null> {
    const simulation = await prismaClient.simulation.findUnique({
      where: { id: simulationId },
      select: { userId: true }
    });

    return simulation?.userId ?? null;
  }

  async getResultBySimulation(simulationId: string) {
    const result = await prismaClient.simulationResult.findUnique({
      where: { simulationId }
    });

    if (!result) {
      return null;
    }

    return {
      simulationId: result.simulationId,
      summary: result.summary,
      esgScore: result.esgScore,
      environmentalRisk: result.environmentalRisk,
      financialRisk: result.financialRisk,
      regulatoryRisk: result.regulatoryRisk,
      reputationRisk: result.reputationRisk,
      recommendations: result.recommendations as string[],
      confidence: result.confidence,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt
    };
  }

  async createLog(input: {
    simulationId?: string;
    userId?: string;
    level: LogLevel;
    message: string;
    context?: Record<string, unknown>;
  }): Promise<void> {
    await prismaClient.log.create({
      data: {
        simulationId: input.simulationId,
        userId: input.userId,
        level: input.level,
        message: input.message,
        context: input.context as any
      }
    });
  }

  async getLogsBySimulation(input: {
    simulationId: string;
    level?: LogLevel;
    page: number;
    limit: number;
  }): Promise<{
    items: LogEntry[];
    total: number;
  }> {
    const where = {
      simulationId: input.simulationId,
      ...(input.level ? { level: input.level } : {})
    };

    const [total, logs] = await Promise.all([
      prismaClient.log.count({ where }),
      prismaClient.log.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        skip: (input.page - 1) * input.limit,
        take: input.limit
      })
    ]);

    return {
      total,
      items: logs.map((log: PrismaLogRecord) => ({
        id: log.id,
        simulationId: log.simulationId,
        userId: log.userId,
        level: log.level,
        message: log.message,
        context: (log.context as Record<string, unknown> | null) ?? null,
        createdAt: log.createdAt
      }))
    };
  }
}