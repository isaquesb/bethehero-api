import { describe, it, expect, beforeEach } from 'vitest'
import * as ongService from '../../src/services/ong.service.js'
import { clearDatabase, createOng } from '../helpers/factories.js'

describe('ong.service', () => {
  beforeEach(async () => { await clearDatabase() })

  it('createOng inserts a row and returns 8-char hex id', async () => {
    const id = await ongService.createOng({
      name: 'X', email: 'x@x.com', cellphone: '11999998888', city: 'SP', uf: 'SP',
    })
    expect(id).toMatch(/^[0-9A-Fa-f]{8}$/)
  })

  it('listOngs returns empty when no ongs', async () => {
    const { data, total } = await ongService.listOngs(1)
    expect(data).toEqual([])
    expect(total).toBe(0)
  })

  it('listOngs paginates at 10 per page', async () => {
    for (let i = 0; i < 12; i++) {
      await createOng({ email: `o${i}@o.com` })
    }
    const p1 = await ongService.listOngs(1)
    expect(p1.data).toHaveLength(10)
    expect(p1.total).toBe(12)
    const p2 = await ongService.listOngs(2)
    expect(p2.data).toHaveLength(2)
    expect(p2.total).toBe(12)
  })

  it('listOngs response items do not contain updated_at', async () => {
    await createOng()
    const { data } = await ongService.listOngs(1)
    for (const row of data) {
      expect(row).not.toHaveProperty('updated_at')
    }
  })

  it('listOngs created_at is an ISO string', async () => {
    await createOng()
    const { data } = await ongService.listOngs(1)
    expect(data[0].created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('getOngIncidents delegates to incident service and returns paginated result', async () => {
    const ongId = await createOng()
    const { data, total } = await ongService.getOngIncidents(ongId, 1)
    expect(Array.isArray(data)).toBe(true)
    expect(typeof total).toBe('number')
    expect(total).toBe(0)
  })
})
