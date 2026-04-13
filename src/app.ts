import fastify, { type FastifyInstance } from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import corsPlugin from './plugins/cors.js'
import errorHandlerPlugin from './plugins/error-handler.js'
import { ongRoutes } from './routes/ongs.js'
import { authRoutes } from './routes/auth.js'
import { incidentRoutes } from './routes/incidents.js'
import { profileRoutes } from './routes/profile.js'

export function buildApp(): FastifyInstance {
  const app = fastify({
    logger: process.env.NODE_ENV === 'test'
      ? false
      : { level: 'info' },
  })

  // Zod type provider — must be set BEFORE any route registration
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  // Cross-cutting plugins (cors and error-handler both use fastify-plugin wrapper)
  app.register(corsPlugin)
  app.register(errorHandlerPlugin)

  // Domain routes
  app.register(authRoutes,     { prefix: '/auth' })
  app.register(ongRoutes,      { prefix: '/ongs' })
  app.register(incidentRoutes, { prefix: '/incidents' })
  app.register(profileRoutes,  { prefix: '/profile' })

  return app
}
