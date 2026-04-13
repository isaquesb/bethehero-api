import type { FastifyRequest } from 'fastify'
import { BadRequestError } from '../errors/http-errors.js'

export function readAuthOngId(request: FastifyRequest): string {
  const header = request.headers.authorization
  if (!header || header.trim() === '') {
    throw new BadRequestError('Empty Authorization')
  }
  return header.trim()
}
