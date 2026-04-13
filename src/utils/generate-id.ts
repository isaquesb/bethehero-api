import crypto from 'node:crypto'

/**
 * Generates an 8-character uppercase hex string for bth_ong.id.
 * Matches the legacy OngRepository.generateId exactly:
 *   crypto.randomBytes(4).toString('HEX')
 * which produces 4 bytes → 8 uppercase hex chars.
 */
export function generateOngId(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase()
}
