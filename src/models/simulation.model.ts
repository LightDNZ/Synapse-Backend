export type SimulationStatus = 'DRAFT' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export const AgentTypes = {
  ENVIRONMENTAL: 'ENVIRONMENTAL',
  FINANCIAL: 'FINANCIAL',
  REGULATORY: 'REGULATORY',
  LOGISTICS: 'LOGISTICS',
  REPUTATIONAL: 'REPUTATIONAL',
  SUPERVISOR: 'SUPERVISOR'
} as const;

export type AgentType = (typeof AgentTypes)[keyof typeof AgentTypes];

export type AgentExecutionStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'TIMEOUT';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export type ExperimentRunStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface ScenarioInput {
  sector: string;
  region: string;
  description: string;
  assumptions?: string[];
  constraints?: string[];
  metadata?: Record<string, unknown>;
}

export interface SimulationCreateInput {
  userId: string;
  title: string;
  description?: string;
  scenario: ScenarioInput;
}

export interface SimulationSummary {
  id: string;
  title: string;
  description: string | null;
  status: SimulationStatus;
  createdAt: Date;
  updatedAt: Date;
  scenario: ScenarioInput | null;
}

export interface AgentAnalysis {
  summary: string;
  risks: string[];
  opportunities: string[];
  score: number;
  confidence: number;
  evidence?: string[];
}

export interface SupervisorResult {
  summary: string;
  esgScore: number;
  environmentalRisk: string;
  financialRisk: string;
  regulatoryRisk: string;
  reputationRisk: string;
  recommendations: string[];
  confidence: number;
}

export interface SimulationResultView extends SupervisorResult {
  simulationId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LogEntry {
  id: string;
  simulationId: string | null;
  userId: string | null;
  level: LogLevel;
  message: string;
  context: Record<string, unknown> | null;
  createdAt: Date;
}

export interface ExperimentRun {
  id: string;
  simulationId: string;
  userId: string;
  model: string;
  promptVersion: string | null;
  status: ExperimentRunStatus;
  scenarioSnapshot: ScenarioInput;
  agentOutputs: Record<string, unknown> | null;
  supervisorOutput: SupervisorResult | null;
  metrics: Record<string, unknown> | null;
  errorMessage: string | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  durationMs: number | null;
  createdAt: Date;
  updatedAt: Date;
}