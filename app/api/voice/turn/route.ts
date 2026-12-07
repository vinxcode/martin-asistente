import { getIdentity } from '@/lib/identity'
import { hermesTurn } from '@/lib/hermes'
import { findOwnedConversation, saveTurn } from '@/lib/conversations'
import { hasTrustedRequestOrigin } from '@/lib/request-origin'

export async function POST(request: Request) {
  const identity = await getIdentity()
  if (!identity) return Response.json({ error: 'No autorizado' }, { status: 401 })
  if (!identity.profile) return Response.json({ error: 'No tienes un perfil de Martin asignado' }, { status: 403 })
  if (!hasTrustedRequestOrigin(request)) return Response.json({ error: 'Origen no permitido' }, { status: 403 })
  if (Number(request.headers.get('content-length') || 0) > 8_000_000) return Response.json({ error: 'Audio demasiado grande' }, { status: 413 })
  const form = await request.formData().catch(() => null)
  if (!form || Array.from(form.keys()).some(key => !['audio', 'conversation_id'].includes(key)) || form.getAll('audio').length !== 1 || form.getAll('conversation_id').length > 1) return Response.json({ error: 'Audio inválido' }, { status: 400 })
  const audio = form.get('audio')
  const conversationId = form.get('conversation_id')
  if (!(audio instanceof File) || !audio.size || audio.size > 7_000_000 || !audio.type.startsWith('audio/') || (conversationId !== null && (typeof conversationId !== 'string' || !conversationId.length || conversationId.length > 100))) return Response.json({ error: 'Audio inválido' }, { status: 400 })
  const owner = { userId: identity.user.id, profileId: identity.profile.id }
  if (typeof conversationId === 'string' && !await findOwnedConversation(conversationId, owner)) return Response.json({ error: 'Conversación no encontrada' }, { status: 404 })
  if (identity.profile.slug !== 'default' && identity.profile.slug !== 'esposa') return Response.json({ error: 'Perfil de Martin inválido' }, { status: 403 })
  const result = await hermesTurn({ profileSlug: identity.profile.slug, kind: 'voice', audio })
  if (!result) return Response.json({ error: 'Hermes no está conectado' }, { status: 503 })
  const conversation_id = await saveTurn(owner, conversationId ?? undefined, result.transcript ?? '[Audio sin transcripción]', result.reply_text)
  return Response.json({ ...result, conversation_id })
}
