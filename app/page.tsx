import { redirect } from 'next/navigation'
import { getIdentity } from '@/lib/identity'
import { MartinApp } from '@/components/martin/martin-app'
export default async function Page() {
  const identity = await getIdentity()
  if (!identity) redirect('/sign-in')
  return <MartinApp name={identity.profile?.displayName ?? identity.user.name} profile={identity.profile?.slug ?? null} mockAvailable={process.env.NODE_ENV === 'development'} />
}
