import { getIdentity } from '@/lib/identity'
import { mockTurn } from '@/lib/hermes'
export async function POST(request: Request) {
  const identity = await getIdentity()
  if (!identity) return Response.json({ error: 'No autorizado' }, { status: 401 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body.text !== 'string' || !body.text.trim() || body.text.length > 4000) return Response.json({ error: 'Mensaje inválido' }, { status: 400 })
  const result = await mockTurn('text')
  if (!result) return Response.json({ error: 'Hermes no está conectado' }, { status: 503 })
  return Response.json({ ...result, conversation_id: null })
}
