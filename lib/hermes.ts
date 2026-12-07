import 'server-only'

// Replace this development-only adapter with the authenticated Hermes gateway.
export async function mockTurn(kind: 'voice' | 'text') {
  if (process.env.NODE_ENV !== 'development') return null
  return { transcript: kind === 'voice' ? 'Audio recibido en modo de prueba (sin transcripción).' : undefined, reply_text: 'Esta es una respuesta de prueba. Hermes todavía no está conectado.', audio_url: null, mock: true }
}
