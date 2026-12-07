import { randomUUID } from 'node:crypto'
import pg from 'pg'

async function main() {
const { DATABASE_URL, MARTIN_KEVIN_EMAIL, MARTIN_MADI_EMAIL } = process.env
const kevinEmail = MARTIN_KEVIN_EMAIL?.trim().toLowerCase()
const madiEmail = MARTIN_MADI_EMAIL?.trim().toLowerCase()
if (!DATABASE_URL || !kevinEmail || !madiEmail) {
  throw new Error('Se requieren DATABASE_URL, MARTIN_KEVIN_EMAIL y MARTIN_MADI_EMAIL')
}
if (kevinEmail === madiEmail) throw new Error('Las cuentas de Kevin y Madi deben ser diferentes')

const pool = new pg.Pool({ connectionString: DATABASE_URL })
try {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT pg_advisory_xact_lock(hashtext('martin-profile-assignment'))")
    const assignments = [
      { email: kevinEmail, slug: 'default', name: 'Kevin' },
      { email: madiEmail, slug: 'esposa', name: 'Madi' },
    ]
    for (const assignment of assignments) {
      const users = await client.query<{ id: string }>('SELECT id FROM "user" WHERE lower(email) = $1', [assignment.email])
      if (users.rowCount !== 1) throw new Error(`No existe una única cuenta para ${assignment.name}`)
      const userId = users.rows[0].id
      const conflicts = await client.query('SELECT id FROM martin_profiles WHERE (slug = $1 AND user_id <> $2) OR (user_id = $2 AND slug <> $1)', [assignment.slug, userId])
      if (conflicts.rowCount) throw new Error(`La asignación de ${assignment.name} entra en conflicto con un perfil existente; revisa la vinculación antes de continuar`)
      await client.query('INSERT INTO martin_profiles (id, slug, display_name, user_id) VALUES ($1, $2, $3, $4) ON CONFLICT (user_id) DO UPDATE SET display_name = EXCLUDED.display_name WHERE martin_profiles.slug = EXCLUDED.slug', [randomUUID(), assignment.slug, assignment.name, userId])
    }
    await client.query('COMMIT')
    console.log('Perfiles de Kevin y Madi asignados correctamente')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
} catch (error) {
  console.error(error instanceof Error && (error.message.startsWith('No existe una única cuenta') || error.message.startsWith('La asignación de')) ? error.message : 'No se pudieron asignar los perfiles; verifica la conexión y el esquema')
  process.exitCode = 1
} finally {
  await pool.end()
}
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'No se pudo iniciar la asignación')
  process.exitCode = 1
})
