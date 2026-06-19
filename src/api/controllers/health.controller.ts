import { Request, Response } from 'express';

import { env } from '../../config/env';

export function healthController(_request: Request, response: Response) {
  response.status(200).json({
    status: 'ok',
    service: env.APP_NAME,
    timestamp: new Date().toISOString()
  });
}