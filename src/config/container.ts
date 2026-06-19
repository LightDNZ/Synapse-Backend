import { PrismaSimulationRepository } from '../repositories/prisma-simulation.repository';
import { PrismaUserRepository } from '../repositories/prisma-user.repository';
import { AuthService } from '../services/auth/auth.service';
import { SimulationOrchestratorService } from '../core/orchestrator/simulation-orchestrator.service';

const userRepository = new PrismaUserRepository();
export const simulationRepository = new PrismaSimulationRepository();

export const authService = new AuthService(userRepository);
export const simulationOrchestratorService = new SimulationOrchestratorService(simulationRepository);