import 'server-only'

export type HermesTurn = {
  profileSlug: string
  kind: 'text' | 'voice'
  text?: string
  audio?: File
}

export function mockEnabled() {
  return process.env.NODE_ENV === 'development' && process.env.HERMES_MOCK === 'true'
}

export async function hermesTurn({ profileSlug, kind }: HermesTurn) {
  if (profileSlug !== 'default' && profileSlug !== 'esposa') {
    throw new Error('Perfil de Hermes inválido')
  }
  if (!mockEnabled()) return null
  return {
    transcript: kind === 'voice' ? 'Audio recibido en modo de prueba (sin transcripción).' : undefined,
    reply_text: 'Esta es una respuesta de prueba. Hermes todavía no está conectado.',
    audio_url: null,
    mock: true,
  }
}
