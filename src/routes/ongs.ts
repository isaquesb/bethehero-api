import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import * as ongService from '../services/ong.service.js'

export const ongRoutes: FastifyPluginAsyncZod = async (app) => {

  // GET /ongs?page=N
  app.get('/', {
    schema: {
      querystring: z.object({ page: z.coerce.number().int().min(1).default(1) }),
    },
  }, async (request, reply) => {
    const { page } = request.query
    const { data, total } = await ongService.listOngs(page)
    reply.header('X-Total-Count', String(total))
    return data
  })

  // POST /ongs — status 200 (parity), body { id }
  app.post('/', {
    schema: {
      body: z.object({
        name:      z.string().min(1),
        email:     z.string().email(),
        cellphone: z.string().min(10).max(15),
        city:      z.string().min(1).max(50),
        uf:        z.string().length(2),
      }),
    },
  }, async (request) => {
    const id = await ongService.createOng(request.body)
    return { id }  // 200 default — do NOT reply.status(201)
  })

  // GET /ongs/:ong_id/incidents?page=N
  app.get('/:ong_id/incidents', {
    schema: {
      params:      z.object({ ong_id: z.string() }),
      querystring: z.object({ page: z.coerce.number().int().min(1).default(1) }),
    },
  }, async (request, reply) => {
    const { ong_id } = request.params
    const { page } = request.query
    const { data, total } = await ongService.getOngIncidents(ong_id, page)
    reply.header('X-Total-Count', String(total))
    return data
  })
}
