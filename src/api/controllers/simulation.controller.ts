import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

import { AppError } from '../../core/errors/app-error';
import { simulationOrchestratorService } from '../../config/container';
import { simulationRepository } from '../../config/container';

const scenarioSchema = z.object({
  sector: z.string().min(2),
  region: z.string().min(2),
  description: z.string().min(10),
  assumptions: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

const createSimulationSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  scenario: scenarioSchema
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

const logLevelSchema = z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR']);

export async function createSimulationController(request: Request, response: Response, next: NextFunction) {
  try {
    const auth = response.locals.auth as { sub?: string } | undefined;

    if (!auth?.sub) {
      throw new AppError('Unauthorized', 401);
    }

    const payload = createSimulationSchema.parse(request.body);
    const simulation = await simulationOrchestratorService.createSimulation({
      userId: auth.sub,
      title: payload.title,
      description: payload.description,
      scenario: payload.scenario
    });

    response.status(201).json(simulation);
  } catch (error) {
    next(error);
  }
}

export async function executeSimulationController(request: Request, response: Response, next: NextFunction) {
  try {
    const auth = response.locals.auth as { sub?: string } | undefined;
    if (!auth?.sub) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const ownerId = await simulationRepository.getSimulationOwnerId(id);

    if (!ownerId || ownerId !== auth.sub) {
      throw new AppError('Forbidden', 403);
    }

    const result = await simulationOrchestratorService.executeSimulation(id);

    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listSimulationsController(request: Request, response: Response, next: NextFunction) {
  try {
    const auth = response.locals.auth as { sub?: string } | undefined;

    if (!auth?.sub) {
      throw new AppError('Unauthorized', 401);
    }

    const { page, limit } = paginationSchema.parse(request.query);
    const history = await simulationOrchestratorService.getHistory(auth.sub, page, limit);

    response.status(200).json(history);
  } catch (error) {
    next(error);
  }
}

export async function getSimulationExecutionsController(request: Request, response: Response, next: NextFunction) {
  try {
    const auth = response.locals.auth as { sub?: string } | undefined;
    if (!auth?.sub) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const ownerId = await simulationRepository.getSimulationOwnerId(id);

    if (!ownerId || ownerId !== auth.sub) {
      throw new AppError('Forbidden', 403);
    }

    const executions = await simulationOrchestratorService.getSimulationExecutions(id);

    response.status(200).json(executions);
  } catch (error) {
    next(error);
  }
}

export async function getSimulationResultController(request: Request, response: Response, next: NextFunction) {
  try {
    const auth = response.locals.auth as { sub?: string } | undefined;
    if (!auth?.sub) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const ownerId = await simulationRepository.getSimulationOwnerId(id);

    if (!ownerId || ownerId !== auth.sub) {
      throw new AppError('Forbidden', 403);
    }

    const result = await simulationRepository.getResultBySimulation(id);

    if (!result) {
      throw new AppError('Result not found', 404);
    }

    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getSimulationLogsController(request: Request, response: Response, next: NextFunction) {
  try {
    const auth = response.locals.auth as { sub?: string } | undefined;
    if (!auth?.sub) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const ownerId = await simulationRepository.getSimulationOwnerId(id);

    if (!ownerId || ownerId !== auth.sub) {
      throw new AppError('Forbidden', 403);
    }

    const querySchema = paginationSchema.extend({
      level: logLevelSchema.optional()
    });

    const { page, limit, level } = querySchema.parse(request.query);
    const logs = await simulationRepository.getLogsBySimulation({
      simulationId: id,
      page,
      limit,
      level
    });

    response.status(200).json(logs);
  } catch (error) {
    next(error);
  }
}

export async function getExperimentRunsController(request: Request, response: Response, next: NextFunction) {
  try {
    const auth = response.locals.auth as { sub?: string } | undefined;

    if (!auth?.sub) {
      throw new AppError('Unauthorized', 401);
    }

    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const ownerId = await simulationRepository.getSimulationOwnerId(id);

    if (!ownerId || ownerId !== auth.sub) {
      throw new AppError('Forbidden', 403);
    }

    const experimentRuns = await simulationRepository.getExperimentRunsBySimulation(id);

    response.status(200).json(experimentRuns);
  } catch (error) {
    next(error);
  }
}