import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { clearDatabase, createOng } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/auth integration', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  it('POST /auth/login returns 200 with ong profile for valid email', async () => {
    const id = await createOng({ email: 'login@o.com', name: 'Login ONG' })
    const r = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'login@o.com' } })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toMatchObject({ id, email: 'login@o.com', name: 'Login ONG' })
  })

  it('POST /auth/login returns 404 for unknown email', async () => {
    const r = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'nobody@o.com' } })
    expect(r.statusCode).toBe(404)
  })

  it('POST /auth/login rejects whitespace-only email with { error: "Empty email" }', async () => {
    const r = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: '   ' } })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toEqual({ error: 'Empty email' })
  })

  it('POST /auth/login rejects missing body field with Zod error', async () => {
    const r = await app.inject({ method: 'POST', url: '/auth/login', payload: {} })
    expect(r.statusCode).toBe(400)
  })

  it('POST /auth/login rejects empty string email', async () => {
    const r = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: '' } })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toEqual({ error: 'Empty email' })
  })

  it('GET /auth/user returns 200 with ong profile for valid Authorization', async () => {
    const id = await createOng({ email: 'user@o.com', name: 'User ONG' })
    const r = await app.inject({
      method: 'GET',
      url: '/auth/user',
      headers: { authorization: id },
    })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toMatchObject({ id, email: 'user@o.com', name: 'User ONG' })
  })

  it('GET /auth/user rejects missing Authorization with "Empty Authorization"', async () => {
    const r = await app.inject({ method: 'GET', url: '/auth/user' })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toEqual({ error: 'Empty Authorization' })
  })

  it('GET /auth/user rejects whitespace-only Authorization with "Empty Authorization"', async () => {
    const r = await app.inject({
      method: 'GET',
      url: '/auth/user',
      headers: { authorization: '   ' },
    })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toEqual({ error: 'Empty Authorization' })
  })

  it('POST /auth/login trims nothing — exact email match required', async () => {
    await createOng({ email: 'exact@o.com' })
    const hit = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'exact@o.com' } })
    expect(hit.statusCode).toBe(200)
    const miss = await app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'EXACT@o.com' } })
    expect(miss.statusCode).toBe(404)
  })
})
