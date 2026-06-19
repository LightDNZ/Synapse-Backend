import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

import { authService } from '../../config/container';

const registerSchema = z.object({
  name: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['ADMIN', 'ANALYST', 'OPERATOR']).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export async function registerController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const payload = registerSchema.parse(request.body);
    const result = await authService.register(payload);

    response.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function loginController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const payload = loginSchema.parse(request.body);
    const result = await authService.login(payload);

    response.status(200).json(result);
  } catch (error) {
    next(error);
  }
}