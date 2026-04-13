import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { buildApp } from '../../src/app.js'
import { clearDatabase, createOng, createIncident } from '../helpers/factories.js'
import type { FastifyInstance } from 'fastify'

describe('/profile integration', () => {
  let app: FastifyInstance
  beforeAll(async () => { app = buildApp(); await app.ready() })
  afterAll(async () => { await app.close() })
  beforeEach(async () => { await clearDatabase() })

  it('GET /profile/incidents rejects missing Authorization with { error: "Empty Authorization" }', async () => {
    const r = await app.inject({ method: 'GET', url: '/profile/incidents?page=1' })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toEqual({ error: 'Empty Authorization' })
  })

  it('GET /profile/incidents returns 200 empty when authenticated ong has no incidents', async () => {
    const id = await createOng()
    const r = await app.inject({
      method: 'GET',
      url: '/profile/incidents?page=1',
      headers: { authorization: id },
    })
    expect(r.statusCode).toBe(200)
    expect(r.json()).toEqual([])
    expect(r.headers['x-total-count']).toBe('0')
  })

  it('GET /profile/incidents defaults page to 1 when missing', async () => {
    const id = await createOng()
    await createIncident(id)
    const r = await app.inject({
      method: 'GET',
      url: '/profile/incidents',
      headers: { authorization: id },
    })
    expect(r.statusCode).toBe(200)
    expect(r.headers['x-total-count']).toBe('1')
  })

  it('GET /profile/incidents returns only incidents for authenticated ong', async () => {
    const mine = await createOng({ email: 'mine@ong.com' })
    const other = await createOng({ email: 'other@ong.com' })
    await createIncident(mine, { title: 'My Incident' })
    await createIncident(other, { title: 'Not Mine' })
    const r = await app.inject({
      method: 'GET',
      url: '/profile/incidents?page=1',
      headers: { authorization: mine },
    })
    expect(r.statusCode).toBe(200)
    const body = r.json()
    expect(body).toHaveLength(1)
    expect(body[0].title).toBe('My Incident')
    expect(r.headers['x-total-count']).toBe('1')
  })

  it('GET /profile/incidents paginates correctly', async () => {
    const id = await createOng()
    for (let i = 0; i < 12; i++) {
      await createIncident(id, { title: `Incident ${i}` })
    }
    const page1 = await app.inject({
      method: 'GET',
      url: '/profile/incidents?page=1',
      headers: { authorization: id },
    })
    expect(page1.statusCode).toBe(200)
    expect(page1.json()).toHaveLength(10)
    expect(page1.headers['x-total-count']).toBe('12')

    const page2 = await app.inject({
      method: 'GET',
      url: '/profile/incidents?page=2',
      headers: { authorization: id },
    })
    expect(page2.statusCode).toBe(200)
    expect(page2.json()).toHaveLength(2)
    expect(page2.headers['x-total-count']).toBe('12')
  })
})
