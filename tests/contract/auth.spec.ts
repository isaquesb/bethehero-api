import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { createOng, clearDatabase } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/auth contract', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  describe('POST /auth/login (email-based)', () => {
    it('returns 200 with ONG profile for valid email', async () => {
      const id = await createOng({ email: 'test@ong.com', name: 'Minha ONG' })

      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'test@ong.com' },  // { email }, NOT { id } — critical correction #1
      })

      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body).toMatchObject({
        id,
        name: 'Minha ONG',
        email: 'test@ong.com',
        cellphone: expect.any(String),
        city: expect.any(String),
        uf: expect.stringMatching(/^[A-Z]{2}$/),
        created_at: expect.any(String),
      })
      expect(body).not.toHaveProperty('updated_at')
    })

    it('returns 400 with { error: "Empty email" } for empty email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: '' },
      })
      expect(response.statusCode).toBe(400)
      expect(response.json()).toEqual({ error: 'Empty email' })  // exact shape
    })

    it('returns 404 with { error: "User not found" } for unknown email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'nobody@nowhere.com' },
      })
      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({ error: 'User not found' })
    })
  })

  describe('GET /auth/user', () => {
    it('returns 200 with ONG profile for valid Authorization header', async () => {
      const id = await createOng({ email: 'user@ong.com', name: 'User ONG' })
      const response = await app.inject({
        method: 'GET',
        url: '/auth/user',
        headers: { authorization: id },  // raw ong_id, no Bearer prefix
      })
      expect(response.statusCode).toBe(200)
      const body = response.json()
      expect(body).toMatchObject({ id, name: 'User ONG' })
      expect(body).not.toHaveProperty('updated_at')
    })

    it('returns 400 with { error: "Empty Authorization" } when header missing', async () => {
      const response = await app.inject({ method: 'GET', url: '/auth/user' })
      expect(response.statusCode).toBe(400)
      expect(response.json()).toEqual({ error: 'Empty Authorization' })
    })

    it('returns 404 with { error: "User not found" } for unknown ong_id', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/auth/user',
        headers: { authorization: 'DEADBEEF' },
      })
      expect(response.statusCode).toBe(404)
      expect(response.json()).toEqual({ error: 'User not found' })
    })
  })
})
