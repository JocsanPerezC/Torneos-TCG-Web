# Análisis técnico de Administración

> Estado: referencia funcional viva de la consola administrativa.
>
> Última revisión: 26 de noviembre de 2026.
>
> Alcance: análisis estático del repositorio, sin consultar una base de datos remota. Los ejemplos son realistas y anonimizados; no son datos de producción.

## Mantenimiento y fuentes canónicas

Este documento describe la sección Administración para rediseñarla o mantenerla sin perder comportamientos. No sustituye las fuentes de verdad del proyecto:

| Tema                                      | Fuente canónica                                |
| ----------------------------------------- | ---------------------------------------------- |
| Rutas, capas, estado y comandos           | `docs/architecture.md`                         |
| Tokens, responsive y accesibilidad visual | `docs/design-system.md`                        |
| Decisiones técnicas duraderas             | `docs/decisions/`                              |
| Esquema, RLS, RPCs y Edge Functions       | `supabase/migrations/` y `supabase/functions/` |
| Backlog de producto                       | `docs/pendientes.md`                           |

Al modificar Administración, actualiza aquí únicamente la sección afectada y la fecha de revisión. Si el cambio altera rutas, capas de datos, persistencia o validación, actualiza también `docs/architecture.md`; si establece una regla técnica duradera, registra una decisión en `docs/decisions/`. No copies SQL completo ni dupliques decisiones: enlaza o referencia el archivo fuente correspondiente.

## 1. Stack y estructura

| Área              | Implementación                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Framework / build | Vite 8 + React 19.2.8                                                                                                   |
| Lenguaje          | TypeScript 6                                                                                                            |
| Rutas             | `react-router-dom` 7                                                                                                    |
| Estilos           | Tailwind CSS 4 y CSS propio en `src/styles/`                                                                            |
| UI                | Componentes locales; `Button` usa `class-variance-authority` y Radix `Slot`. No hay dependencia instalada de shadcn/ui. |
| Iconos            | `lucide-react`                                                                                                          |
| Fuente            | Fredoka desde Google Fonts, pesos 400, 500, 600 y 700                                                                   |
| Animación         | GSAP existe en el proyecto; Administración usa sobre todo CSS y `animate-spin`                                          |
| Base de datos     | Supabase PostgreSQL                                                                                                     |
| ORM               | No existe; usa `@supabase/supabase-js`, PostgREST y RPCs directas                                                       |
| Autenticación     | Supabase Auth: correo/contraseña, recuperación y Google OAuth                                                           |
| Analítica         | Vercel Web Analytics sin eventos personalizados                                                                         |

### Rutas y archivos

| Elemento                       | Ruta                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------- |
| Ruta activa                    | `src/app/AppRouter.tsx` → `/admin`                                                                |
| Guarda                         | `src/features/admin/AdminRoute.tsx`                                                               |
| Pantalla principal             | `src/features/admin/AdminDashboard.tsx`                                                           |
| Jugadores activos              | `src/features/admin/SuperAdminPlayerManagement.tsx`                                               |
| Datos completos                | `src/features/admin/AdminDataInspector.tsx`                                                       |
| Modal de cuenta                | `src/features/admin/UserProfileModal.tsx`                                                         |
| Caché                          | `src/features/admin/adminCache.ts`                                                                |
| Estado en la URL               | `src/features/admin/useAdminUrl.ts`                                                               |
| Formateo                       | `src/features/admin/adminFormat.ts`                                                               |
| Tendencias, orden y paginación | `src/features/admin/adminStats.ts`                                                                |
| Piezas de la consola           | `src/features/admin/components/`                                                                  |
| Resumen administrativo         | `src/data/adminRepository.ts`                                                                     |
| Cuentas administradas          | `src/data/adminUsersRepository.ts`                                                                |
| Torneos/jugadores              | `src/data/tournamentRepository.ts`                                                                |
| Tipos del inspector            | `src/domain/types.ts`                                                                             |
| Sesión y rol                   | `src/state/AuthContext.tsx`                                                                       |
| Layout/navegación              | `src/components/layout/Layout.tsx`, `src/components/layout/AuthenticatedShell.tsx`                |
| UI compartida                  | `src/components/ui/button.tsx`, `Metric.tsx`, `Badge.tsx`, `Avatar.tsx`, `modal.tsx`, `toast.tsx` |
| Traducciones                   | `src/i18n/es/admin.ts`, `src/i18n/en/admin.ts`                                                    |
| Edge Function                  | `supabase/functions/admin-users/index.ts`                                                         |
| Esquema/RLS/RPC                | `supabase/migrations/*.sql`                                                                       |
| Estilos relevantes             | `src/styles/base.css`, `app-tools.css`, `admin.css`, `filter-controls.css`, `global.css`          |

No existen API Routes de Next.js, Server Actions ni backend Express. El único endpoint propio es la Supabase Edge Function `admin-users`; el resto usa Supabase PostgREST y RPCs.

### Protección y roles

- `/admin` aplica `AdminRoute` en frontend:
  - Sin Supabase configurado: redirige a `/`.
  - Cargando sesión: `Verificando permisos de administración…`.
  - Sin sesión: `/login`.
  - Sin rol administrativo: `/dashboard`.
  - Con `admin` o `super_admin`: abre la consola.
- La consola **no es exclusiva de `super_admin`**: `admin` puede entrar y leer datos. Las mutaciones se limitan visualmente a `super_admin`.
- `AuthContext` obtiene `profiles.role`: `player`, `organizer`, `admin` o `super_admin`.
- Protección real en base:
  - `public.is_admin()` habilita lecturas administrativas por RLS.
  - `public.is_super_admin()` protege acciones privilegiadas.
  - `public.is_tournament_owner()` permite gestionar un torneo al propietario o a `super_admin`.
- La Function tiene `verify_jwt = false` en configuración, pero exige `Authorization`, ejecuta `auth.getUser()` y para las acciones administrativas verifica `profiles.role = 'super_admin'`.

## 2. Inventario completo de la pantalla actual

### Navegación y URL

- Las secciones van en el sidebar de la app (`Layout` → `AuthenticatedShell` con `sidebarSections`), bajo el título `ADMINISTRACIÓN`, con su contador y la nota `Vista global de la aplicación…`. Con el sidebar colapsado solo quedan los íconos; el nombre y el contador van en `aria-label`.
- En celular, las mismas secciones reemplazan la barra inferior (estilo desplazable de la navegación de torneos), con el contador sobre el ícono y etiquetas cortas `Jugadores` y `Datos`.
- Secciones: `Inicio`, `Cuentas`, `Torneos`, `Jugadores activos`, `Datos completos`, `Actividad` y, solo para `super_admin`, `Accesos`.
- Todo el estado vive en la URL (`useAdminUrl`) y sobrevive a recargar:

| Parámetro           | Uso                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `seccion`           | `cuentas`, `torneos`, `jugadores`, `datos`, `actividad`, `accesos`; sin parámetro es Inicio |
| `q`                 | Búsqueda de la sección                                                                      |
| `rol`               | Cuentas: `organizer`, `player`, `admin` (incluye `super_admin`) o `suspended`               |
| `estado`            | Torneos: `activo` o `finalizado`                                                            |
| `torneo`            | Jugadores activos: ID del torneo                                                            |
| `vista`             | Torneos: `cards` (por defecto, tabla)                                                       |
| `orden`             | Columna de orden; con `-` delante, descendente (`-participantes`)                           |
| `pagina`            | Página de 25 filas                                                                          |
| `accion`            | Actividad: tipo de acción                                                                   |
| `periodo`           | Inicio: `meses` (por defecto, semanas)                                                      |
| `dias`, `inactivos` | Accesos: 7, 30 o 90                                                                         |
| `cuenta`            | Detalle de cuenta abierto                                                                   |

Cambiar de sección descarta los filtros de la anterior. Abrir una cuenta o cambiar de sección agrega una entrada al historial; los filtros la reemplazan.

### Encabezado

1. Breadcrumb `Administración / {sección}`.
2. `ACCESO RESTRINGIDO` con `ShieldCheck` en azul.
3. Título con el nombre de la sección.
4. Resumen: `{{n}} torneos · {{n}} jugadores registrados · {{n}} cuentas`.
5. `Actualizar` a la derecha: recarga el resumen, las cuentas de Auth (superadministración), los torneos completos si ya se habían cargado y las secciones con datos propios (Actividad, Accesos, detalle de cuenta).

### Inicio

- Bento: `Jugadores registrados` (suma de `playerCount`, con los avatares de los cinco organizadores más recientes y `+N`), `Torneos por estado` (burbujas de área proporcional), `Cuentas` y `Acceso admin` (solo `admin`).
- `Tendencias`: cuentas nuevas y torneos creados en las últimas 12 semanas (desde el lunes) o 12 meses, en columnas de una serie con tooltip y tabla oculta para lectores de pantalla.
- `Organizadores más activos`: los cinco con más torneos (desempata por jugadores), con barra proporcional; el nombre abre el detalle de la cuenta.
- `Requiere atención`: torneos activos sin jugadores, activos sin rondas, activos desde hace más de 30 días, cuentas con términos pendientes y cuentas suspendidas; muestra tres por grupo y `y N más`.

Lógica pura en `src/features/admin/adminStats.ts`, con pruebas en `adminStats.test.ts`.

### Cuentas

- Herramientas: buscador (nombre, apodo, rol y correo), total `X de Y` y, a la derecha, el filtro desplegable por rol con la cantidad de cada opción.
- Columnas: `Usuario` (abre el detalle), `Correo`, `Rol` (+ `Suspendida`), `Registro`, `Último acceso`, `Desde`, `ID`, `Acciones`.
- Se ordena por usuario, rol, registro y, para superadministración, último acceso. Por defecto, registro descendente.
- `Editar` y `Eliminar` solo para `super_admin`, nunca sobre la propia cuenta ni sobre otro `super_admin`.

### Detalle de cuenta

Modal con: rol y estado, correo (superadministración), registro, último acceso, torneos que organiza, inscripciones vinculadas, accesos recientes e intentos fallidos (superadministración) y las acciones administrativas registradas sobre la cuenta. Acciones de `super_admin`: `Editar`, `Suspender` (con motivo opcional de hasta 200 caracteres) o `Reactivar`, y `Eliminar`.

### Torneos

- Herramientas: buscador, total, toggle `Tabla`/`Tarjetas` y, a la derecha, el filtro desplegable por estado.
- Columnas: `Torneo` (+ formato), `Organizador` (abre el detalle), `Estado`, `Participantes` (barra proporcional al mayor de la lista filtrada), `Rondas`, `Creado`, `Visibilidad`, `Acciones`.
- Ordenable por todas salvo visibilidad y acciones; por defecto, creación descendente.
- `Gestionar` y `Eliminar` solo para `super_admin`.

### Jugadores activos

- Herramientas: buscador (jugador o torneo), total y, a la derecha, el filtro desplegable por torneo (con la cantidad de cada uno) y `Crear jugador` (superadministración), que abre un modal con torneo y nombre validados junto a cada campo.
- Columnas: `Nombre` (iniciales o foto, y `Vinculado a una cuenta` si tiene perfil), `Torneo` (enlace al gestor para superadministración) y `Acciones`.
- Ordenable por nombre y torneo (por defecto, torneo); paginada de 25 en 25.
- `Editar` convierte la fila en un campo con `Guardar` y `Cancelar` (Escape también cancela). En jugadores vinculados está desactivado: su nombre se cambia desde el perfil de la cuenta (la base lo impide).
- Para `admin`, la misma tabla sin acciones y con la nota de solo lectura.

### Jugadores activos y Datos completos: carga

Solo se montan al abrir su sección: son las únicas que descargan los torneos completos (`refreshAdminTournaments`). Sus contadores salen del resumen (`activePlayerCount` y número de torneos).

### Actividad

Registro de `admin_audit_log` (hasta 500 entradas): fecha, responsable, acción, objetivo y detalle (rol anterior → nuevo, campos cambiados, motivo de suspensión u organizador del torneo). Búsqueda, filtro por acción a la derecha, orden y paginación. Las cuentas que siguen existiendo se abren desde el registro. Visible para `admin` y `super_admin`.

### Accesos (solo `super_admin`)

Periodo de 7, 30 o 90 días a la derecha; totales de accesos, cuentas que entraron e intentos fallidos; accesos e intentos fallidos por día (UTC); rankings por país, navegador y dispositivo; cuentas inactivas (sin entrar en 30, 60 o 90 días, a partir de `list`) e intentos fallidos recientes con correo e IP enmascarados.

### Acciones

| Acción                                     | Quién                  | Llamada                                                 | Auditoría                                           |
| ------------------------------------------ | ---------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| Actualizar                                 | `admin`, `super_admin` | Resumen, `list`, torneos completos                      | —                                                   |
| Editar cuenta                              | `super_admin`          | Function `update`                                       | `account.updated` (campos) y `account.role_changed` |
| Suspender / reactivar                      | `super_admin`          | Function `suspend` / `unsuspend` (ban de Supabase Auth) | `account.suspended` / `account.unsuspended`         |
| Eliminar cuenta                            | `super_admin`          | Function `delete` (borra también la foto)               | `account.deleted`                                   |
| Eliminar torneo ajeno                      | `super_admin`          | RPC `delete_tournament`                                 | Trigger `tournament.deleted`                        |
| Cambiar rol por RPC                        | `super_admin`          | `set_profile_role`                                      | Trigger `account.role_changed`                      |
| Crear, renombrar o eliminar jugador manual | `super_admin`          | `players.*`                                             | No se registra                                      |

Ninguna acción se aplica sobre la propia cuenta ni sobre otro `super_admin` (Function y `set_profile_role`).

### Estados de carga, vacío y error

Inicio y las tablas muestran `—` o `Cargando información de Supabase…` mientras llega el resumen. Actividad y Accesos muestran `Cargando…` y, si la migración no está aplicada, un aviso que lo indica. Las tablas vacías dicen `No hay …`; `Requiere atención` sin pendientes dice `Todo en orden`.

### Responsive

- Escritorio: secciones en el sidebar; bento de cuatro columnas desde 56rem de contenido, dos desde 36rem.
- Celular: secciones en la barra inferior; bento, Inicio y Accesos a una columna; herramientas en dos filas (buscador; total, toggle y filtro a la derecha).
- Tablas con scroll horizontal dentro del panel: Cuentas `1080px`, Torneos `960px`, Actividad `820px`, intentos fallidos `720px`, Jugadores `680px`.

## 3. Modelo de datos disponible

| Tabla                   | Campos                                                                                                                                                                                                                                                                                                                                                              | Relaciones                                       | Administración actual                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------- |
| `profiles`              | `id uuid`, `display_name text`, `nickname text`, `created_at timestamptz`, `role app_role`, `auth_provider text`, `terms_accepted_at timestamptz`, `terms_version text`, `privacy_accepted_at timestamptz`, `privacy_version text`, `legal_consent_required boolean`, `role_locked boolean`, `avatar_url text`, `suspended_at timestamptz`, `suspended_reason text` | `auth.users`, jugadores, mazos, accesos, torneos | Parcial                                                  |
| `admin_audit_log`       | `id`, `created_at`, `actor_id`, `actor_label`, `action`, `target_type`, `target_id`, `target_label`, `details jsonb`                                                                                                                                                                                                                                                | Perfil (actor)                                   | Sección Actividad y detalle de cuenta                    |
| `failed_login_attempts` | `id`, `attempted_at`, `account_id nullable`, `email_hash`, `email_masked`, `ip_address`, `country`, `city`, `browser`, `operating_system`, `device_type`                                                                                                                                                                                                            | Perfil                                           | Accesos y detalle, por RPC                               |
| `login_accesses`        | `id bigint identity`, `account_id uuid`, `accessed_at timestamptz`, `ip_address inet`, `country text`, `city text`, `browser text`, `operating_system text`, `device_type text`                                                                                                                                                                                     | Perfil                                           | Parcial, por Function                                    |
| `tournaments`           | `id`, `owner_id`, `name`, `format`, `planned_rounds`, `status`, `is_public`, `public_slug`, `created_at`, `max_players`, `max_tables`, `information`, `tracks_kills`, `tracks_first_blood`                                                                                                                                                                          | Perfil, jugadores, rondas, reglas, invitación    | Parcial/completo transformado                            |
| `players`               | `id`, `tournament_id`, `name`, `normalized_name generado`, `is_active`, `tie_breaker`, `profile_id nullable`, `avatar_url`, `deck_id nullable`, `deck_name`, `deck_url`, `deck_commander`, `deck_commander_image`, `deck_colors`                                                                                                                                    | Torneo, perfil, mazo, mesas/resultados           | Parcial/casi completo                                    |
| `rounds`                | `id`, `tournament_id`, `number`, `status`, `seed`, `started_at`, `ended_at`                                                                                                                                                                                                                                                                                         | Torneo, mesas                                    | Inspector                                                |
| `pods`                  | `id`, `round_id`, `number`, `result_type nullable`, `notes nullable`, `finished_at nullable`                                                                                                                                                                                                                                                                        | Ronda, asientos, resultados                      | Inspector parcial                                        |
| `pod_players`           | `pod_id`, `player_id`                                                                                                                                                                                                                                                                                                                                               | Mesa, jugador                                    | Inspector como `playerIds`                               |
| `pod_results`           | `pod_id`, `player_id`, `position nullable`, `kills`, `is_dead`, `points`, `outcome nullable`, `first_blood`                                                                                                                                                                                                                                                         | Mesa, jugador                                    | Inspector parcial                                        |
| `scoring_rules`         | `tournament_id`, `first_place`, `second_place`, `third_place`, `fourth_place`, `combo_winner`, `combo_other`, `tie_points`                                                                                                                                                                                                                                          | Torneo                                           | Eliminada en la migración `20261127120000` (no se usaba) |
| `tournament_join_links` | `tournament_id`, `token`, `created_at`, `revoked_at nullable`, `code`                                                                                                                                                                                                                                                                                               | Torneo                                           | No se muestra                                            |
| `decks`                 | `id`, `profile_id`, `name`, `url`, `commander_name nullable`, `commander_image nullable`, `color_identity`, `created_at`                                                                                                                                                                                                                                            | Perfil, jugadores                                | No directamente                                          |

Recursos adicionales:

- Vista `latest_login_accesses`: último acceso por cuenta.
- Vista `published_tournament_snapshot`: no usada por Administración.
- Bucket `profile-avatars`.
- `auth.users` es interno de Supabase; el repositorio consume `id`, `email`, `created_at`, metadata y proveedor.
- Vercel Analytics solo registra visitas/transiciones agregadas; no hay eventos de negocio.

### Fechas, sesiones, estado y auditoría

| Dato                             | Existe  | Ubicación / comportamiento                                                                                            |
| -------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| Registro de cuenta               | Sí      | `profiles.created_at`; fallback `auth.users.created_at`                                                               |
| Último acceso                    | Sí      | Vista `latest_login_accesses`                                                                                         |
| Historial de accesos             | Sí      | Una fila por inicio exitoso en `login_accesses`; sin retención implementada                                           |
| Intentos fallidos                | Sí      | `failed_login_attempts`, por la acción `log-login-failure` (sin sesión, 10 por correo y 100 por IP por hora, 90 días) |
| Creación de torneo               | Sí      | `tournaments.created_at`                                                                                              |
| Creación de jugador/inscripción  | No      | `players` no tiene `created_at`                                                                                       |
| Creación de ronda/mesa/resultado | No      | Solo hay `started_at`, `ended_at`, `finished_at`                                                                      |
| Estado de cuenta                 | Sí      | Suspensión con ban de Supabase Auth; `profiles.suspended_at` y `suspended_reason` la muestran                         |
| Estado de torneo                 | Sí      | `borrador`, `activo`, `finalizado`; no existe cancelado                                                               |
| Auditoría de rol/acciones admin  | Sí      | `admin_audit_log`: Function `admin-users` y triggers de rol y de borrado de torneo                                    |
| Ubicación                        | Parcial | Ciudad/país por inicio en `login_accesses`; no es un atributo permanente                                              |
| IP                               | Sí      | Se guarda completa; la UI recibe una versión enmascarada                                                              |

Un login se registra cuando `AuthContext` recibe `SIGNED_IN`, invoca `admin-users` con `log-login`, obtiene IP desde headers, intenta geolocalizar con `ipwho.is`, deriva datos de `user-agent` e inserta la fila. Si falla, el acceso sigue funcionando sin aviso.

## 4. Métricas y vistas posibles

### Sin cambiar el esquema

Ya implementadas en la consola: registros por semana o mes, organizadores con más torneos, torneos activos sin jugadores o sin rondas, accesos por país, navegador y periodo, y cuentas inactivas.

| Vista                                             | Campos / consulta                                         | ¿Endpoint nuevo?                                      |
| ------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------- |
| Registros por día/semana/mes                      | `profiles.created_at`, `date_trunc`                       | No estrictamente; recomendable para agregados grandes |
| Distribución de roles y número de superadmins     | `profiles.role`                                           | No                                                    |
| Consentimientos pendientes                        | `profiles.legal_consent_required`                         | No                                                    |
| Cuentas por proveedor / con avatar                | `auth_provider`, `avatar_url`                             | No                                                    |
| Torneos por período, formato, estado, visibilidad | `tournaments.created_at`, `format`, `status`, `is_public` | No                                                    |
| Organizadores con más torneos                     | `tournaments.owner_id`, perfil, `COUNT(*)`                | No                                                    |
| Torneos sin jugadores/rondas                      | joins y conteos                                           | No                                                    |
| Participantes, activos, retirados                 | `players.tournament_id`, `is_active`                      | No                                                    |
| Manuales vs. vinculados                           | `players.profile_id IS NULL`                              | No                                                    |
| Jugadores en varios torneos                       | `players.profile_id`, `COUNT(DISTINCT tournament_id)`     | No                                                    |
| Mazos/comandantes/colores usados                  | Campos `deck_*` de jugador                                | No                                                    |
| Rondas por estado y duración                      | `rounds.status`, `started_at`, `ended_at`                 | No                                                    |
| Duración de mesas                                 | `pods.finished_at - rounds.started_at`                    | No                                                    |
| Mesas pendientes                                  | Comparar asientos y resultados                            | No                                                    |
| Puntos, kills, primeras sangres, resultados       | `pod_results`                                             | No                                                    |
| Invitaciones activas/revocadas                    | `tournament_join_links`                                   | Sí; no tiene lectura administrativa RLS               |
| Mazos creados por período                         | `decks.created_at`                                        | Sí; la tabla solo permite al dueño                    |
| Últimos accesos por cuenta                        | Acción existente `list`                                   | No                                                    |
| Historial individual de accesos                   | Acción existente `history`                                | No                                                    |
| Accesos por país/navegador/período                | `login_accesses` agrupado                                 | RPC `admin_access_stats` (implementada)               |
| Cuentas inactivas X días                          | Último acceso unido a perfiles                            | No; sale de la acción `list` (implementada)           |

### Requiere cambios de backend o esquema

- `players.created_at` para altas e inscripciones por período.
- `created_at` en rondas, mesas y resultados.
- Tabla de auditoría con actor, objetivo, acción, fecha y payload seguro.
- Registro de intentos fallidos, recuperación, rate limiting y bloqueo.
- Estado de cuenta y reglas que lo apliquen.
- Estado `cancelado` para torneos, motivo y fechas.
- Eventos de uso de producto.
- Registro de aceptación y conversión de invitaciones.
- Registro explícito de cierres automáticos frente a manuales.

## 5. Ajustes solo de frontend

| Ajuste                   | Existe       | Persistencia posible               | Restricción                        |
| ------------------------ | ------------ | ---------------------------------- | ---------------------------------- |
| Mostrar/ocultar columnas | No           | `localStorage` por usuario         | No evita cargar datos              |
| Densidad de filas        | No           | `localStorage`                     | Requiere clases CSS alternativas   |
| Tamaño de página         | Fijo (25)    | URL (`pagina`)                     | Paginación local                   |
| Filtros/orden guardados  | Sí           | URL                                | Se comparten con el enlace         |
| Vista tabla/tarjetas     | Sí (Torneos) | URL (`vista`)                      | —                                  |
| Exportar CSV             | No           | Descarga desde arrays cargados     | Respeta lo visible para el rol     |
| Atajos                   | No           | Estado React/listeners             | No debe interferir con inputs      |
| Tema oscuro              | No           | Clase en `<html>` + `localStorage` | No existe tokenización dark actual |
| Idioma                   | Sí           | `torneos-tcg.language`             | Solo `es` y `en`                   |
| Sección actual           | Sí           | URL (`seccion`)                    | —                                  |
| Búsquedas                | Sí           | URL (`q`)                          | Se descartan al cambiar de sección |
| Sidebar colapsado        | Sí           | `useState`                         | No se persiste                     |

El proyecto ya usa `localStorage` para idioma y modo demo. Las preferencias nuevas deben incluir el ID de cuenta en la clave, no guardar información sensible y asumir que se pueden borrar desde el navegador.

## 6. Sistema visual actual

### Tokens

| Token                            | Valor                 |
| -------------------------------- | --------------------- |
| `--background`                   | `#FCFAEC`             |
| `--foreground`                   | `#111111`             |
| `--card`                         | `#FFFFFF`             |
| `--primary` / `--primary-strong` | `#21B876` / `#168050` |
| `--accent`                       | `#3D5AFB`             |
| `--violet`                       | `#5B1FE0`             |
| `--red`                          | `#C1272D`             |
| `--ink-soft`                     | `#514D45`             |
| `--muted-foreground`             | `#6B675C`             |
| `--border` / `--border-strong`   | `#E7E2D2` / `#DED6C5` |
| `--paper`                        | `#FFFDF7`             |
| `--highlight`                    | `#FFF6CB`             |
| `--accent-soft`                  | `#E9EDFF`             |
| `--violet-soft`                  | `#EEE9FF`             |
| `--success-soft`                 | `#E5F7EC`             |

- Fuente: `Fredoka, ui-rounded, system-ui, sans-serif`.
- Radios: `0.65rem 0.3rem`, `1rem 0.4rem`, `1.35rem 0.65rem`, `999px`.
- Sombras: `3px 4px`, `5px 6px`, `8px 9px`, con color negro translúcido.

### Implementación visual

- Fondo crema con `public/edh-bg-pattern.svg` y capa crema translúcida; fijo en desktop.
- `.app-panel`: borde de 1.5px, fondo papel, radio irregular y sombra corta.
- Las tabs son `Button`; activa verde, inactiva papel; nav con scroll horizontal.
- Botones usan radio de pastilla, borde de 1.5px y elevación de 2px al hover.
- `global.css` convierte las clases administrativas `slate-*`, `amber-*`, `emerald-*` y `red-*` a la paleta clara mediante reglas globales.
- Tablas administrativas repiten estructura de buscador, tabla y vacío entre componentes.

### Coherencia con otras secciones

- Torneos usa `Layout wide`, `Metric`, `Badge`, botones, paneles, tablas y navegación lateral.
- Jugadores de torneo usan modales, confirmaciones y toasts.
- Perfil usa `app-panel`, `app-field`, avatar circular, modal accesible y zona destructiva; el modal administrativo reutiliza este lenguaje.
- Dashboard usa tarjetas de torneo, métricas y estados vacíos compartidos.
- Accesibilidad: modales con foco atrapado/Escape/retorno de foco; inputs con `aria-invalid`; iconos decorativos con `aria-hidden`.

## 7. Restricciones y riesgos

### No debe romperse

1. Acceso a `/admin` solo para `admin` y `super_admin`.
2. Mutaciones visibles solo para `super_admin`.
3. No editar/eliminar cuenta propia desde consola.
4. No seleccionar `super_admin` como rol en UI.
5. Historial de accesos solo para superadministración.
6. Ocultar correo/accesos/origen a `admin` normal.
7. Borrado de torneo con dependencias.
8. Gestión global de torneos por superadministración.
9. Gestión de jugadores manuales.
10. Inspector de JSON sin credenciales.
11. Búsquedas locales y caché temporal.
12. Avatar con inicial de respaldo.
13. Formato localizado, responsive y `prefers-reduced-motion`.

### Riesgos detectados

Resueltos el 26 de noviembre de 2026: colapso visual del sidebar, descarga de torneos completos al abrir la consola, `Actualizar` parcial, protección entre superadministradores, avatares huérfanos al borrar una cuenta, auditoría y suspensión de cuentas.

1. No hay paginación en el servidor; Auth lista solo hasta 1.000 cuentas en la primera página y Actividad lee las últimas 500 entradas.
2. Datos completos promete reglas en su descripción, pero las reglas de puntuación propias (`scoring_rules`) ya no existen.
3. `admin` normal puede leer todos los datos operativos por RLS.
4. No existe cancelación de torneo (pospuesta).
5. Errores de Supabase/Function suelen mostrarse sin traducir.
6. La base permite apodos de hasta 30 caracteres; frontend y Function limitan a 24.
7. La acción `create` de la Function no tiene UI y crea perfiles con `role_locked = false`; debe revisarse antes de exponerse.
8. CORS está abierto; la seguridad depende del JWT y comprobación de rol. `log-login-failure` no exige sesión: el límite por correo e IP acota el abuso, y los datos son solo informativos.
9. Una cuenta suspendida conserva su sesión abierta hasta que vence el token de acceso (una hora como máximo); no puede renovarla ni volver a entrar.
10. Las altas, ediciones y bajas de jugadores manuales desde la consola no quedan en el registro de auditoría.

## 8. Datos de ejemplo

### Cuentas

La tabla une `AdminProfile` y `ManagedUser` por `id`.

```json
{
  "profile": {
    "id": "11111111-1111-4111-8111-111111111111",
    "displayName": "Ana Mora",
    "nickname": "AnaM",
    "avatarUrl": "https://example.test/profile-avatars/111/avatar?v=1",
    "role": "organizer",
    "createdAt": "2026-10-30T14:20:00.000Z"
  },
  "managedUser": {
    "id": "11111111-1111-4111-8111-111111111111",
    "email": "ana@example.test",
    "displayName": "Ana Mora",
    "nickname": "AnaM",
    "avatarUrl": "https://example.test/profile-avatars/111/avatar?v=1",
    "role": "organizer",
    "createdAt": "2026-10-30T14:20:00.000Z",
    "lastAccess": {
      "accessedAt": "2026-11-17T18:42:00.000Z",
      "location": "San José, CR",
      "browser": "Chrome",
      "operatingSystem": "Windows",
      "deviceType": "Escritorio",
      "maskedIp": "203.0.xxx.xxx"
    }
  }
}
```

```json
{
  "profile": {
    "id": "22222222-2222-4222-8222-222222222222",
    "displayName": "Bruno León",
    "nickname": "BrunoEDH",
    "role": "player",
    "createdAt": "2026-11-01T09:30:00.000Z"
  },
  "managedUser": {
    "id": "22222222-2222-4222-8222-222222222222",
    "email": "bruno@example.test",
    "displayName": "Bruno León",
    "nickname": "BrunoEDH",
    "avatarUrl": null,
    "role": "player",
    "createdAt": "2026-11-01T09:30:00.000Z",
    "lastAccess": null
  }
}
```

```json
{
  "profile": {
    "id": "33333333-3333-4333-8333-333333333333",
    "displayName": "Carla Rojas",
    "nickname": "CarlaR",
    "role": "admin",
    "createdAt": "2026-11-05T12:00:00.000Z"
  },
  "managedUser": {
    "id": "33333333-3333-4333-8333-333333333333",
    "email": "carla@example.test",
    "displayName": "Carla Rojas",
    "nickname": "CarlaR",
    "avatarUrl": null,
    "role": "admin",
    "createdAt": "2026-11-05T12:00:00.000Z",
    "lastAccess": null
  }
}
```

### Torneos

```json
[
  {
    "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "ownerId": "11111111-1111-4111-8111-111111111111",
    "name": "Liga Commander Noviembre",
    "format": "Commander",
    "status": "activo",
    "isPublic": true,
    "createdAt": "2026-11-03T18:00:00.000Z",
    "playerCount": 18,
    "roundCount": 2
  },
  {
    "id": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    "ownerId": "33333333-3333-4333-8333-333333333333",
    "name": "Mesa cEDH semanal",
    "format": "cEDH",
    "status": "finalizado",
    "isPublic": false,
    "createdAt": "2026-10-25T16:00:00.000Z",
    "playerCount": 12,
    "roundCount": 3
  },
  {
    "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    "ownerId": "11111111-1111-4111-8111-111111111111",
    "name": "Prueba de pods",
    "format": "Commander",
    "status": "borrador",
    "isPublic": false,
    "createdAt": "2026-11-18T10:00:00.000Z",
    "playerCount": 0,
    "roundCount": 0
  }
]
```

### Jugadores activos

La pestaña genera `{ tournament, player }` localmente; `tournament` conserva la forma completa de `Tournament`.

```json
[
  {
    "tournament": {
      "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "ownerId": "11111111-1111-4111-8111-111111111111",
      "name": "Liga Commander Noviembre",
      "format": "Commander",
      "information": "",
      "plannedRounds": 3,
      "status": "activo",
      "isPublic": true,
      "publicSlug": "liga-commander-noviembre",
      "maxPlayers": 32,
      "maxTables": 8,
      "tracksKills": true,
      "tracksFirstBlood": false,
      "players": [],
      "rounds": [],
      "createdAt": "2026-11-03T18:00:00.000Z"
    },
    "player": {
      "id": "d1111111-1111-4111-8111-111111111111",
      "name": "AnaM",
      "active": true,
      "tieBreaker": 1,
      "profileId": "22222222-2222-4222-8222-222222222222",
      "deck": {
        "name": "Atraxa contadores",
        "url": "https://moxfield.com/decks/example",
        "commander": "Atraxa, Praetors' Voice",
        "commanderImage": "https://cards.scryfall.io/example.jpg",
        "colors": "WUBG"
      }
    }
  },
  {
    "tournament": {
      "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "ownerId": "11111111-1111-4111-8111-111111111111",
      "name": "Liga Commander Noviembre",
      "format": "Commander",
      "information": "",
      "plannedRounds": 3,
      "status": "activo",
      "isPublic": true,
      "publicSlug": "liga-commander-noviembre",
      "maxPlayers": 32,
      "maxTables": 8,
      "tracksKills": true,
      "tracksFirstBlood": false,
      "players": [],
      "rounds": [],
      "createdAt": "2026-11-03T18:00:00.000Z"
    },
    "player": {
      "id": "d2222222-2222-4222-8222-222222222222",
      "name": "Diego",
      "active": true,
      "tieBreaker": 2
    }
  }
]
```

### Datos completos

```json
{
  "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  "ownerId": "11111111-1111-4111-8111-111111111111",
  "name": "Liga Commander Noviembre",
  "format": "Commander",
  "information": "Trae tu mazo y registra resultados al final de cada mesa.",
  "plannedRounds": 3,
  "status": "activo",
  "isPublic": true,
  "publicSlug": "liga-commander-noviembre",
  "maxPlayers": 32,
  "maxTables": 8,
  "tracksKills": true,
  "tracksFirstBlood": false,
  "players": [
    {
      "id": "d1111111-1111-4111-8111-111111111111",
      "name": "AnaM",
      "active": true,
      "tieBreaker": 1,
      "profileId": "22222222-2222-4222-8222-222222222222"
    }
  ],
  "rounds": [
    {
      "id": "e1111111-1111-4111-8111-111111111111",
      "number": 1,
      "status": "completada",
      "seed": 172000001,
      "startedAt": "2026-11-03T18:30:00.000Z",
      "endedAt": "2026-11-03T20:00:00.000Z",
      "pods": [
        {
          "id": "f1111111-1111-4111-8111-111111111111",
          "number": 1,
          "playerIds": ["d1111111-1111-4111-8111-111111111111"],
          "finishedAt": "2026-11-03T19:45:00.000Z",
          "results": [
            {
              "playerId": "d1111111-1111-4111-8111-111111111111",
              "points": 3,
              "kills": 2,
              "firstBlood": false,
              "outcome": "win"
            }
          ]
        }
      ]
    }
  ],
  "createdAt": "2026-11-03T18:00:00.000Z"
}
```

## Dudas o cosas que no pude determinar

- No encontré credenciales ni conexión a producción para comprobar datos, conteos o migraciones remotas.
- No encontré un modelo propio completo de `auth.users`; esa tabla pertenece a Supabase Auth y el repositorio solo consume campos concretos.
- No encontré pruebas automatizadas específicas para Administración ni para `admin-users`.
- No encontré política de retención para `login_accesses`.
- No encontré manera de distinguir un cierre automático de uno manual.
- No encontré persistencia de preferencias de Administración.
- No encontré datos de suspensión, cancelación, auditoría o intentos fallidos de autenticación.
