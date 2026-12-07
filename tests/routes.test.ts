import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getIdentity, findOwnedConversation, saveTurn, hermesTurn } = vi.hoisted(() => ({
  getIdentity: vi.fn(), findOwnedConversation: vi.fn(), saveTurn: vi.fn(), hermesTurn: vi.fn(),
}))
vi.mock('server-only', () => ({}))
vi.mock('@/lib/identity', () => ({ getIdentity }))
vi.mock('@/lib/conversations', () => ({ findOwnedConversation, saveTurn }))
vi.mock('@/lib/hermes', () => ({ hermesTurn }))
vi.mock('@/lib/db', () => ({ db: {} }))

import { POST as chat } from '@/app/api/chat/route'
import { POST as voice } from '@/app/api/voice/turn/route'
import { GET as readMessages } from '@/app/api/conversations/[id]/messages/route'

const kevin = { user: { id: 'kevin-id' }, profile: { id: 'kevin-profile', slug: 'default' } }
const madi = { user: { id: 'madi-id' }, profile: { id: 'madi-profile', slug: 'esposa' } }
function chatRequest(body: unknown, query = '') {
  return new Request(`http://localhost:3000/api/chat${query}`, { method: 'POST', headers: { 'Content-Type': 'application/json', origin: 'http://localhost:3000' }, body: JSON.stringify(body) })
}
function voiceRequest(profile?: string) {
  const form = new FormData()
  form.append('audio', new File(['audio'], 'audio.webm', { type: 'audio/webm' }))
  if (profile) form.append('profile', profile)
  return new Request('http://localhost:3000/api/voice/turn?profile=esposa', { method: 'POST', body: form })
}

describe('rutas protegidas', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    hermesTurn.mockResolvedValue({ reply_text: 'respuesta de prueba', mock: true })
    saveTurn.mockResolvedValue('real-conversation-id')
    findOwnedConversation.mockImplementation(async (id, owner) => (id === 'kevin-conversation' && owner.userId === 'kevin-id' && owner.profileId === 'kevin-profile') || (id === 'madi-conversation' && owner.userId === 'madi-id' && owner.profileId === 'madi-profile') ? { id } : null)
  })
  it('sin sesión devuelve 401 en chat, voz y lectura', async () => {
    getIdentity.mockResolvedValue(null)
    expect((await chat(chatRequest({ text: 'hola' }))).status).toBe(401)
    expect((await voice(voiceRequest())).status).toBe(401)
    expect((await readMessages(new Request('http://localhost'), { params: Promise.resolve({ id: 'x' }) })).status).toBe(401)
  })
  it('sin perfil devuelve 403 en chat y voz', async () => {
    getIdentity.mockResolvedValue({ user: kevin.user, profile: null })
    expect((await chat(chatRequest({ text: 'hola' }))).status).toBe(403)
    expect((await voice(voiceRequest())).status).toBe(403)
    expect(hermesTurn).not.toHaveBeenCalled()
  })
  it.each([[kevin, 'default'], [madi, 'esposa']] as const)('usa el perfil de la sesión y no la URL', async (identity, slug) => {
    getIdentity.mockResolvedValue(identity)
    const response = await chat(chatRequest({ text: 'hola' }, '?profile=otro'))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ conversation_id: 'real-conversation-id' })
    expect(hermesTurn).toHaveBeenCalledWith({ profileSlug: slug, kind: 'text', text: 'hola' })
    expect(saveTurn).toHaveBeenCalledWith({ userId: identity.user.id, profileId: identity.profile.id }, undefined, 'hola', 'respuesta de prueba')
  })
  it('rechaza el perfil en body y formulario', async () => {
    getIdentity.mockResolvedValue(kevin)
    expect((await chat(chatRequest({ text: 'hola', profile: 'esposa' }))).status).toBe(400)
    expect((await voice(voiceRequest('esposa'))).status).toBe(400)
    expect(hermesTurn).not.toHaveBeenCalled()
  })
  it.each([[kevin, 'madi-conversation'], [madi, 'kevin-conversation']] as const)('deniega leer y modificar la conversación ajena', async (identity, id) => {
    getIdentity.mockResolvedValue(identity)
    expect((await chat(chatRequest({ text: 'hola', conversation_id: id }))).status).toBe(404)
    expect((await readMessages(new Request('http://localhost'), { params: Promise.resolve({ id }) })).status).toBe(404)
    expect(saveTurn).not.toHaveBeenCalled()
  })
  it('permite continuar una conversación propia', async () => {
    getIdentity.mockResolvedValue(kevin)
    expect((await chat(chatRequest({ text: 'hola', conversation_id: 'kevin-conversation' }))).status).toBe(200)
    expect(saveTurn).toHaveBeenCalledWith({ userId: 'kevin-id', profileId: 'kevin-profile' }, 'kevin-conversation', 'hola', 'respuesta de prueba')
  })
  it('rechaza un origen distinto', async () => {
    getIdentity.mockResolvedValue(kevin)
    const request = new Request('http://localhost:3000/api/chat', { method: 'POST', headers: { origin: 'https://example.org' }, body: '{}' })
    expect((await chat(request)).status).toBe(403)
  })
  it('no guarda turnos cuando Hermes está desconectado', async () => {
    getIdentity.mockResolvedValue(kevin)
    hermesTurn.mockResolvedValue(null)
    const result = await chat(chatRequest({ text: 'hola' }))
    expect(result.status).toBe(503)
    expect(await result.json()).toEqual({ error: 'Hermes no está conectado' })
    expect(saveTurn).not.toHaveBeenCalled()
  })
})
