# Martin Live

Aplicación Next.js con Better Auth, PostgreSQL en Neon y Drizzle. Better Auth usa el mismo pool PostgreSQL que Drizzle (su adaptador PostgreSQL nativo); las consultas de la aplicación usan Drizzle. La asignación del perfil se resuelve en el servidor a partir del ID de la sesión, nunca de datos del navegador.

## Configuración

Define `DATABASE_URL` y `BETTER_AUTH_SECRET` en el entorno del servidor. El secreto debe ser aleatorio y tener al menos 32 caracteres. `BETTER_AUTH_URL` es opcional: úsalo para la URL canónica estable del sitio. No expongas estas variables con el prefijo `NEXT_PUBLIC_`. No subas archivos con valores reales.

En una base de datos nueva, instala `psql` y ejecuta localmente con `DATABASE_URL` ya establecido en el entorno:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/schema.sql
```

El script crea todas las tablas ausentes sin borrar datos; `CREATE TABLE IF NOT EXISTS` no migra tablas existentes. En una base ya utilizada, compara su esquema y restricciones antes de aplicarlo y prepara una migración específica si difieren. En la base Neon conectada a este proyecto ya existen las ocho tablas, incluidos los índices únicos de perfil y las restricciones de slug y rol.

## Asignar perfiles

Crea primero ambas cuentas mediante el registro. Después, en un entorno seguro y con `DATABASE_URL` configurado, define `MARTIN_KEVIN_EMAIL` y `MARTIN_MADI_EMAIL` como variables de entorno sin incluirlas en el historial de comandos ni en archivos versionados. Ejecuta:

```sh
node --experimental-strip-types scripts/assign-martin-profiles.ts
```

La operación es transaccional e idempotente: asigna `default` a Kevin y `esposa` a Madi. Falla si falta alguna cuenta o si una asignación existente pertenece a otra cuenta; no transfiere silenciosamente perfiles ni conversaciones. No hay ningún endpoint público para esta operación. Estas variables solo son necesarias para el script y no deben configurarse como públicas.

El registro sigue abierto para crear la segunda cuenta. Después de crear y asignar ambas, restringe o desactiva el registro en Better Auth, o implementa invitaciones verificadas antes de exponer el servicio públicamente. No hay panel administrativo.

## Hermes y pruebas

Hermes, STT y TTS reales todavía no están conectados. Por defecto el chat y la voz devuelven `503 Hermes no está conectado`. Para probar el flujo de forma explícita y solo en desarrollo, establece `HERMES_MOCK=true` en el entorno del servidor y reinicia el servidor. Los turnos simulados se guardan en la base de datos y están identificados como prueba; no uses datos privados reales para las pruebas. En producción se ignora esta opción.

```sh
pnpm exec vitest run
pnpm run build
```

El aislamiento depende de las comprobaciones del servidor, no de RLS. Las conversaciones y mensajes se filtran por usuario y perfil. Cuando se facilite el acceso a las cuentas reales, verifica también inicio de sesión, cierre de sesión y acceso cruzado en un entorno de prueba aislado.
