import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import * as profileService from '../services/profile.service.js'
import { readAuthOngId } from './_helpers.js'

export const profileRoutes: FastifyPluginAsyncZod = async (app) => {

  // GET /profile/incidents?page=N
  app.get('/incidents', {
    schema: {
      querystring: z.object({ page: z.coerce.number().int().min(1).default(1) }),
    },
  }, async (request, reply) => {
    const ongId = readAuthOngId(request)
    const { page } = request.query
    const { data, total } = await profileService.listProfileIncidents(ongId, page)
    reply.header('X-Total-Count', String(total))
    return data
  })
}
