import { execSync } from 'node:child_process'
import { config } from 'dotenv'

export async function setup() {
  config({ path: '.env.test', override: true })
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('.env.test missing DATABASE_URL')
  }
  if (!url.includes('bethehero_test') && !url.includes('5433')) {
    throw new Error(
      `Refusing to migrate: DATABASE_URL does not look like the test database.\n  Got: ${url}\n  Expected: contains 'bethehero_test' or port ':5433'`
    )
  }
  execSync('npx drizzle-kit migrate', {
    env: { ...process.env, DATABASE_URL: url },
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
