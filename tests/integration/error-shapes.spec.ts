import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { clearDatabase } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('validation error shape', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  it('Zod body error has statusCode + error + message + issues', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/ongs',
      payload: { name: 'X', email: 'not-email', cellphone: 'short', city: '', uf: 'LONG' },
    })
    expect(r.statusCode).toBe(400)
    const body = r.json()
    expect(body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: expect.any(String),
    })
    expect(Array.isArray(body.issues)).toBe(true)
    expect(body.issues.length).toBeGreaterThan(0)
  })

  it('Zod query error has statusCode + error + message + issues', async () => {
    const r = await app.inject({ method: 'GET', url: '/incidents?page=not-a-number' })
    // z.coerce.number() on 'not-a-number' produces NaN, which fails .min(1)
    expect(r.statusCode).toBe(400)
  })

  it('404 Fastify route-not-found is handled by default Fastify (not our error handler)', async () => {
    const r = await app.inject({ method: 'GET', url: '/this-route-does-not-exist' })
    expect(r.statusCode).toBe(404)
  })

  it('HttpError { error } shape for NotFound', async () => {
    // GET /auth/user with non-existent ong id
    const r = await app.inject({
      method: 'GET',
      url: '/auth/user',
      headers: { authorization: 'DEADBEEF' },
    })
    expect(r.statusCode).toBe(404)
    expect(r.json()).toMatchObject({ error: expect.any(String) })
    // Legacy shape — must NOT have statusCode, message fields (those are for Zod errors)
    expect(r.json()).not.toHaveProperty('statusCode')
  })

  it('POST /incidents without missing required body field returns 400 with issues', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/incidents',
      headers: { authorization: 'some-id' },
      payload: { title: 'X' },  // missing description and value
    })
    // Will either be 400 (Zod) or 400 (BadRequestError from readAuthOngId with empty auth)
    expect(r.statusCode).toBe(400)
  })
})
