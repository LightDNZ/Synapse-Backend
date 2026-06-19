import { NextFunction, Request, Response } from 'express';

import { AppError } from '../../core/errors/app-error';

export function errorMiddleware(
  error: Error,
  _request: Request,
  response: Response,
  _next: NextFunction
) {
  const statusCode = error instanceof AppError ? error.statusCode : 500;

  response.status(statusCode).json({
    message: error.message || 'Internal server error'
  });
}