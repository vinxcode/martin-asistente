import { getIdentity } from '@/lib/identity'
import { db } from '@/lib/db'
import { conversations } from '@/lib/db/schema'
import { and, desc, eq } from 'drizzle-orm'
export async function GET() {
  const identity = await getIdentity()
  if (!identity) return Response.json({ error: 'No autorizado' }, { status: 401 })
  if (!identity.profile) return Response.json({ error: 'No tienes un perfil de Martin asignado' }, { status: 403 })
  const rows = await db.select().from(conversations).where(and(eq(conversations.userId, identity.user.id), eq(conversations.martinProfileId, identity.profile.id))).orderBy(desc(conversations.updatedAt))
  return Response.json(rows)
}
