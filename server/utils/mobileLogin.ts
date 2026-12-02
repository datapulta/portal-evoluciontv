import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, lte } from 'drizzle-orm'
import { useDb } from '../database'
import { portalMobileLoginCodes, portalUsers } from '../database/schema'

function hashCode(code: string) {
  return createHash('sha256').update(code).digest('hex')
}

export async function issueMobileLoginCode(userId: string, challenge: string) {
  const code = randomBytes(32).toString('base64url')
  const now = new Date()
  const db = useDb()
  await db.delete(portalMobileLoginCodes).where(lte(portalMobileLoginCodes.expiresAt, now))
  await db.insert(portalMobileLoginCodes).values({
    codeHash: hashCode(code),
    challenge,
    userId,
    expiresAt: new Date(now.getTime() + 120_000),
  })
  return code
}

export async function exchangeMobileLoginCode(code: string, verifier: string) {
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  return useDb().transaction(async (tx) => {
    const [login] = await tx.delete(portalMobileLoginCodes)
      .where(and(
        eq(portalMobileLoginCodes.codeHash, hashCode(code)),
        eq(portalMobileLoginCodes.challenge, challenge),
        gt(portalMobileLoginCodes.expiresAt, new Date()),
      ))
      .returning({ userId: portalMobileLoginCodes.userId })
    if (!login) return null

    const [user] = await tx.select({
      id: portalUsers.id,
      name: portalUsers.name,
      email: portalUsers.email,
      avatarUrl: portalUsers.avatarUrl,
    }).from(portalUsers)
      .where(and(eq(portalUsers.id, login.userId), eq(portalUsers.isActive, true)))
      .limit(1)
    return user ?? null
  })
}
