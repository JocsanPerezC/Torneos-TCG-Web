---
name: migracion
description: Prepara una migración nueva de Supabase (archivo fechado, funciones redefinidas completas, permisos, RLS) y alinea tipos, capa de datos y modo demo. Nunca la aplica. Úsala cuando un cambio necesite tocar la base de datos.
---

<!-- Skill del proyecto. La misma copia vive en .claude/skills/ (Claude Code) y .agents/skills/ (Codex): si cambias una, cambia la otra. -->

# Migración

Lee primero `supabase/AGENTS.md`. Reglas que no se discuten:

- No ejecutes migraciones, `supabase db push`, despliegues ni nada remoto. El usuario aplica cada migración a mano en el SQL Editor.
- Las migraciones existentes no se editan. Todo cambio va en un archivo nuevo.
- Si el cambio de base no está aprobado, describe antes el impacto (esquema, RLS, RPC, modo demo, interfaz) y espera la confirmación.

## 1. Entender lo que hay

- Las 6 migraciones del 2026-10-29 son la base consolidada (`docs/decisions/0004-consolidacion-de-migraciones.md`); las posteriores van encima, en orden.
- Para cada tabla o función que vayas a tocar, busca su **última** definición: `grep -l "FUNCTION public.<nombre>" supabase/migrations/*` y toma el archivo más reciente.
- Revisa los tipos de `src/domain/types.ts` y el repositorio de `src/data/` que la usa.

## 2. Escribir la migración

1. Nombre: `supabase/migrations/AAAAMMDDhhmmss_<nombre_en_español>.sql`, con fecha posterior a la última del directorio (mira `ls supabase/migrations | tail -1`).
2. Cabecera de comentarios como las demás: qué hace, por qué (y el ADR si lo hay) y **de qué migraciones posteriores al 2026-10-29 depende**.
3. Si redefines una función, copia su última versión completa y modifícala; no pierdas campos ni comprobaciones.
4. Funciones nuevas: `SECURITY DEFINER`, `SET search_path TO 'public'`, comprobación de rol o dueño (patrón `get_my_player_win_times`), `REVOKE ALL ... FROM PUBLIC` y `GRANT` solo a quien corresponde.
5. Tablas nuevas: RLS activada y políticas que no expongan datos de otras cuentas.
6. Restricciones `CHECK` coherentes con los valores de `src/domain/` (por ejemplo `winMethods.ts`, `tournamentRules.ts`).
7. Prefiere `IF NOT EXISTS` / `CREATE OR REPLACE` para que aplicarla dos veces no rompa.

## 3. Alinear el frontend

- `src/domain/types.ts` y el mapeo de `src/data/*Repository.ts`. Una columna nueva no se envía si la migración puede faltar todavía en la base: el código debe funcionar antes y después de aplicarla.
- `src/lib/supabase/database.types.ts`: agrega a mano las columnas o funciones nuevas que use el código; cuando el usuario aplique la migración, se regenera con `npm run types:supabase`.
- Modo demo (`localStorage`, sin Supabase): que siga funcionando.
- Pruebas en `src/domain/` si cambia lógica observable.

## 4. Revisar y entregar

1. `npm run build`, `npm run lint` y, si cambió `src/domain/`, `npm test`.
2. Pide la revisión al agente `migraciones` y corrige lo que señale.
3. Si cambia el modelo de persistencia, actualiza `docs/architecture.md`; si cambia una fuente de verdad, usa la skill `decision`.

Informe: archivo de la migración, qué cambia en la base, archivos del frontend alineados y **el orden exacto en que el usuario debe aplicar las migraciones pendientes en el SQL Editor**.
