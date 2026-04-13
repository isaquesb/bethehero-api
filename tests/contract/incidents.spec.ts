import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { createOng, createIncident, clearDatabase } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/incidents contract', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  describe('GET /incidents', () => {
    it('returns paginated rows with nested ong (no updated_at), X-Total-Count header, value as string', async () => {
      const ongId = await createOng({ name: 'ONG Nested', email: 'nested@o.com' })
      await createIncident(ongId, { title: 'Caso 1', description: 'Desc 1', value: '120.50' })
      await createIncident(ongId, { title: 'Caso 2', description: 'Desc 2', value: '75.00' })

      const response = await app.inject({ method: 'GET', url: '/incidents?page=1' })

      expect(response.statusCode).toBe(200)
      expect(response.headers['x-total-count']).toBe('2')

      const body = response.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body).toHaveLength(2)

      for (const row of body) {
        expect(row).toMatchObject({
          id: expect.any(Number),  // serial integer
          title: expect.any(String),
          description: expect.any(String),
          value: expect.any(String),  // decimal → JS string, NOT number (critical correction #5)
          created_at: expect.any(String),
          ong: expect.any(Object),
        })
        // Critical correction #5: value field is string, never number
        expect(typeof row.value).toBe('string')
        expect(row).not.toHaveProperty('updated_at')
        expect(row).not.toHaveProperty('ong_id')  // flattened into nested ong

        // Critical correction #3: nested ong has exactly 7 keys, NO updated_at
        expect(row.ong).toMatchObject({
          id: expect.stringMatching(/^[0-9A-Fa-f]{8}$/),
          name: expect.any(String),
          cellphone: expect.any(String),
          email: expect.any(String),
          city: expect.any(String),
          uf: expect.stringMatching(/^[A-Z]{2}$/),
          created_at: expect.any(String),
        })
        expect(row.ong).not.toHaveProperty('updated_at')
        expect(Object.keys(row.ong).sort()).toEqual(
          ['id', 'name', 'cellphone', 'email', 'city', 'uf', 'created_at'].sort()
        )
      }

      // Exact value formatting preserved
      const caso1 = body.find((r: { title: string }) => r.title === 'Caso 1')
      expect(caso1.value).toBe('120.50')
    })
  })

  describe('POST /incidents', () => {
    it('returns 200 (NOT 201) with { id: number } when authenticated', async () => {
      const ongId = await createOng()
      const response = await app.inject({
        method: 'POST',
        url: '/incidents',
        headers: { authorization: ongId },
        payload: { title: 'Novo caso', description: 'Detalhes', value: 99.99 },
      })
      // Critical correction #2: Express default — no explicit status(201) in IncidentController.store
      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body).toMatchObject({ id: expect.any(Number) })
      expect(Object.keys(body)).toEqual(['id'])
    })

    it('returns 400 on validation error', async () => {
      const ongId = await createOng()
      const response = await app.inject({
        method: 'POST',
        url: '/incidents',
        headers: { authorization: ongId },
        payload: { title: '' },  // missing description/value
      })
      expect(response.statusCode).toBe(400)
    })
  })

  describe('DELETE /incidents/:id', () => {
    it('returns 204 with empty body on success', async () => {
      const ongId = await createOng()
      const incidentId = await createIncident(ongId)
      const response = await app.inject({
        method: 'DELETE',
        url: `/incidents/${incidentId}`,
        headers: { authorization: ongId },
      })
      expect(response.statusCode).toBe(204)
      expect(response.body).toBe('')
    })

    it('returns 404 { error: "Register not found" } when id does not exist', async () => {
      const ongId = await createOng()
      const response = await app.inject({
        method: 'DELETE',
        url: '/incidents/99999',
        headers: { authorization: ongId },
      })
      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({ error: 'Register not found' })
    })

    it('returns 401 { error: "Operation not permitted." } when wrong owner (exact string with trailing period)', async () => {
      const ownerId = await createOng({ email: 'owner@o.com' })
      const otherId = await createOng({ email: 'other@o.com' })
      const incidentId = await createIncident(ownerId)

      const response = await app.inject({
        method: 'DELETE',
        url: `/incidents/${incidentId}`,
        headers: { authorization: otherId },
      })
      expect(response.statusCode).toBe(401)
      expect(response.json()).toEqual({ error: 'Operation not permitted.' })
      // Critical correction #4: triple guard on trailing period — must not be stripped
      const body = response.json() as { error: string }
      expect(body.error).toMatch(/\.$/)
      expect(body.error.endsWith('.')).toBe(true)
    })
  })
})
