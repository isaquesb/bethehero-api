import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import * as incidentService from '../services/incident.service.js'
import { readAuthOngId } from './_helpers.js'

export const incidentRoutes: FastifyPluginAsyncZod = async (app) => {

  // GET /incidents?page=N
  app.get('/', {
    schema: {
      querystring: z.object({ page: z.coerce.number().int().min(1).default(1) }),
    },
  }, async (request, reply) => {
    const { page } = request.query
    const { data, total } = await incidentService.listIncidents(page)
    reply.header('X-Total-Count', String(total))
    return data
  })

  // POST /incidents — status 200 (parity), body { id: number }
  app.post('/', {
    schema: {
      body: z.object({
        title:       z.string().min(1),
        description: z.string().min(1),
        value:       z.union([z.number(), z.string()]),
      }),
    },
  }, async (request) => {
    const ongId = readAuthOngId(request)
    const id = await incidentService.createIncident(ongId, request.body)
    return { id }  // 200 default — do NOT reply.status(201)
  })

  // DELETE /incidents/:id — 204 No Content on success
  app.delete('/:id', {
    schema: {
      params: z.object({ id: z.coerce.number().int().positive() }),
    },
  }, async (request, reply) => {
    const ongId = readAuthOngId(request)
    const { id } = request.params
    await incidentService.deleteIncident(ongId, id)
    return reply.status(204).send()
  })
}
