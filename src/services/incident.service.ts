import { db } from '../db/index.js'
import { incidents, ongs } from '../db/schema.js'
import { eq, count } from 'drizzle-orm'
import { NotFoundError, UnauthorizedError } from '../errors/http-errors.js'

const PAGE_SIZE = 10

export type IncidentResource = {
  id: number
  title: string
  description: string
  value: string  // decimal → string, never number
  created_at: string
  ong: {
    id: string
    name: string
    cellphone: string
    email: string
    city: string
    uf: string
    created_at: string
  }
}

function shape(row: {
  id: number
  title: string
  description: string
  value: string
  created_at: Date
  ong: {
    id: string
    name: string
    cellphone: string
    email: string
    city: string
    uf: string
    created_at: Date
  }
}): IncidentResource {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    value: row.value,  // string — NO parseFloat
    created_at: row.created_at.toISOString(),
    ong: {
      id: row.ong.id,
      name: row.ong.name,
      cellphone: row.ong.cellphone,
      email: row.ong.email,
      city: row.ong.city,
      uf: row.ong.uf,
      created_at: row.ong.created_at.toISOString(),
    },
  }
}


export async function listIncidents(page: number) {
  // Wrap count + data in a transaction so both queries see the same snapshot.
  // Without this, a concurrent insert/delete between the two statements would
  // produce an inconsistent X-Total-Count vs actual row count.
  return db.transaction(async (tx) => {
    const [countRow] = await tx.select({ total: count() }).from(incidents)
    const offset = (page - 1) * PAGE_SIZE
    const rows = await tx
      .select({
        id: incidents.id,
        title: incidents.title,
        description: incidents.description,
        value: incidents.value,
        created_at: incidents.created_at,
        ong: {
          id: ongs.id,
          name: ongs.name,
          cellphone: ongs.cellphone,
          email: ongs.email,
          city: ongs.city,
          uf: ongs.uf,
          created_at: ongs.created_at,
        },
      })
      .from(incidents)
      .innerJoin(ongs, eq(incidents.ong_id, ongs.id))
      .limit(PAGE_SIZE)
      .offset(offset)
    return { data: rows.map(shape), total: countRow.total }
  })
}

export async function listIncidentsForOng(ongId: string, page: number) {
  // Same transaction pattern — count and data see the same snapshot.
  return db.transaction(async (tx) => {
    const [countRow] = await tx
      .select({ total: count() })
      .from(incidents)
      .where(eq(incidents.ong_id, ongId))
    const offset = (page - 1) * PAGE_SIZE
    const rows = await tx
      .select({
        id: incidents.id,
        title: incidents.title,
        description: incidents.description,
        value: incidents.value,
        created_at: incidents.created_at,
        ong: {
          id: ongs.id,
          name: ongs.name,
          cellphone: ongs.cellphone,
          email: ongs.email,
          city: ongs.city,
          uf: ongs.uf,
          created_at: ongs.created_at,
        },
      })
      .from(incidents)
      .innerJoin(ongs, eq(incidents.ong_id, ongs.id))
      .where(eq(incidents.ong_id, ongId))
      .limit(PAGE_SIZE)
      .offset(offset)
    return { data: rows.map(shape), total: countRow.total }
  })
}

export type IncidentCreateInput = {
  title: string
  description: string
  value: number | string
}

export async function createIncident(ongId: string, input: IncidentCreateInput): Promise<number> {
  const [row] = await db
    .insert(incidents)
    .values({
      ong_id: ongId,
      title: input.title,
      description: input.description,
      value: String(input.value),  // accept number or string from client, store as numeric
    })
    .returning({ id: incidents.id })
  return row.id
}

export async function deleteIncident(ongId: string, incidentId: number): Promise<void> {
  const [row] = await db
    .select({ ong_id: incidents.ong_id })
    .from(incidents)
    .where(eq(incidents.id, incidentId))
    .limit(1)

  if (!row) {
    throw new NotFoundError('Register not found')
  }
  if (row.ong_id !== ongId) {
    throw new UnauthorizedError('Operation not permitted.')  // exact string with trailing period
  }
  await db.delete(incidents).where(eq(incidents.id, incidentId))
}
