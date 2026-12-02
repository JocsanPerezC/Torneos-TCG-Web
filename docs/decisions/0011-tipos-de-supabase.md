# 0011. Tipos generados de Supabase

Fecha: 2026-12-02

## Contexto

La capa de datos convertía las respuestas de Supabase a mano (`as Row`, `as unknown as`). Si una migración renombraba una columna o cambiaba los argumentos de una función, el compilador no lo veía y el error aparecía en producción.

## Decisión

- `src/lib/supabase/database.types.ts` sale de la base remota con `npm run types:supabase` (CLI de Supabase vía `npx`; hace falta `npx supabase login` una vez). No se edita a mano salvo en el caso de abajo.
- `loadSupabase()` devuelve un cliente tipado (`Supabase`, es decir, `SupabaseClient<Database>`): tablas, columnas, inserciones y argumentos de las funciones RPC se revisan al compilar.
- Las funciones que devuelven filas se leen con sus tipos, sin conversiones. Las que devuelven `json` (`get_public_tournament`, `get_public_profile`, las de administración) siguen mapeándose a mano con valores por defecto, porque su forma no está en el esquema.
- Los tipos generados no marcan como `null` los argumentos de las funciones; donde la función acepta `null` (por ejemplo, `set_my_tournament_deck` para quitar el mazo) se convierte con un comentario.

## Consecuencias

- Después de aplicar una migración, se corre `npm run types:supabase` y se sube el archivo junto con el cambio.
- Si el código necesita una columna o función de una migración que aún no se aplicó, se agrega a mano en `database.types.ts`; al regenerar tras aplicarla, queda igual.
- El archivo solo describe el esquema (sin datos ni claves) y puede estar en el repo.
