import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { createOng, createIncident, clearDatabase } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/profile contract', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  describe('GET /profile/incidents', () => {
    it('returns 200 with own incidents + X-Total-Count, nested ong shape preserved', async () => {
      const mine = await createOng({ email: 'mine@o.com' })
      const other = await createOng({ email: 'other@o.com' })
      await createIncident(mine, { title: 'Mine 1' })
      await createIncident(mine, { title: 'Mine 2' })
      await createIncident(other, { title: 'Not mine' })

      const response = await app.inject({
        method: 'GET',
        url: '/profile/incidents?page=1',
        headers: { authorization: mine },
      })

      expect(response.statusCode).toBe(200)
      expect(response.headers['x-total-count']).toBe('2')
      const body = response.json()
      expect(body).toHaveLength(2)
      expect(body.map((r: { title: string }) => r.title).sort()).toEqual(['Mine 1', 'Mine 2'])
      for (const row of body) {
        // Critical correction #5: value field is string, never number
        expect(typeof row.value).toBe('string')
        // Critical correction #3: no updated_at on row or nested ong
        expect(row).not.toHaveProperty('updated_at')
        expect(row.ong).not.toHaveProperty('updated_at')
      }
    })
  })
})
