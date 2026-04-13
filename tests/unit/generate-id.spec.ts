import { describe, it, expect } from 'vitest'
import { generateOngId } from '../../src/utils/generate-id.js'

describe('generateOngId', () => {
  it('produces an 8-character hex string', () => {
    const id = generateOngId()
    expect(id).toHaveLength(8)
    expect(id).toMatch(/^[0-9A-Fa-f]{8}$/)
  })

  it('produces uppercase hex', () => {
    const id = generateOngId()
    expect(id).toBe(id.toUpperCase())
  })

  it('produces unique values across many calls', () => {
    const ids = new Set(Array.from({ length: 500 }, generateOngId))
    expect(ids.size).toBe(500)
  })
})
