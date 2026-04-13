import { describe, it, expect, beforeEach } from 'vitest'
import * as authService from '../../src/services/auth.service.js'
import { clearDatabase, createOng } from '../helpers/factories.js'

describe('auth.service', () => {
  beforeEach(async () => { await clearDatabase() })

  it('loginByEmail returns profile for known email', async () => {
    const id = await createOng({ email: 'known@o.com', name: 'Known' })
    const profile = await authService.loginByEmail('known@o.com')
    expect(profile).toMatchObject({ id, email: 'known@o.com', name: 'Known' })
    expect(profile).not.toHaveProperty('updated_at')
  })

  it('loginByEmail returns null for unknown email', async () => {
    const profile = await authService.loginByEmail('nobody@o.com')
    expect(profile).toBeNull()
  })

  it('loginByEmail returns profile with ISO created_at', async () => {
    await createOng({ email: 'iso@o.com' })
    const profile = await authService.loginByEmail('iso@o.com')
    expect(profile?.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('getOngForAuth returns profile for valid ong_id', async () => {
    const id = await createOng()
    const profile = await authService.getOngForAuth(id)
    expect(profile?.id).toBe(id)
  })

  it('getOngForAuth returns null for unknown ong_id', async () => {
    const profile = await authService.getOngForAuth('DEADBEEF')
    expect(profile).toBeNull()
  })

  it('getOngForAuth does not include updated_at in result', async () => {
    const id = await createOng()
    const profile = await authService.getOngForAuth(id)
    expect(profile).not.toHaveProperty('updated_at')
  })
})
