import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { createOng, clearDatabase } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/ongs contract', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  describe('POST /ongs', () => {
    it('returns 200 with { id: string(8) } on valid body', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/ongs',
        payload: {
          name: 'ONG Teste',
          email: 'contact@ong.org',
          cellphone: '11999998888',
          city: 'São Paulo',
          uf: 'SP',
        },
      })
      // NOT 201 — parity with Express default (no explicit status in OngController.store)
      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body).toMatchObject({ id: expect.stringMatching(/^[0-9A-Fa-f]{8}$/) })
      expect(Object.keys(body)).toEqual(['id'])  // no name/email/etc leaked
    })

    it('returns 400 on validation error (missing name)', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/ongs',
        payload: { email: 'x@x.com', cellphone: '11999998888', city: 'SP', uf: 'SP' },
      })
      expect(response.statusCode).toBe(400)
    })
  })

  describe('GET /ongs', () => {
    it('returns 200 with array + X-Total-Count header, no updated_at on items', async () => {
      await createOng({ name: 'A', email: 'a@a.com' })
      await createOng({ name: 'B', email: 'b@b.com' })

      const response = await app.inject({ method: 'GET', url: '/ongs?page=1' })

      expect(response.statusCode).toBe(200)
      expect(response.headers['x-total-count']).toBe('2')
      const body = response.json()
      expect(Array.isArray(body)).toBe(true)
      expect(body).toHaveLength(2)
      for (const row of body) {
        expect(row).toMatchObject({
          id: expect.stringMatching(/^[0-9A-Fa-f]{8}$/),
          name: expect.any(String),
          cellphone: expect.any(String),
          email: expect.any(String),
          city: expect.any(String),
          uf: expect.stringMatching(/^[A-Z]{2}$/),
          created_at: expect.any(String),  // ISO8601
        })
        // resource/ong.js strips updated_at — assert it is NOT present
        expect(row).not.toHaveProperty('updated_at')
      }
    })
  })

  describe('GET /ongs/:ong_id/incidents', () => {
    it('returns 200 with scoped incidents + X-Total-Count, no updated_at anywhere', async () => {
      const { createIncident } = await import('../helpers/factories.js')
      const ongId = await createOng({ name: 'Owner' })
      await createIncident(ongId, { title: 'Caso 1', value: '50.00' })

      const response = await app.inject({
        method: 'GET',
        url: `/ongs/${ongId}/incidents?page=1`,
      })

      expect(response.statusCode).toBe(200)
      expect(response.headers['x-total-count']).toBe('1')
      const body = response.json()
      expect(body).toHaveLength(1)
      expect(body[0]).not.toHaveProperty('updated_at')
      expect(body[0]).not.toHaveProperty('ong_id')
      expect(body[0].ong).toBeDefined()
      expect(body[0].ong).not.toHaveProperty('updated_at')
    })
  })
})
