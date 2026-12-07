'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

export function AuthForm() {
  const [signup, setSignup] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setPending(true)
    const data = new FormData(event.currentTarget)
    try {
      const email = String(data.get('email') || '').trim()
      const password = String(data.get('password') || '')
      const name = String(data.get('name') || '').trim()
      if (signup && !name) { setError('Introduce tu nombre para crear la cuenta.'); return }
      const result = signup ? await authClient.signUp.email({ email, password, name }) : await authClient.signIn.email({ email, password })
      if (result.error) { setError(signup ? 'No pudimos crear tu cuenta. Revisa tus datos o intenta iniciar sesión si ya tienes una cuenta.' : 'No pudimos iniciar sesión. Revisa tus datos e inténtalo de nuevo.'); return }
      router.push('/'); router.refresh()
    } catch { setError('No pudimos conectar. Comprueba tu conexión e inténtalo de nuevo.') } finally { setPending(false) }
  }
  return <main className="flex min-h-dvh flex-col px-6 sm:px-10">
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-border py-6"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full border border-primary/50 font-serif text-xl text-primary">M</span><span className="text-sm font-semibold tracking-[.22em]">MARTIN <span className="font-normal text-muted-foreground">LIVE</span></span></div><span className="flex items-center gap-2 text-xs tracking-wider text-muted-foreground"><LockKeyhole size={14}/> ESPACIO PRIVADO</span></header>
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 py-12 md:flex-row md:items-center md:justify-between md:gap-20">
      <div className="max-w-lg"><p className="mb-6 text-xs font-semibold uppercase tracking-[.22em] text-primary">Un momento para ti</p><h1 className="font-serif text-6xl leading-[.95] font-medium tracking-tight sm:text-7xl">Siempre a tu <em className="text-primary">servicio.</em></h1><p className="mt-7 max-w-sm text-base leading-relaxed text-muted-foreground">Un espacio tranquilo y privado para conversar con Martin, tu asistente personal.</p><div className="mt-10 flex items-center gap-3 text-sm text-muted-foreground"><span className="h-px w-10 bg-accent"/> HECHO PARA TU DÍA A DÍA</div></div>
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-7 sm:p-9"><p className="text-xs tracking-[.2em] text-accent">MARTIN LIVE</p><h2 className="mt-3 font-serif text-4xl">{signup ? 'Crear cuenta' : 'Bienvenido de nuevo'}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{signup ? 'Crea tu cuenta para comenzar.' : 'Inicia sesión para continuar tu conversación.'}</p>
        <form onSubmit={submit} className="mt-7 flex flex-col gap-5">{signup && <label className="flex flex-col gap-2 text-sm">Nombre<input name="name" required maxLength={100} autoComplete="name" className="h-12 rounded-lg border border-border bg-background px-4 text-foreground focus:border-primary" placeholder="Tu nombre" /></label>}<label className="flex flex-col gap-2 text-sm">Correo electrónico<input name="email" type="email" required maxLength={254} autoComplete="email" className="h-12 rounded-lg border border-border bg-background px-4 text-foreground focus:border-primary" placeholder="tu@correo.com" /></label><label className="flex flex-col gap-2 text-sm">Contraseña<input name="password" type="password" required minLength={8} maxLength={128} autoComplete={signup ? 'new-password' : 'current-password'} className="h-12 rounded-lg border border-border bg-background px-4 text-foreground focus:border-primary" placeholder="Al menos 8 caracteres" /></label>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<button disabled={pending} className="flex h-12 items-center justify-center gap-3 rounded-lg bg-primary font-semibold text-primary-foreground">{pending ? 'Un momento...' : signup ? 'Crear cuenta' : 'Entrar'} <ArrowRight size={18}/></button></form>
        <p className="mt-6 text-center text-sm text-muted-foreground">{signup ? '¿Ya tienes una cuenta?' : '¿Aún no tienes cuenta?'} <button type="button" onClick={() => { setSignup(!signup); setError('') }} className="min-h-11 text-primary underline underline-offset-4">{signup ? 'Inicia sesión' : 'Crear cuenta'}</button></p>
      </section>
    </div><footer className="mx-auto flex w-full max-w-6xl justify-between border-t border-border py-5 text-xs text-muted-foreground"><span>Tu espacio, a tu ritmo.</span><span>MARTIN LIVE</span></footer>
  </main>
}
