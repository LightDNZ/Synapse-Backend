import { AgentAnalysis, AgentExecutionStatus, AgentType, ExperimentRun, ExperimentRunStatus, LogEntry, LogLevel, SimulationCreateInput, SimulationSummary, SupervisorResult } from '../../models/simulation.model';

export interface SimulationRepository {
  createDraft(input: SimulationCreateInput): Promise<SimulationSummary>;
  findById(id: string): Promise<SimulationSummary | null>;
  listByUser(input: {
    userId: string;
    page: number;
    limit: number;
  }): Promise<{
    items: SimulationSummary[];
    total: number;
  }>;
  markProcessing(id: string): Promise<void>;
  markCompleted(id: string): Promise<void>;
  markFailed(id: string): Promise<void>;
  createAgentExecution(input: {
    simulationId: string;
    agentType: AgentType;
    model: string;
    promptVersion?: string;
    inputPayload: unknown;
    timeoutMs?: number;
  }): Promise<{ id: string }>;
  updateAgentExecution(input: {
    id: string;
    status: AgentExecutionStatus;
    outputPayload?: unknown;
    errorMessage?: string;
    startedAt?: Date;
    finishedAt?: Date;
    durationMs?: number;
  }): Promise<void>;
  saveAgentResponse(input: {
    simulationId: string;
    agentExecutionId: string;
    agentType: AgentType;
    content: AgentAnalysis;
    tokensUsed?: number;
    latencyMs?: number;
  }): Promise<void>;
  saveResult(input: {
    simulationId: string;
    result: SupervisorResult;
  }): Promise<void>;
  createExperimentRun(input: {
    simulationId: string;
    userId: string;
    model: string;
    promptVersion?: string;
    scenarioSnapshot: unknown;
  }): Promise<{ id: string }>;
  updateExperimentRun(input: {
    id: string;
    status: ExperimentRunStatus;
    agentOutputs?: unknown;
    supervisorOutput?: unknown;
    metrics?: Record<string, unknown>;
    errorMessage?: string;
    startedAt?: Date;
    finishedAt?: Date;
    durationMs?: number;
  }): Promise<void>;
  getExperimentRunsBySimulation(simulationId: string): Promise<ExperimentRun[]>;
  getExecutionsBySimulation(simulationId: string): Promise<Array<{
    id: string;
    agentType: AgentType;
    status: AgentExecutionStatus;
    model: string;
    outputPayload: unknown;
    errorMessage: string | null;
    startedAt: Date | null;
    finishedAt: Date | null;
    durationMs: number | null;
  }>>;
  getSimulationOwnerId(simulationId: string): Promise<string | null>;
  getResultBySimulation(simulationId: string): Promise<import('../../models/simulation.model').SimulationResultView | null>;
  createLog(input: {
    simulationId?: string;
    userId?: string;
    level: LogLevel;
    message: string;
    context?: Record<string, unknown>;
  }): Promise<void>;
  getLogsBySimulation(input: {
    simulationId: string;
    level?: LogLevel;
    page: number;
    limit: number;
  }): Promise<{
    items: LogEntry[];
    total: number;
  }>;
}