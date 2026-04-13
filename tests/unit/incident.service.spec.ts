import { describe, it, expect, beforeEach } from 'vitest'
import * as incidentService from '../../src/services/incident.service.js'
import { NotFoundError, UnauthorizedError } from '../../src/errors/http-errors.js'
import { clearDatabase, createOng, createIncident } from '../helpers/factories.js'

describe('incident.service', () => {
  beforeEach(async () => { await clearDatabase() })

  it('listIncidents returns rows with nested ong and total count', async () => {
    const o = await createOng()
    await createIncident(o, { title: 'A', value: '10.00' })
    await createIncident(o, { title: 'B', value: '20.50' })
    const { data, total } = await incidentService.listIncidents(1)
    expect(total).toBe(2)
    expect(data).toHaveLength(2)
    for (const row of data) {
      expect(row.ong).toBeDefined()
      expect(row.ong).not.toHaveProperty('updated_at')
      expect(typeof row.value).toBe('string')
    }
  })

  it('listIncidents paginates at 10 per page', async () => {
    const o = await createOng()
    for (let i = 0; i < 11; i++) await createIncident(o, { title: `T${i}` })
    const p1 = await incidentService.listIncidents(1)
    expect(p1.data).toHaveLength(10)
    expect(p1.total).toBe(11)
  })

  it('listIncidents returns empty list when no incidents', async () => {
    const { data, total } = await incidentService.listIncidents(1)
    expect(data).toEqual([])
    expect(total).toBe(0)
  })

  it('listIncidentsForOng scopes to the given ong_id', async () => {
    const mine = await createOng({ email: 'mine@o.com' })
    const other = await createOng({ email: 'other@o.com' })
    await createIncident(mine, { title: 'Mine' })
    await createIncident(other, { title: 'Not Mine' })
    const { data, total } = await incidentService.listIncidentsForOng(mine, 1)
    expect(total).toBe(1)
    expect(data).toHaveLength(1)
    expect(data[0].title).toBe('Mine')
  })

  it('listIncidentsForOng returns empty for ong with no incidents', async () => {
    const o = await createOng()
    const { data, total } = await incidentService.listIncidentsForOng(o, 1)
    expect(data).toEqual([])
    expect(total).toBe(0)
  })

  it('createIncident accepts number value and stores as string', async () => {
    const o = await createOng()
    const id = await incidentService.createIncident(o, { title: 'X', description: 'Y', value: 42.75 })
    expect(typeof id).toBe('number')
    const { data } = await incidentService.listIncidents(1)
    expect(data.find((r) => r.id === id)?.value).toBe('42.75')
  })

  it('createIncident accepts string value and preserves it', async () => {
    const o = await createOng()
    await incidentService.createIncident(o, { title: 'X', description: 'Y', value: '999.99' })
    const { data } = await incidentService.listIncidents(1)
    expect(data[0].value).toBe('999.99')
  })

  it('deleteIncident throws NotFoundError for missing id', async () => {
    const o = await createOng()
    await expect(incidentService.deleteIncident(o, 999999)).rejects.toBeInstanceOf(NotFoundError)
  })

  it('deleteIncident throws UnauthorizedError with exact message for wrong owner', async () => {
    const owner = await createOng({ email: 'owner@o.com' })
    const other = await createOng({ email: 'other@o.com' })
    const id = await createIncident(owner)
    await expect(incidentService.deleteIncident(other, id)).rejects.toThrow('Operation not permitted.')
    await expect(incidentService.deleteIncident(other, id)).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('deleteIncident actually deletes the row on success', async () => {
    const owner = await createOng()
    const id = await createIncident(owner)
    await incidentService.deleteIncident(owner, id)
    const { data, total } = await incidentService.listIncidents(1)
    expect(total).toBe(0)
    expect(data).toEqual([])
  })
})
