import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { hermesTurn } from '@/lib/hermes'

afterEach(() => vi.unstubAllEnvs())
describe('adaptador Hermes', () => {
  it('no devuelve mock en producción, aunque se solicite', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('HERMES_MOCK', 'true')
    expect(await hermesTurn({ profileSlug: 'default', kind: 'text', text: 'hola' })).toBeNull()
  })
  it('requiere activación explícita en desarrollo', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('HERMES_MOCK', '')
    expect(await hermesTurn({ profileSlug: 'default', kind: 'text' })).toBeNull()
    vi.stubEnv('HERMES_MOCK', 'true')
    expect(await hermesTurn({ profileSlug: 'esposa', kind: 'voice' })).toMatchObject({ mock: true })
  })
  it('rechaza cualquier perfil desconocido', async () => {
    await expect(hermesTurn({ profileSlug: 'otro', kind: 'text' })).rejects.toThrow('Perfil de Hermes inválido')
  })
})
