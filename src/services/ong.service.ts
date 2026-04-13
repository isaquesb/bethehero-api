import { db } from '../db/index.js'
import { ongs } from '../db/schema.js'
import { count } from 'drizzle-orm'
import { generateOngId } from '../utils/generate-id.js'

const PAGE_SIZE = 10

export type OngCreateInput = {
  name: string
  email: string
  cellphone: string
  city: string
  uf: string
}

export async function createOng(input: OngCreateInput): Promise<string> {
  const id = generateOngId()
  await db.insert(ongs).values({ id, ...input })
  return id
}

export type OngResource = {
  id: string
  name: string
  cellphone: string
  email: string
  city: string
  uf: string
  created_at: string
}

export async function listOngs(page: number): Promise<{ data: OngResource[]; total: number }> {
  const offset = (page - 1) * PAGE_SIZE
  const [countRow] = await db.select({ total: count() }).from(ongs)
  const rows = await db
    .select({
      id: ongs.id,
      name: ongs.name,
      cellphone: ongs.cellphone,
      email: ongs.email,
      city: ongs.city,
      uf: ongs.uf,
      created_at: ongs.created_at,
    })
    .from(ongs)
    .limit(PAGE_SIZE)
    .offset(offset)

  return {
    data: rows.map((r) => ({ ...r, created_at: r.created_at.toISOString() })),
    total: countRow.total,
  }
}

export async function getOngIncidents(ongId: string, page: number) {
  const { listIncidentsForOng } = await import('./incident.service.js')
  return listIncidentsForOng(ongId, page)
}
