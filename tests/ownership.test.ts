import { beforeEach, expect, it, vi } from 'vitest'
import { PgDialect } from 'drizzle-orm/pg-core'
const { where } = vi.hoisted(() => ({ where: vi.fn() }))
vi.mock('server-only', () => ({}))
vi.mock('@/lib/db', () => ({ db: { select: () => ({ from: () => ({ where }) }) } }))
import { findOwnedConversation } from '@/lib/conversations'

beforeEach(() => where.mockReturnValue({ limit: async () => [] }))
it('la consulta de propiedad exige id de conversación, usuario y perfil', async () => {
  await findOwnedConversation('conversation-id', { userId: 'user-id', profileId: 'profile-id' })
  const query = new PgDialect().sqlToQuery(where.mock.calls[0][0])
  expect(query.sql).toContain('"conversations"."id"')
  expect(query.sql).toContain('"conversations"."user_id"')
  expect(query.sql).toContain('"conversations"."martin_profile_id"')
  expect(query.params).toEqual(['conversation-id', 'user-id', 'profile-id'])
})
