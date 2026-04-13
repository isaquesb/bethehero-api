import { execSync } from 'node:child_process'
import { config } from 'dotenv'

export async function setup() {
  config({ path: '.env.test' })
  if (!process.env.DATABASE_URL) {
    throw new Error('.env.test missing DATABASE_URL')
  }
  execSync('npx drizzle-kit migrate', {
    env: { ...process.env },
    stdio: 'inherit',
    cwd: process.cwd(),
  })
}

export async function teardown() {
  // Close the pg pool after all specs finish — single teardown point.
  // Individual spec afterAll blocks only call app.close(), not closePool().
  const { closePool } = await import('../helpers/factories.js')
  await closePool()
}
