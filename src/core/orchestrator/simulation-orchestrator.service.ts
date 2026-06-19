import { env } from '../../config/env';
import { AppError } from '../errors/app-error';
import { SimulationAgent } from '../agents/agent.interface';
import { createAgents } from '../agents';
import { SupervisorService } from '../supervisor/supervisor.service';
import { SimulationRepository } from '../repositories/simulation.repository';
import { AgentAnalysis, AgentType, ScenarioInput, SupervisorResult } from '../../models/simulation.model';

type AgentExecutionOutcome = {
  agentType: AgentType;
  analysis: AgentAnalysis;
};

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      const timeout = setTimeout(() => {
        clearTimeout(timeout);
        reject(new AppError('Agent execution timeout', 504));
      }, timeoutMs);
    })
  ]);
}

export class SimulationOrchestratorService {
  private readonly supervisorService = new SupervisorService();
  private readonly agents: SimulationAgent[] = createAgents();
  //private readonly agents = [createAgents()[0]];
  
  constructor(
    private readonly simulationRepository: SimulationRepository,
    private readonly agentTimeoutMs: number = 600000
  ) { }

  async createSimulation(input: { userId: string; title: string; description?: string; scenario: ScenarioInput }) {
    const simulation = await this.simulationRepository.createDraft(input);

    await this.simulationRepository.createLog({
      simulationId: simulation.id,
      userId: input.userId,
      level: 'INFO',
      message: 'Simulation draft created',
      context: {
        title: input.title,
        sector: input.scenario.sector,
        region: input.scenario.region
      }
    });

    return simulation;
  }

  async executeSimulation(simulationId: string): Promise<SupervisorResult> {
    const simulation = await this.simulationRepository.findById(simulationId);

    if (!simulation || !simulation.scenario) {
      throw new AppError('Simulation not found', 404);
    }

    const ownerId = await this.simulationRepository.getSimulationOwnerId(simulationId);

    if (!ownerId) {
      throw new AppError('Simulation owner not found', 404);
    }

    const experimentRun = await this.simulationRepository.createExperimentRun({
      simulationId,
      userId: ownerId,
      model: env.OLLAMA_MODEL,
      promptVersion: 'v1',
      scenarioSnapshot: simulation.scenario
    });

    await this.simulationRepository.markProcessing(simulationId);
    await this.simulationRepository.createLog({
      simulationId,
      level: 'INFO',
      message: 'Simulation execution started'
    });

    try {
      const results = await Promise.all(
        this.agents.map(async agent => this.executeAgent(simulationId, simulation.scenario as ScenarioInput, agent))
      );
      // const results: AgentExecutionOutcome[] = [];

      // for (const agent of this.agents) {
      //   results.push(
      //     await this.executeAgent(
      //       simulationId,
      //       simulation.scenario as ScenarioInput,
      //       agent
      //     )
      //   );
      // }

      const analyses = results.reduce<Partial<Record<AgentType, AgentAnalysis>>>((accumulator, item) => {
        accumulator[item.agentType] = item.analysis;
        return accumulator;
      }, {});

      const supervisorInput = analyses as Record<AgentType, AgentAnalysis>;
      const result = await this.supervisorService.supervise(supervisorInput);

      await this.simulationRepository.createLog({
        simulationId,
        level: 'INFO',
        message: 'Supervisor consolidated agent analyses',
        context: {
          esgScore: result.esgScore,
          confidence: result.confidence
        }
      });

      await this.simulationRepository.saveResult({ simulationId, result });
      await this.simulationRepository.markCompleted(simulationId);
      await this.simulationRepository.updateExperimentRun({
        id: experimentRun.id,
        status: 'COMPLETED',
        agentOutputs: Object.fromEntries(results.map(item => [item.agentType, item.analysis])),
        supervisorOutput: result,
        metrics: {
          agentCount: results.length,
          esgScore: result.esgScore,
          confidence: result.confidence
        },
        finishedAt: new Date(),
        durationMs: undefined
      });
      await this.simulationRepository.createLog({
        simulationId,
        level: 'INFO',
        message: 'Simulation execution completed successfully'
      });

      return result;
    } catch (error) {
      await this.simulationRepository.markFailed(simulationId);
      await this.simulationRepository.updateExperimentRun({
        id: experimentRun.id,
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        finishedAt: new Date()
      });
      await this.simulationRepository.createLog({
        simulationId,
        level: 'ERROR',
        message: 'Simulation execution failed',
        context: {
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      });
      throw error;
    }
  }

  async getHistory(userId: string, page: number, limit: number) {
    return this.simulationRepository.listByUser({ userId, page, limit });
  }

  async getSimulationExecutions(simulationId: string) {
    return this.simulationRepository.getExecutionsBySimulation(simulationId);
  }

  private async executeAgent(
    simulationId: string,
    scenario: ScenarioInput,
    agent: SimulationAgent
  ): Promise<AgentExecutionOutcome> {
    const execution = await this.simulationRepository.createAgentExecution({
      simulationId,
      agentType: agent.type,
      model: env.OLLAMA_MODEL,
      inputPayload: scenario,
      timeoutMs: this.agentTimeoutMs
    });

    await this.simulationRepository.createLog({
      simulationId,
      level: 'DEBUG',
      message: `Agent execution started: ${agent.type}`,
      context: {
        agentType: agent.type,
        executionId: execution.id
      }
    });

    const startedAt = new Date();

    try {
      const analysis = await withTimeout(agent.execute(scenario), this.agentTimeoutMs);
      const finishedAt = new Date();

      await this.simulationRepository.updateAgentExecution({
        id: execution.id,
        status: 'SUCCESS',
        outputPayload: analysis,
        startedAt,
        finishedAt,
        durationMs: finishedAt.getTime() - startedAt.getTime()
      });

      await this.simulationRepository.saveAgentResponse({
        simulationId,
        agentExecutionId: execution.id,
        agentType: agent.type,
        content: analysis,
        latencyMs: finishedAt.getTime() - startedAt.getTime()
      });

      await this.simulationRepository.createLog({
        simulationId,
        level: 'INFO',
        message: `Agent execution completed: ${agent.type}`,
        context: {
          agentType: agent.type,
          score: analysis.score,
          confidence: analysis.confidence
        }
      });

      return { agentType: agent.type, analysis };
    } catch (error) {
      const finishedAt = new Date();

      await this.simulationRepository.updateAgentExecution({
        id: execution.id,
        status: error instanceof AppError && error.statusCode === 504 ? 'TIMEOUT' : 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown agent error',
        startedAt,
        finishedAt,
        durationMs: finishedAt.getTime() - startedAt.getTime()
      });

      await this.simulationRepository.createLog({
        simulationId,
        level: error instanceof AppError && error.statusCode === 504 ? 'WARN' : 'ERROR',
        message: `Agent execution failed: ${agent.type}`,
        context: {
          agentType: agent.type,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      });

      throw error;
    }
  }
}