import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import * as authService from '../services/auth.service.js'
import { BadRequestError, NotFoundError } from '../errors/http-errors.js'
import { readAuthOngId } from './_helpers.js'

export const authRoutes: FastifyPluginAsyncZod = async (app) => {

  // POST /auth/login — body { email } (NOT { id })
  app.post('/login', {
    schema: {
      // Use a permissive schema so empty string reaches the handler,
      // then return the legacy { error: "Empty email" } 400 manually.
      body: z.object({ email: z.string() }),
    },
  }, async (request) => {
    const { email } = request.body
    if (!email || email.trim() === '') {
      throw new BadRequestError('Empty email')
    }
    const profile = await authService.loginByEmail(email)
    if (!profile) {
      throw new NotFoundError('User not found')
    }
    return profile
  })

  // GET /auth/user — Authorization header is raw ong_id (no Bearer)
  app.get('/user', async (request) => {
    const ongId = readAuthOngId(request)
    const profile = await authService.getOngForAuth(ongId)
    if (!profile) {
      throw new NotFoundError('User not found')
    }
    return profile
  })
}
