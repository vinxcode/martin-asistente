import { getIdentity } from '@/lib/identity'
import { db } from '@/lib/db'
import { conversations, messages } from '@/lib/db/schema'
import { and, asc, eq } from 'drizzle-orm'
import { findOwnedConversation } from '@/lib/conversations'
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const identity = await getIdentity()
  if (!identity) return Response.json({ error: 'No autorizado' }, { status: 401 })
  if (!identity.profile) return Response.json({ error: 'No encontrado' }, { status: 404 })
  const { id } = await params
  if (!await findOwnedConversation(id, { userId: identity.user.id, profileId: identity.profile.id })) return Response.json({ error: 'No encontrado' }, { status: 404 })
  const rows = await db.select({ id: messages.id, role: messages.role, text: messages.text, audioUrl: messages.audioUrl, createdAt: messages.createdAt }).from(messages).innerJoin(conversations, eq(messages.conversationId, conversations.id)).where(and(eq(conversations.id, id), eq(conversations.userId, identity.user.id), eq(conversations.martinProfileId, identity.profile.id))).orderBy(asc(messages.createdAt))
  return Response.json(rows)
}
