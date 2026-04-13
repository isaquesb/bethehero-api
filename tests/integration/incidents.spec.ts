import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { clearDatabase, createOng, createIncident } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/incidents integration', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  it('GET /incidents returns empty when no incidents', async () => {
    const r = await app.inject({ method: 'GET', url: '/incidents?page=1' })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toEqual([])
    expect(r.headers['x-total-count']).toBe('0')
  })

  it('GET /incidents?page=2 returns the 11th incident when there are 15', async () => {
    const o = await createOng()
    for (let i = 0; i < 15; i++) {
      await createIncident(o, { title: `Item ${i}`, value: '10.00' })
    }
    const page1 = await app.inject({ method: 'GET', url: '/incidents?page=1' })
    expect(page1.json()).toHaveLength(10)
    expect(page1.headers['x-total-count']).toBe('15')

    const page2 = await app.inject({ method: 'GET', url: '/incidents?page=2' })
    expect(page2.json()).toHaveLength(5)
    expect(page2.headers['x-total-count']).toBe('15')
  })

  it('POST /incidents rejects missing authorization with "Empty Authorization"', async () => {
    const r = await app.inject({
      method: 'POST',
      url: '/incidents',
      payload: { title: 'X', description: 'Y', value: 10 },
    })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toEqual({ error: 'Empty Authorization' })
  })

  it('POST /incidents accepts string value', async () => {
    const o = await createOng()
    const r = await app.inject({
      method: 'POST',
      url: '/incidents',
      headers: { authorization: o },
      payload: { title: 'X', description: 'Y', value: '55.25' },
    })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toMatchObject({ id: expect.any(Number) })
  })

  it('POST /incidents accepts numeric value', async () => {
    const o = await createOng()
    const r = await app.inject({
      method: 'POST',
      url: '/incidents',
      headers: { authorization: o },
      payload: { title: 'X', description: 'Y', value: 99.50 },
    })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toMatchObject({ id: expect.any(Number) })
  })

  it('DELETE /incidents/:id returns 204 on success', async () => {
    const o = await createOng()
    const id = await createIncident(o)
    const r = await app.inject({
      method: 'DELETE',
      url: `/incidents/${id}`,
      headers: { authorization: o },
    })
    expect(r.statusCode).toBe(204)
  })

  it('DELETE /incidents/:id returns 404 { error: "Register not found" } for unknown id', async () => {
    const o = await createOng()
    const r = await app.inject({
      method: 'DELETE',
      url: '/incidents/999999',
      headers: { authorization: o },
    })
    expect(r.statusCode).toBe(404)
    expect(r.json()).toEqual({ error: 'Register not found' })
  })

  it('DELETE /incidents/:id returns 401 { error: "Operation not permitted." } for wrong owner', async () => {
    const owner = await createOng({ email: 'owner@o.com' })
    const other = await createOng({ email: 'other@o.com' })
    const id = await createIncident(owner)
    const r = await app.inject({
      method: 'DELETE',
      url: `/incidents/${id}`,
      headers: { authorization: other },
    })
    expect(r.statusCode).toBe(401)
    expect(r.json()).toEqual({ error: 'Operation not permitted.' })
  })

  it('GET /incidents value field is always a string even for whole numbers', async () => {
    const o = await createOng()
    await createIncident(o, { value: '100' })
    const r = await app.inject({ method: 'GET', url: '/incidents?page=1' })
    const body = r.json()
    expect(typeof body[0].value).toBe('string')
  })

  it('GET /incidents defaults to page=1 when missing query param', async () => {
    const o = await createOng()
    await createIncident(o)
    const r = await app.inject({ method: 'GET', url: '/incidents' })
    expect(r.statusCode).toBe(200)
    expect(r.headers['x-total-count']).toBe('1')
  })
})
