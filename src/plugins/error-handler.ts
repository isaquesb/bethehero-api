import fp from 'fastify-plugin'
import { hasZodFastifySchemaValidationErrors, isResponseSerializationError } from 'fastify-type-provider-zod'
import { HttpError } from '../errors/http-errors.js'

export default fp(async (app) => {
  app.setErrorHandler((error, _request, reply) => {
    // 1. Zod validation error on request body/params/query
    if (hasZodFastifySchemaValidationErrors(error)) {
      const firstIssue = error.validation?.[0]
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: firstIssue?.message ?? 'Validation error',
        issues: error.validation,
      })
    }

    // 2. Response serialization failure
    if (isResponseSerializationError(error)) {
      app.log.error(error, 'Response serialization failed')
      return reply.status(500).send({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Response serialization failed',
      })
    }

    // 3. Our HttpError classes — legacy-shaped { error: message }
    if (error instanceof HttpError) {
      return reply.status(error.statusCode).send({ error: error.message })
    }

    // 4. Anything else with a statusCode (Fastify built-ins) — legacy shape
    if (typeof (error as { statusCode?: number }).statusCode === 'number') {
      const sc = (error as { statusCode: number }).statusCode
      const msg = error instanceof Error ? error.message : String(error)
      return reply.status(sc).send({ error: msg })
    }

    // 5. Unexpected
    app.log.error(error)
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'An unexpected error occurred',
    })
  })
})
