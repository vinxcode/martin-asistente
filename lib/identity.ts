import 'server-only'
import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { martinProfiles } from '@/lib/db/schema'

export async function getIdentity() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const [profile] = await db.select().from(martinProfiles).where(eq(martinProfiles.userId, session.user.id)).limit(1)
  return { user: session.user, profile: profile ?? null }
}
