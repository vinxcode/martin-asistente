import { redirect } from 'next/navigation'
import { and, asc, desc, eq } from 'drizzle-orm'
import { getIdentity } from '@/lib/identity'
import { db } from '@/lib/db'
import { conversations, messages } from '@/lib/db/schema'
import { MartinApp } from '@/components/martin/martin-app'

export default async function Page() {
  const identity = await getIdentity()
  if (!identity) redirect('/sign-in')
  let conversationId: string | null = null
  let entries: { role: 'user' | 'assistant'; text: string }[] = []
  if (identity.profile) {
    const [conversation] = await db.select({ id: conversations.id }).from(conversations)
      .where(and(eq(conversations.userId, identity.user.id), eq(conversations.martinProfileId, identity.profile.id)))
      .orderBy(desc(conversations.updatedAt)).limit(1)
    if (conversation) {
      conversationId = conversation.id
      const rows = await db.select({ role: messages.role, text: messages.text }).from(messages)
        .innerJoin(conversations, eq(messages.conversationId, conversations.id))
        .where(and(eq(conversations.id, conversation.id), eq(conversations.userId, identity.user.id), eq(conversations.martinProfileId, identity.profile.id)))
        .orderBy(asc(messages.createdAt))
      entries = rows.filter((row): row is { role: 'user' | 'assistant'; text: string } => row.role === 'user' || row.role === 'assistant')
    }
  }
  return <MartinApp name={identity.profile?.displayName ?? identity.user.name} profile={identity.profile?.slug ?? null} mockAvailable={process.env.NODE_ENV === 'development' && process.env.HERMES_MOCK === 'true'} initialEntries={entries} initialConversationId={conversationId} />
}
