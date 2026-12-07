import 'server-only'
import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { conversations, martinProfiles, messages } from '@/lib/db/schema'

type Owner = { userId: string; profileId: string }

export async function findOwnedConversation(id: string, owner: Owner) {
  const [conversation] = await db.select({ id: conversations.id }).from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, owner.userId), eq(conversations.martinProfileId, owner.profileId))).limit(1)
  return conversation ?? null
}

export async function saveTurn(owner: Owner, conversationId: string | undefined, userText: string, replyText: string) {
  return db.transaction(async tx => {
    const [profile] = await tx.select({ id: martinProfiles.id }).from(martinProfiles)
      .where(and(eq(martinProfiles.id, owner.profileId), eq(martinProfiles.userId, owner.userId))).limit(1)
    if (!profile) throw new Error('Perfil no asignado')

    let id = conversationId
    if (id) {
      const [updated] = await tx.update(conversations).set({ updatedAt: new Date() })
        .where(and(eq(conversations.id, id), eq(conversations.userId, owner.userId), eq(conversations.martinProfileId, owner.profileId)))
        .returning({ id: conversations.id })
      if (!updated) throw new Error('Conversación no encontrada')
    } else {
      id = randomUUID()
      await tx.insert(conversations).values({ id, userId: owner.userId, martinProfileId: owner.profileId, title: userText.slice(0, 100) })
    }
    const now = Date.now()
    await tx.insert(messages).values([
      { id: randomUUID(), conversationId: id, role: 'user', text: userText, createdAt: new Date(now) },
      { id: randomUUID(), conversationId: id, role: 'assistant', text: replyText, createdAt: new Date(now + 1) },
    ])
    return id
  })
}
