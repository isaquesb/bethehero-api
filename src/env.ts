import { z } from 'zod'
import 'dotenv/config'

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().default(3333),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
})

const _result = envSchema.safeParse(process.env)
if (!_result.success) {
  console.error('Invalid environment variables:', _result.error.format())
  process.exit(1)
}
export const env = _result.data
