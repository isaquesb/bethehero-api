import { describe, it, expect, beforeEach } from 'vitest'
import * as profileService from '../../src/services/profile.service.js'
import { clearDatabase, createOng, createIncident } from '../helpers/factories.js'

describe('profile.service', () => {
  beforeEach(async () => { await clearDatabase() })

  it('listProfileIncidents scopes to ong_id', async () => {
    const mine = await createOng({ email: 'mine@o.com' })
    const other = await createOng({ email: 'other@o.com' })
    await createIncident(mine, { title: 'Mine A' })
    await createIncident(mine, { title: 'Mine B' })
    await createIncident(other, { title: 'Not Mine' })

    const { data, total } = await profileService.listProfileIncidents(mine, 1)
    expect(total).toBe(2)
    expect(data).toHaveLength(2)
    expect(data.map((r) => r.title).sort()).toEqual(['Mine A', 'Mine B'])
  })

  it('listProfileIncidents returns empty for ong with no incidents', async () => {
    const o = await createOng()
    const { data, total } = await profileService.listProfileIncidents(o, 1)
    expect(data).toEqual([])
    expect(total).toBe(0)
  })

  it('listProfileIncidents returns correct total for paginated result', async () => {
    const o = await createOng()
    for (let i = 0; i < 12; i++) {
      await createIncident(o, { title: `Item ${i}` })
    }
    const p1 = await profileService.listProfileIncidents(o, 1)
    expect(p1.total).toBe(12)
    expect(p1.data).toHaveLength(10)

    const p2 = await profileService.listProfileIncidents(o, 2)
    expect(p2.total).toBe(12)
    expect(p2.data).toHaveLength(2)
  })
})
