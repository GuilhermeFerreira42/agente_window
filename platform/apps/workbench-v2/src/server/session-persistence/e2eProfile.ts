import { createHmac } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import { resolve } from 'node:path'

export const E2E_PROFILE_PATH = '/api/e2e/profile'

export async function e2eProfileProof(
  token: string | undefined,
  dataDirectory: string | undefined,
  challenge: string | null,
): Promise<string | undefined> {
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !dataDirectory?.trim()
    || !challenge || !/^[a-f0-9]{32}$/.test(challenge)) return undefined
  try {
    const directory = await realpath(resolve(dataDirectory.trim()))
    return createHmac('sha256', Buffer.from(token, 'hex'))
      .update(JSON.stringify([challenge, directory])).digest('hex')
  } catch {
    return undefined
  }
}
