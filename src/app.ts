import fastify, { type FastifyInstance } from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'

export function buildApp(): FastifyInstance {
  const app = fastify({ logger: false })  // silent during tests

  // Zod type provider — must be set before any route registration
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  // TODO(plan-05): register plugins + routes
  // Intentionally empty — contract tests will receive 404s until Plan 05 wires routes.

  return app
}
