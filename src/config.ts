import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  BOT_TOKEN: z.string().min(1, 'BOT_TOKEN is required'),
  BACKEND_URL: z.string().url('BACKEND_URL must be a valid URL'),
  BACKEND_BOT_SECRET: z
    .string()
    .min(32, 'BACKEND_BOT_SECRET must be ≥ 32 chars to match backend Joi schema'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = {
  botToken: parsed.data.BOT_TOKEN,
  backendUrl: parsed.data.BACKEND_URL.replace(/\/$/, ''),
  backendBotSecret: parsed.data.BACKEND_BOT_SECRET,
  logLevel: parsed.data.LOG_LEVEL,
};
