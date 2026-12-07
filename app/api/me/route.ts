import { getIdentity } from '@/lib/identity'
export async function GET() {
  const identity = await getIdentity()
  if (!identity) return Response.json({ error: 'No autorizado' }, { status: 401 })
  return Response.json({ user: { id: identity.user.id, name: identity.user.name }, profile: identity.profile ? { displayName: identity.profile.displayName, slug: identity.profile.slug } : null })
}
