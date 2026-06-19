import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3333),
  APP_NAME: z.string().default('Synapse'),
  DATABASE_URL: z.string().url().or(z.string().startsWith('postgresql://')),
  REDIS_URL: z.string().url().or(z.string().startsWith('redis://')),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().default('1d'),
  OLLAMA_BASE_URL: z.string().url(),
  OLLAMA_MODEL: z.string().default('qwen2.5:3b')
});

const parsedEnv = envSchema.parse(process.env);

export const env = parsedEnv;