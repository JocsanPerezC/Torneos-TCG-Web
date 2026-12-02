# ADR 0006: consola de administración

- Estado: aceptada
- Fecha: 2026-11-26
- Migración: `supabase/migrations/20261126120000_consola_admin.sql`

## Registro de auditoría en la base

### Decisión

Las acciones administrativas se guardan en `admin_audit_log` (responsable, acción, objetivo, fecha y un detalle sin datos sensibles). Solo escriben ahí la Edge Function `admin-users` (con `service_role`) y dos triggers: el cambio de rol hecho con la sesión de otra cuenta (`set_profile_role`) y el borrado de un torneo ajeno por un admin. El cliente no puede insertar; `admin` y `super_admin` leen por RLS.

### Consecuencias

- Acciones registradas: editar cuenta (qué campos, nunca la contraseña ni la foto), cambiar rol, suspender, reactivar y eliminar cuenta, y eliminar torneo ajeno.
- Las altas, ediciones y bajas de jugadores manuales desde la consola no se registran: los triggers de `players` también se disparan al borrar un torneo entero.
- Para registrar una acción nueva hay que ampliar el `CHECK` de `action` en una migración.
- Desde `20261201120000_actividad_completa.sql`, «Actividad» también muestra la actividad de la app: torneo creado, finalizado (por su dueño o por el cierre automático) y eliminado por cualquiera (`details.byAdmin` marca el caso anterior); cuenta creada, rol elegido al registrarse y cuenta eliminada por su dueño (`account.closed`, que escribe la Edge Function). Los torneos que caen en cascada al eliminar una cuenta no se registran. Si el registro falla, los triggers avisan con un `WARNING` y la acción sigue.

## Suspensión con Supabase Auth

### Decisión

Suspender una cuenta usa `ban_duration` de Supabase Auth desde la Edge Function: la cuenta no puede iniciar sesión ni renovar su sesión. `profiles.suspended_at` y `suspended_reason` solo la muestran en la consola; las cuentas no pueden escribir esas columnas.

### Consecuencias

- La sesión abierta de una cuenta suspendida dura hasta que vence su token de acceso (una hora como máximo).
- Sus torneos, inscripciones y resultados se conservan; reactivar quita el ban.

## Protección entre superadministradores

### Decisión

Un `super_admin` no puede editar, cambiar de rol, suspender ni eliminar a otro `super_admin` desde la aplicación (Edge Function y `set_profile_role`). Eso solo se hace desde la base de datos.

## Intentos de inicio de sesión fallidos

### Decisión

Cuando Supabase responde `invalid_credentials`, la pantalla de acceso avisa a la acción `log-login-failure` de la Edge Function, que no exige sesión. Se guarda el correo enmascarado y su hash, la cuenta si existe, la IP, la ubicación aproximada y el navegador, durante 90 días. Es informativo: nunca bloquea el inicio de sesión.

### Consecuencias

- Como cualquiera puede llamar a la acción, se limita a 10 registros por correo y 100 por IP cada hora. El límite por IP es alto para no perder intentos de muchas personas detrás de la misma red; pasado el límite, el intento solo deja de registrarse.
- La respuesta es siempre la misma, exista o no la cuenta, para no revelar qué correos están registrados.
- Solo `super_admin` los lee, con las RPC `admin_failed_logins` y `admin_access_stats`.

## Estado de la consola en la URL

### Decisión

La sección, la búsqueda, los filtros, el orden, la página y la cuenta abierta de `/admin` viven en los parámetros de la URL (`useAdminUrl`), no en memoria. Así sobreviven a recargar y se pueden compartir. La caché en memoria (`adminCache`) queda solo para los datos.
