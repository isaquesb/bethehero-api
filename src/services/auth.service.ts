import { db } from '../db/index.js'
import { ongs } from '../db/schema.js'
import { eq } from 'drizzle-orm'

export type AuthProfile = {
  id: string
  name: string
  cellphone: string
  email: string
  city: string
  uf: string
  created_at: string
}

function toResource(row: typeof ongs.$inferSelect): AuthProfile {
  return {
    id: row.id,
    name: row.name,
    cellphone: row.cellphone,
    email: row.email,
    city: row.city,
    uf: row.uf,
    created_at: row.created_at.toISOString(),
  }
}

/** Email-based login (REQ-API-02 corrected) */
export async function loginByEmail(email: string): Promise<AuthProfile | null> {
  const [row] = await db.select().from(ongs).where(eq(ongs.email, email)).limit(1)
  return row ? toResource(row) : null
}

export async function getOngForAuth(ongId: string): Promise<AuthProfile | null> {
  const [row] = await db.select().from(ongs).where(eq(ongs.id, ongId)).limit(1)
  return row ? toResource(row) : null
}
