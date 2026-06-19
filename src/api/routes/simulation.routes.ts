import { Router } from 'express';

import { authMiddleware } from '../middlewares/auth.middleware';
import {
  createSimulationController,
  getExperimentRunsController,
  executeSimulationController,
  getSimulationExecutionsController,
  getSimulationResultController,
  getSimulationLogsController,
  listSimulationsController
} from '../controllers/simulation.controller';

export const simulationRoutes = Router();

simulationRoutes.use(authMiddleware);
simulationRoutes.get('/', listSimulationsController);
simulationRoutes.post('/', createSimulationController);
simulationRoutes.post('/:id/execute', executeSimulationController);
simulationRoutes.get('/:id/executions', getSimulationExecutionsController);
simulationRoutes.get('/:id/result', getSimulationResultController);
simulationRoutes.get('/:id/logs', getSimulationLogsController);
simulationRoutes.get('/:id/experiment-runs', getExperimentRunsController);