import { db, pgClient } from '../../src/db/index.js'
import { ongs, incidents } from '../../src/db/schema.js'
import type { NewOng, NewIncident } from '../../src/db/schema.js'
import { generateOngId } from '../../src/utils/generate-id.js'

export async function createOng(overrides: Partial<NewOng> = {}): Promise<string> {
  const id = overrides.id ?? generateOngId()
  await db.insert(ongs).values({
    id,
    name: 'Test ONG',
    email: `ong-${id.toLowerCase()}@test.com`,
    cellphone: '11999998888',
    city: 'São Paulo',
    uf: 'SP',
    ...overrides,
  })
  return id
}

export async function createIncident(
  ong_id: string,
  overrides: Partial<NewIncident> = {}
): Promise<number> {
  const [row] = await db
    .insert(incidents)
    .values({
      ong_id,
      title: 'Test incident',
      description: 'Test description',
      value: '100.00',
      ...overrides,
    })
    .returning({ id: incidents.id })
  return row.id
}

export async function clearDatabase(): Promise<void> {
  // FK constraint — incidents BEFORE ongs
  await db.delete(incidents)
  await db.delete(ongs)
}

export async function closePool(): Promise<void> {
  await pgClient.end({ timeout: 5 })
}
