import { getIdentity } from '@/lib/identity'
import { mockTurn } from '@/lib/hermes'
export async function POST(request: Request) {
  const identity = await getIdentity()
  if (!identity) return Response.json({ error: 'No autorizado' }, { status: 401 })
  if (Number(request.headers.get('content-length') || 0) > 8_000_000) return Response.json({ error: 'Audio demasiado grande' }, { status: 413 })
  const form = await request.formData().catch(() => null)
  const audio = form?.get('audio')
  if (!(audio instanceof File) || !audio.size || audio.size > 7_000_000 || !audio.type.startsWith('audio/')) return Response.json({ error: 'Audio inválido' }, { status: 400 })
  const result = await mockTurn('voice')
  if (!result) return Response.json({ error: 'Hermes no está conectado' }, { status: 503 })
  return Response.json({ ...result, conversation_id: null })
}
