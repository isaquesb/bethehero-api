import fp from 'fastify-plugin'
import cors from '@fastify/cors'

export default fp(async (app) => {
  await app.register(cors, {
    origin: '*',  // parity with legacy Express cors() — open to all origins (REQ-API-12)
  })
})
