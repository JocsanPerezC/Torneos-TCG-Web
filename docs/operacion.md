# Operación

Notas internas para mantener EDH Tournaments en producción: Supabase, migraciones y despliegue. Este repositorio no tiene licencia abierta (ver [LICENSE](../LICENSE)).

## Variables de entorno

Están en [.env.example](../.env.example). Todas son públicas y terminan en el navegador:

| Variable                  | Para qué                                                               |
| ------------------------- | ---------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`       | URL del proyecto de Supabase.                                          |
| `VITE_SUPABASE_ANON_KEY`  | Clave anónima pública.                                                 |
| `VITE_PUBLIC_APP_URL`     | Base de los enlaces compartidos: invitaciones, QR y perfiles públicos. |
| `VITE_TURNSTILE_SITE_KEY` | Clave pública opcional de Cloudflare Turnstile.                        |
| `VITE_GOOGLE_CLIENT_ID`   | Client ID web de Google para el botón oficial (opcional, ver abajo).   |

En producción, `VITE_PUBLIC_APP_URL` debe tener el dominio (por ejemplo `https://edh-tournaments.vercel.app`) o quedar vacía, para usar la dirección desde la que se abre la app. Si dice `http://localhost:5173`, las invitaciones y los perfiles compartidos apuntan a localhost. Para probar invitaciones desde un celular en la misma red, usa la dirección `Network` que muestra Vite.

Nunca pongas la clave `service_role` en el frontend ni en `.env.local`.

Sin las variables de Supabase, la app arranca en modo demo con `localStorage` y un torneo de ejemplo. `/muestrario` muestra los componentes y solo responde en `localhost`.

## Supabase

1. Vincular el proyecto y aplicar las migraciones:

   ```bash
   npx supabase login
   npx supabase link --project-ref REF_DEL_PROYECTO
   npx supabase db push
   ```

2. En **Authentication**, agregar las URL de redirección del entorno, incluidas `/auth/confirmed` y `/reset-password` (y el callback de Google).
3. Desplegar la Edge Function de gestión de usuarios:

   ```bash
   npx supabase functions deploy admin-users --no-verify-jwt
   ```

   Solo usa la API de administración después de verificar el rol de quien llama; Supabase le entrega la clave `service_role` de forma segura en ejecución.

4. Promover el primer `super_admin` desde el SQL Editor con el UUID de **Authentication > Users**:

   ```sql
   update public.profiles
   set role = 'super_admin'
   where id = 'UUID-DEL-USUARIO';
   ```

### Inicio de sesión con Google sin el dominio de Supabase

Con `VITE_GOOGLE_CLIENT_ID`, «Continuar con Google» usa el botón oficial de Google: la sesión se abre en la propia página con `signInWithIdToken` y Google no muestra `TU-PROYECTO.supabase.co`. Sin la variable, se usa la redirección por Supabase de siempre. Ver [ADR 0008](decisions/0008-google-sin-dominio-de-supabase.md).

1. En **Google Cloud > APIs y servicios > Credenciales**, abrir el cliente OAuth web que ya usa Supabase y, en **Orígenes autorizados de JavaScript**, agregar `http://localhost`, `http://localhost:5173` y el dominio de producción (por ejemplo `https://edh-tournaments.vercel.app`).
2. En **Google Cloud > Pantalla de consentimiento de OAuth (Branding)**, poner el nombre «EDH Tournaments» y, si se quiere, el logo.
3. En Supabase, **Authentication > Sign In / Providers > Google**, agregar el mismo Client ID en **Client IDs** (autorizados) si no está.
4. Poner el Client ID en `VITE_GOOGLE_CLIENT_ID` (en `.env.local` y en Vercel) y volver a desplegar.

`vercel.json` ya permite los scripts y marcos de `accounts.google.com/gsi` y envía el origen como referrer (`strict-origin-when-cross-origin`), que el botón necesita.

### Seguridad en producción

1. En **Authentication > Sign In / Providers**, activar la confirmación de correo y limitar los enlaces de un solo uso a una hora o menos.
2. En **Authentication > Password security**, exigir al menos 8 caracteres y activar la protección contra contraseñas filtradas si el plan lo permite.
3. Crear un widget de Cloudflare Turnstile por dominio, poner su clave pública en `VITE_TURNSTILE_SITE_KEY` y, en **Authentication > Bot and Abuse Protection**, activar Turnstile para registro, inicio de sesión y recuperación de contraseña, guardando la clave secreta.
4. En **Authentication > Rate Limits**, ajustar los límites al tráfico esperado; activar MFA para administradores.

La migración `20261117130000_endurecer_registro.sql` también quita la búsqueda pública de cuentas por correo y limita las RPC de cuenta a solicitudes autenticadas.

### Migraciones

`supabase/migrations/` parte de seis archivos temáticos (esquema, cuentas y roles, torneos, invitaciones, perfil y seguridad) que consolidan el historial anterior; ver [ADR 0004](decisions/0004-consolidacion-de-migraciones.md). Las migraciones aplicadas no se editan: cada cambio va en una migración nueva y fechada. Las posteriores se aplican con `npx supabase db push` o pegándolas **en orden** en el SQL Editor:

| Migración                                        | Agrega                                 |
| ------------------------------------------------ | -------------------------------------- |
| `20261030120000_apodo_de_jugador`                | Apodo público.                         |
| `20261030130000_historial_de_jugador`            | Historial del jugador.                 |
| `20261102120000_desempates_de_clasificacion`     | Desempates de la clasificación.        |
| `20261102130000_tiempo_de_mesa`                  | Tiempo en que terminó cada mesa.       |
| `20261102140000_tiempos_de_jugador`              | Tiempos de victoria del jugador.       |
| `20261102150000_cierre_automatico_de_torneos`    | Cierre automático de rondas y torneos. |
| `20261102160000_mazos`                           | Mis mazos.                             |
| `20261102170000_mazo_por_torneo`                 | Mazo por inscripción.                  |
| `20261102180000_permisos_de_perfil`              | Permisos de columnas del perfil.       |
| `20261117120000_reglas_de_partida`               | Reglas de kills y primera sangre.      |
| `20261117130000_endurecer_registro`              | Registro endurecido.                   |
| `20261126120000_consola_admin`                   | Consola de administración.             |
| `20261127120000_borrar_torneo_sin_scoring_rules` | Arreglo al borrar torneos.             |
| `20261128120000_forma_de_victoria`               | Regla de forma de victoria.            |
| `20261128130000_formas_de_victoria_del_jugador`  | Formas de victoria del jugador.        |
| `20261128140000_reglas_del_torneo`               | Bracket máximo y etiquetas.            |
| `20261129130000_perfil_publico`                  | Perfil público del jugador.            |
| `20261201120000_actividad_completa`              | Actividad completa en Administración.  |

La app sigue funcionando mientras las más nuevas están pendientes: la forma de victoria, las reglas del torneo y el perfil público se ocultan hasta que se aplica su migración.

## Despliegue

En Vercel: configurar las variables `VITE_` del proyecto y publicar `dist/`. [vercel.json](../vercel.json) redirige todas las rutas a `index.html` para el enrutamiento del navegador. Vercel Web Analytics se activa solo al desplegar.

### App instalable (PWA)

Cada build genera `manifest.webmanifest`, `sw.js` y `registerSW.js` en `dist/`. Después de un despliegue, quien tenga la app abierta recibe la versión nueva al volver a abrirla o recargar (el service worker nuevo se activa solo). Para probarla en local hay que usar el build (`npm run build` y `npx vite preview`), porque en `npm run dev` el service worker está apagado. Si cambia el logo, hay que regenerar los PNG de `public/icons/` (192, 512, maskable 512 con fondo y apple-touch 180).
