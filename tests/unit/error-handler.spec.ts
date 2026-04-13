import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fastify, { FastifyInstance } from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import { z } from 'zod'
import errorHandlerPlugin from '../../src/plugins/error-handler.js'
import { BadRequestError, NotFoundError, UnauthorizedError } from '../../src/errors/http-errors.js'

describe('error-handler plugin', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = fastify({ logger: false })
    app.setValidatorCompiler(validatorCompiler)
    app.setSerializerCompiler(serializerCompiler)
    await app.register(errorHandlerPlugin)

    app.get('/throw/bad-request', async () => { throw new BadRequestError('boom') })
    app.get('/throw/not-found', async () => { throw new NotFoundError('missing') })
    app.get('/throw/unauthorized', async () => { throw new UnauthorizedError('Operation not permitted.') })
    app.get('/throw/generic', async () => { throw new Error('kaboom') })
    app.get('/throw/with-status', async () => {
      const e: Error & { statusCode?: number } = new Error('fastify style')
      e.statusCode = 418
      throw e
    })
    app.post('/zod', {
      schema: { body: z.object({ n: z.number() }) },
    }, async () => ({ ok: true }))

    await app.ready()
  })

  afterAll(async () => { await app.close() })

  it('BadRequestError → 400 { error: message }', async () => {
    const r = await app.inject({ method: 'GET', url: '/throw/bad-request' })
    expect(r.statusCode).toBe(400)
    expect(r.json()).toEqual({ error: 'boom' })
  })

  it('NotFoundError → 404 { error: message }', async () => {
    const r = await app.inject({ method: 'GET', url: '/throw/not-found' })
    expect(r.statusCode).toBe(404)
    expect(r.json()).toEqual({ error: 'missing' })
  })

  it('UnauthorizedError → 401 with trailing-period message preserved', async () => {
    const r = await app.inject({ method: 'GET', url: '/throw/unauthorized' })
    expect(r.statusCode).toBe(401)
    expect(r.json()).toEqual({ error: 'Operation not permitted.' })
  })

  it('Fastify-style error (statusCode property) → same { error } shape', async () => {
    const r = await app.inject({ method: 'GET', url: '/throw/with-status' })
    expect(r.statusCode).toBe(418)
    expect(r.json()).toEqual({ error: 'fastify style' })
  })

  it('generic Error → 500 structured body', async () => {
    const r = await app.inject({ method: 'GET', url: '/throw/generic' })
    expect(r.statusCode).toBe(500)
    expect(r.json()).toMatchObject({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    })
  })

  it('Zod body validation → 400 { statusCode, error, message, issues }', async () => {
    const r = await app.inject({ method: 'POST', url: '/zod', payload: { n: 'not-a-number' } })
    expect(r.statusCode).toBe(400)
    const body = r.json()
    expect(body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: expect.any(String),
    })
    expect(body.issues).toBeDefined()
    expect(Array.isArray(body.issues)).toBe(true)
  })
})
