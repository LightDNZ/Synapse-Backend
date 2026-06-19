import { Router } from 'express';

import { authRoutes } from './auth.routes';
import { healthRoutes } from './health.routes';
import { simulationRoutes } from './simulation.routes';

export const routes = Router();

routes.use('/health', healthRoutes);
routes.use('/auth', authRoutes);
routes.use('/simulations', simulationRoutes);