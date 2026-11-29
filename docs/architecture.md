# Arquitectura del proyecto

## Propósito

Torneos TCG administra torneos multijugador de Commander y otros TCG. El organizador gestiona participantes, rondas, resultados y clasificación; la vista pública es de solo lectura.

## Punto de entrada y rutas activas

- `src/main.tsx` carga estilos, traducciones y `App`.
- `src/app/App.tsx` monta `AuthProvider`, `TournamentProvider`, `src/app/AppRouter.tsx` y Vercel Web Analytics una sola vez.
- `src/app/AppRouter.tsx` solo declara las rutas activas y sus guardas (consentimiento, solo local); cada pantalla vive en `src/features/<área>/`. Cada pantalla se carga bajo demanda con `lazyNamed` (React.lazy); las pestañas de un torneo comparten un solo chunk mediante `src/features/tournaments/routes.ts`. Si un chunk de un despliegue anterior ya no existe, `src/lib/chunkReload.ts` recarga la página una vez. `/dashboard` muestra una experiencia distinta según el rol; `/unirse/:token` procesa invitaciones de jugadores y `/perfil` es común a las cuentas autenticadas.

## Estructura de `src/`

| Carpeta            | Contenido                                                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/`             | `App.tsx` (providers), `AppRouter.tsx` (rutas y guardas) y `FormLimits.tsx` (límites globales de formularios).                                                                                                                                                                             |
| `features/<área>/` | Pantallas por área: `auth`, `dashboard`, `tournaments`, `public`, `player`, `counter`, `admin`, `trial`, `profile`, `legal`, `landing` y `showcase`. Sus piezas propias van en `features/<área>/components/`.                                                                              |
| `components/`      | Solo lo compartido entre áreas: `ui/`, `layout/` (`Layout`, `AuthenticatedShell`, `PublicHeader`), `feedback/`, `tournament/` (mesas, reglas de la casa, bitácora, podio y glifos que usan torneo, vista pública, panel, jugador y modo prueba) y `decks/` (`ColorPips`, `PlayerDeckTag`). |
| `styles/`          | CSS por capa, importado en orden desde `src/index.css`; el orden de los imports define la cascada.                                                                                                                                                                                         |
| `i18n/`            | `es/` y `en/`, con un archivo por área (`landing`, `common`, `auth`, `tournaments`, `statistics`, `player`, `admin`, `showcase`) y las mismas claves; cada `index.ts` los une. `i18n/index.ts` inicializa i18next.                                                                         |
| `domain/`          | Lógica pura y sus pruebas (`*.test.ts`).                                                                                                                                                                                                                                                   |
| `state/`           | `AuthContext` y `TournamentContext`.                                                                                                                                                                                                                                                       |
| `data/`            | Repositorios de Supabase.                                                                                                                                                                                                                                                                  |
| `lib/`             | Cliente Supabase, versión legal (`legal.ts`), validación de formularios de cuenta (`authValidation.ts`), GSAP y utilidades.                                                                                                                                                                |
| `test/`            | Configuración de Vitest.                                                                                                                                                                                                                                                                   |

Los imports dentro de `src/` usan el alias `@/` (por ejemplo, `@/components/ui/button`); los `@import` de CSS siguen siendo relativos. Las variables de entorno públicas están documentadas en `.env.example`.

`/estadisticas` es una ruta autenticada que depende del rol: a un `player` le muestra el historial global de sus inscripciones vinculadas; a un `organizer`, las estadísticas de sus torneos (totales, últimos campeones, jugadores frecuentes y comandantes más jugados), calculadas en el navegador con `src/domain/organizerStatistics.ts` sobre los torneos que ya carga la app. Los admins van a `/admin`.

`/mazos` ("Mis mazos", en el menú de la cuenta) es exclusiva de `player`: guarda el enlace de cada mazo de Moxfield o Archidekt (validado en `src/lib/deckValidation.ts`), su nombre y, opcionalmente, el comandante buscado en Scryfall (`src/lib/scryfall.ts`, API pública desde el navegador). Tabla `decks` con RLS por dueño (migración `20261102160000_mazos.sql`). No se lee la lista de Moxfield: no tiene API pública (ver `docs/decisions/0005-mazos.md`). Cada inscripción puede llevar, si el jugador quiere, uno de sus mazos: la RPC `set_my_tournament_deck` copia una "foto" del mazo en `players` (`deck_name`, `deck_url`, `deck_commander`, `deck_commander_image`, `deck_colors`) para que el historial no cambie, y lo rechaza una vez iniciada la primera ronda (`tournament_deck_locked`). Se elige justo después de inscribirse o desde "Mis torneos", y se muestra con `PlayerDeckTag` en la clasificación, la vista pública y la lista de jugadores del organizador (migración `20261102170000_mazo_por_torneo.sql`).

`/contador` también es exclusiva de `player`: un contador de vidas para la mesa (2 a 6 jugadores, dados, moneda y quién empieza) en `src/features/counter/`. No usa Supabase; la partida se guarda en `localStorage` y mantiene la pantalla encendida con la Wake Lock API. Se monta con `Layout immersive`, que en celular oculta la barra inferior; la propia pantalla trae el botón "Volver".

## Capas

`/configuracion` es una ruta autenticada compartida por todos los roles para las preferencias globales de cuenta.

Para organizadores, `/dashboard` muestra el panel operativo y `/dashboard/tournaments` concentra el inventario de torneos propios.

| Capa            | Responsabilidad                                                                 | Ubicación                                      |
| --------------- | ------------------------------------------------------------------------------- | ---------------------------------------------- |
| Dominio         | Tipos, distribución de mesas, emparejamientos, puntuación y estadísticas puros. | `src/domain/`                                  |
| Estado          | Sesión, torneos, modo demo y reglas de transición de rondas.                    | `src/state/`                                   |
| Datos           | Mapeo y operaciones de Supabase.                                                | `src/data/`                                    |
| Infraestructura | Cliente Supabase y utilidades compartidas.                                      | `src/lib/`                                     |
| Presentación    | Rutas, pantallas por área y componentes compartidos.                            | `src/app/`, `src/features/`, `src/components/` |
| Idiomas         | Recursos español/inglés.                                                        | `src/i18n/`                                    |
| Persistencia    | Esquema, RLS, RPCs, migraciones y Edge Functions.                               | `supabase/`                                    |

## Flujos importantes

### Torneos y rondas

Las pantallas de `src/features/tournaments/` usan `TournamentContext`. El contexto aplica las reglas del torneo y delega el emparejamiento a `src/domain/pairing.ts`; la clasificación se calcula con `src/domain/scoring.ts`. En modo remoto, los cambios del organizador se persisten mediante `src/data/tournamentRepository.ts`; los jugadores consultan sus inscripciones mediante `src/data/playerRepository.ts`. Sin Supabase, el estado se conserva en `localStorage` como modo demo. El cliente no se crea al arrancar: `src/lib/supabase.ts` expone `supabaseConfigured` (si hay credenciales) y `loadSupabase()`, que descarga `@supabase/supabase-js` la primera vez que alguien lo pide. `AuthProvider` solo lo carga si hay una sesión guardada, si la ruta no es pública (`/`, `/trial`, `/privacy`, `/terms`, `/t/:slug`) o si la URL trae el retorno de Google o de un correo; así el landing sin sesión no lo descarga. Los repositorios de `src/data/` esperan `loadSupabase()` antes de cada consulta.

Cada torneo guarda sus reglas `tracks_kills` (por defecto, activo) y `tracks_first_blood` (por defecto, inactivo). La primera sangre se persiste en `pod_results.first_blood`, con un único jugador marcado por mesa; no altera puntos ni clasificación. Cuando kills está desactivado, la interfaz, los totales y los desempates la omiten. La migración `20261117120000_reglas_de_partida.sql` conserva esas reglas para los torneos existentes. En Crear torneo y Configuración se agrupan bajo el interruptor «Reglas de la casa» (`HouseRulesFields`): apagado, solo se anotan puntos y resultado. Un torneo nuevo arranca con el interruptor apagado (salvo al repetir uno, que copia sus reglas); al encenderlo, empieza con kills activas. La tercera regla, «Forma de victoria», guarda `tracks_win_method` y `win_methods` (las formas ofrecidas, al menos una) en `tournaments`, y `pod_results.win_method` en el resultado del ganador; `savePod` la descarta si no es una forma habilitada. Las formas viven en `src/domain/winMethods.ts` y coinciden con la restricción de la base (migración `20261128120000_forma_de_victoria.sql`). Mientras esa migración no esté aplicada, `tournamentRepository` no envía esas columnas salvo que el torneo use la regla. La validación y preparación de una mesa al guardar (`podSaveError` y `preparePodForSave` en `src/domain/podSave.ts`) es la misma para el torneo real y para el modo prueba (`/trial`), que también usa `PodCard` (con `onSave`, sin `TournamentProvider`) y `HouseRulesFields` sin las reglas informativas. Debajo, el mismo interruptor agrupa las reglas informativas de la página del torneo, que no cambian la puntuación: `tournaments.max_bracket` (1 a 5; `null`, sin límite) y `tournaments.rule_tags` (`proxies`, `banlist`, `mulligan`), definidas en `src/domain/tournamentRules.ts` y mostradas por `TournamentRuleTags` en la vista pública (migración `20261128140000_reglas_del_torneo.sql`, con el mismo cuidado de no enviar las columnas si el torneo no las usa). Las estadísticas por forma se calculan con `countWinMethods`: «Así se ganó el torneo» en la bitácora (`winMethodStatistics` en `src/domain/statistics.ts`: barras por forma, especialista, la vía más rápida y rarezas) y «Cómo se gana en tus torneos» con la forma favorita de cada comandante en las estadísticas del organizador (`organizerStatistics`), ambas sin consultar la base; «Tu forma de ganar» del jugador sale de la RPC `get_my_player_win_methods` (migración `20261128130000_formas_de_victoria_del_jugador.sql`) y, si falta, la página se muestra sin esa nota.

La pantalla Jugadores puede solicitar una recarga manual del inventario remoto sin reemplazar la pantalla por un estado de carga; esa acción actualiza el estado compartido de `TournamentContext`.

Las mesas contienen de 3 a 5 jugadores. Un participante puede ser manual, sin cuenta, o estar vinculado opcionalmente a una cuenta con rol `player`; ambos participan en el mismo emparejamiento. Un nombre puede coexistir de forma temporal solo entre una inscripción manual y una vinculada, pero ninguna ronda se genera hasta que el organizador renombre al participante manual. El emparejamiento prioriza evitar rivales repetidos y luego aproxima las puntuaciones. Una ronda solo se termina cuando todas sus mesas tienen resultados válidos. Dos tareas de `pg_cron` cierran lo olvidado: `complete_expired_rounds` (cada 5 minutos) termina las rondas con más de 48 horas activas y completa como empate solo los asientos sin resultado; `finalize_idle_tournaments` (cada hora) finaliza los torneos con todas sus rondas planificadas completas 24 horas después de la última, o tras 30 días sin actividad (migración `20261102150000_cierre_automatico_de_torneos.sql`). Mientras tanto, "Mis torneos" muestra el torneo como "Esperando cierre". La clasificación (`compareStandings` en `src/domain/scoring.ts`) ordena por puntos, victorias, empates, menos derrotas, win rate, kills y promedio de puntos de los rivales; quien empata en todo comparte el puesto. Las RPC de estadísticas de jugador replican ese orden (migración `20261102120000_desempates_de_clasificacion.sql`); si cambia, hay que cambiar ambos lados. Cada mesa guarda `pods.finished_at` (migración `20261102130000_tiempo_de_mesa.sql`): `savePod` lo anota la primera vez que la mesa queda con todos sus resultados y el organizador puede corregirlo como minutos:segundos desde el inicio de la ronda. `src/domain/timing.ts` calcula y formatea la duración; alimenta "Terminó a los…" en Rondas y la vista pública el récord "Victoria más rápida", la columna informativa "Victoria prom." de la clasificación (`averageWinTime`, no afecta el orden) y la tarjeta "Tiempo de victoria" de `/estadisticas` (RPC `get_my_player_win_times`, migración `20261102140000_tiempos_de_jugador.sql`).

Los organizadores generan un enlace revocable y su QR asociado. El enlace conserva un token opaco; la misma invitación incluye un código manual corto y único. Una cuenta `player` abre el enlace o escribe el código y se inscribe por una función protegida de Supabase; su inscripción se asocia con su cuenta y alimenta su panel e historial. Las cuentas de organizador no pueden vincularse como participantes.

Las fotos de perfil se guardan en el bucket público `profile-avatars` de Supabase Storage, con una carpeta por cuenta protegida por RLS. El nombre y la URL se conservan en `profiles` y se replican en cada inscripción vinculada para los listados y la vista pública; los nombres vinculados solo se administran desde el perfil. Los participantes manuales y quienes no tengan foto mantienen el monograma de iniciales.

### Estadísticas globales de jugador

La RPC `get_my_player_statistics()` calcula torneos, rondas, resultados, puntos, kills y podios para las filas de `players` cuyo `profile_id` coincide con `auth.uid()`. Un podio se cuenta al finalizar el torneo o al completar todas sus rondas planificadas. La función se ejecuta con permisos controlados y no expone resultados ajenos al cliente. Los participantes manuales, que no tienen `profile_id`, no forman parte de este historial. `get_my_player_tournament_results()` devuelve el historial por torneo con la posición (provisional mientras el torneo sigue en juego), con el mismo criterio de clasificación. `get_my_recent_results()` devuelve los últimos resultados para la "forma reciente". La pantalla `/estadisticas` reutiliza las notas y los glifos de `BattleLedger`; si estas dos RPC fallan, muestra igual el resumen.

### Autenticación y permisos

`AuthContext` expone la sesión y los roles. Los roles de aplicación son `player`, `organizer`, `admin` y `super_admin`. Al iniciar sesión por primera vez, una cuenta nueva escoge entre `player` y `organizer`, salvo que llegue mediante `/unirse/:token`: en ese flujo se bloquea automáticamente como `player` para continuar la inscripción. La ruta de invitación queda temporalmente en `sessionStorage` durante el regreso desde OAuth para reanudar el flujo. Solo un `super_admin` puede modificar un rol ya bloqueado. `admin` y `super_admin` entran a la consola administrativa y no pueden crear torneos; esa acción se reserva al rol `organizer`. Hasta completar la selección, las funciones de organización e inscripción permanecen bloqueadas por RLS, triggers y funciones de Supabase, no solo por la interfaz. La recuperación solicita un correo en `/forgot-password`; Supabase envía un enlace de un solo uso a `/reset-password`, donde la sesión temporal permite definir y confirmar la nueva contraseña. Las cuentas con identidad de correo también pueden cambiar su contraseña desde Perfil al validar la actual; las cuentas que solo usan Google muestran que su contraseña se administra desde Google. La cuenta (foto, apodo y rol, con el menú de Perfil, Configuración y Cerrar sesión) vive en el header de `AuthenticatedShell`, arriba a la derecha; el sidebar y la barra inferior de celular quedan solo para navegar. Una pantalla puede reemplazar la navegación del sidebar con la prop `sidebarSections` de `Layout` (y, con `renderMobile`, también la barra inferior de celular); Administración la usa para sus secciones. Una persona puede eliminar su propia cuenta desde Perfil tras escribir `ELIMINAR`; la Edge Function siempre usa la identidad autenticada y nunca acepta un identificador de cuenta arbitrario. La eliminación se bloquea si la cuenta posee torneos. Para cuentas sin torneos, elimina su avatar y desvincula sus inscripciones (`profile_id` y `avatar_url`) para preservar los resultados antes de borrar la cuenta de Auth.

Cada perfil tiene un nombre (`display_name`, privado: `profiles` solo lo leen la propia cuenta y los admins) y un apodo (`nickname`, único sin distinguir mayúsculas). El apodo es lo que se copia a `players.name` en las inscripciones vinculadas y lo que muestra el header de la cuenta. Se elige al registrarse con correo; con Google se genera a partir del primer nombre y se confirma en `/completar-perfil`. `AuthContext.saveNickname` valida y guarda el apodo con la RPC `is_nickname_available`.

La consola de administración (`/admin`) guarda su sección, filtros, orden, página y cuenta abierta en la URL (`useAdminUrl`). Las acciones administrativas quedan en `admin_audit_log`; suspender una cuenta usa el ban de Supabase Auth; los inicios de sesión fallidos se registran, con límite, en `failed_login_attempts` mediante la acción sin sesión `log-login-failure` de la Edge Function; y un `super_admin` no puede modificar a otro desde la aplicación. Detalle en `docs/decisions/0006-consola-de-administracion.md` y `docs/administracion-analisis.md`.

### Analítica

`src/app/App.tsx` monta `Analytics` de `@vercel/analytics/react` una sola vez. Vercel configura el script durante los despliegues y la aplicación no emite eventos personalizados; solo se registran vistas de página y transiciones de ruta para la analítica web agregada.

### Internacionalización

Los textos viven en `src/i18n/es/` y `src/i18n/en/`, partidos por área con el mismo nombre de archivo en ambos idiomas; `src/i18n/i18n.test.ts` comprueba que las claves coincidan. Cualquier texto nuevo visible debe existir en los dos idiomas, en el archivo del área que corresponda. No agregues cadenas visibles hardcodeadas cuando ya se use una clave de traducción en esa pantalla.

## Fuentes de verdad de trabajo

- `AGENTS.md`: reglas de trabajo y contexto duradero.
- `docs/pendientes.md`: backlog de producto.
- `docs/prompts.md`: prompts reutilizables para agentes.
- `docs/decisions/`: decisiones técnicas con impacto futuro.
- `docs/auditoria-visual.md`: normalización visual resuelta y pendiente.
- `README.md`: presentación del producto (en inglés).
- `docs/setup.md`: instalación local, Supabase y despliegue (en inglés).

## Validación

- Estilo estático: `npm run lint`.
- Lógica de dominio: `npm test`.
- Integración del cliente: `npm run build`.

Ejecuta solo la validación proporcional al cambio; compila cuando se modifiquen rutas, estado, dependencias de interfaz o integración.
