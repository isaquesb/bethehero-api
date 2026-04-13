import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { clearDatabase, createOng, createIncident } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/ongs integration', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  it('POST /ongs rejects invalid email format', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/ongs',
      payload: { name: 'X', email: 'not-an-email', cellphone: '11999998888', city: 'SP', uf: 'SP' },
    })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toMatchObject({ statusCode: 400, error: 'Bad Request' })
  })

  it('POST /ongs rejects uf longer than 2 chars', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/ongs',
      payload: { name: 'X', email: 'x@x.com', cellphone: '11999998888', city: 'SP', uf: 'LONG' },
    })
    expect(r.statusCode).toBe(400)
  })

  it('POST /ongs rejects empty name', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/ongs',
      payload: { name: '', email: 'x@x.com', cellphone: '11999998888', city: 'SP', uf: 'SP' },
    })
    expect(r.statusCode).toBe(400)
  })

  it('POST /ongs returns 200 with { id } on valid input', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/ongs',
      payload: { name: 'Valid ONG', email: 'valid@ong.com', cellphone: '11999998888', city: 'São Paulo', uf: 'SP' },
    })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toMatchObject({ id: expect.stringMatching(/^[0-9A-Fa-f]{8}$/) })
  })

  it('GET /ongs defaults to page=1 when missing', async () => {
    await createOng()
    const r = await app.inject({ method: 'GET', url: '/ongs' })
    expect(r.statusCode).toBe(200)
    expect(r.headers['x-total-count']).toBe('1')
  })

  it('GET /ongs returns empty list when no ongs', async () => {
    const r = await app.inject({ method: 'GET', url: '/ongs?page=1' })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toEqual([])
    expect(r.headers['x-total-count']).toBe('0')
  })

  it('GET /ongs/:ong_id/incidents returns 200 empty when ong has no incidents', async () => {
    const id = await createOng()
    const r = await app.inject({ method: 'GET', url: `/ongs/${id}/incidents?page=1` })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toEqual([])
    expect(r.headers['x-total-count']).toBe('0')
  })

  it('GET /ongs/:ong_id/incidents returns incidents for that ong only', async () => {
    const mine = await createOng({ email: 'mine@ong.com' })
    const other = await createOng({ email: 'other@ong.com' })
    await createIncident(mine, { title: 'Mine' })
    await createIncident(other, { title: 'Other' })
    const r = await app.inject({ method: 'GET', url: `/ongs/${mine}/incidents?page=1` })
    expect(r.statusCode).toBe(200)
    const body = r.json()
    expect(body).toHaveLength(1)
    expect(body[0].title).toBe('Mine')
    expect(r.headers['x-total-count']).toBe('1')
  })
})
