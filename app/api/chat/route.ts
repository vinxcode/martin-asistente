import { getIdentity } from '@/lib/identity'
import { hermesTurn } from '@/lib/hermes'
import { findOwnedConversation, saveTurn } from '@/lib/conversations'
import { hasTrustedRequestOrigin } from '@/lib/request-origin'

export async function POST(request: Request) {
  const identity = await getIdentity()
  if (!identity) return Response.json({ error: 'No autorizado' }, { status: 401 })
  if (!identity.profile) return Response.json({ error: 'No tienes un perfil de Martin asignado' }, { status: 403 })
  if (!hasTrustedRequestOrigin(request)) return Response.json({ error: 'Origen no permitido' }, { status: 403 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !['text', 'conversation_id'].includes(key)) || typeof body.text !== 'string' || !body.text.trim() || body.text.length > 4000 || (body.conversation_id !== undefined && (typeof body.conversation_id !== 'string' || body.conversation_id.length < 1 || body.conversation_id.length > 100))) {
    return Response.json({ error: 'Mensaje inválido' }, { status: 400 })
  }
  const owner = { userId: identity.user.id, profileId: identity.profile.id }
  if (body.conversation_id && !await findOwnedConversation(body.conversation_id, owner)) return Response.json({ error: 'Conversación no encontrada' }, { status: 404 })
  if (identity.profile.slug !== 'default' && identity.profile.slug !== 'esposa') return Response.json({ error: 'Perfil de Martin inválido' }, { status: 403 })
  const text = body.text.trim()
  const result = await hermesTurn({ profileSlug: identity.profile.slug, kind: 'text', text })
  if (!result) return Response.json({ error: 'Hermes no está conectado' }, { status: 503 })
  const conversation_id = await saveTurn(owner, body.conversation_id, text, result.reply_text)
  return Response.json({ ...result, conversation_id })
}
