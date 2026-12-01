# 0009. App instalable (PWA)

Fecha: 2026-12-01

## Contexto

Se quería poder usar la app como una aplicación (ícono propio, ventana propia) en computadora y celular, y que el contador de vidas funcione en tiendas sin señal, sin mantener instaladores ni versiones aparte. También es la base para publicar en Play Store más adelante (TWA).

## Decisión

- `vite-plugin-pwa` genera el manifest y un service worker de Workbox (`registerType: 'autoUpdate'`). Nombre «EDH Tournaments», `start_url` `/dashboard`, `display: standalone`, colores `#fcfaec`, íconos en `public/icons/`.
- El service worker guarda en caché los archivos de la app (JS, CSS, HTML, imágenes) y las fuentes de Google. Las peticiones a Supabase, Google Identity, Scryfall y Vercel Analytics no pasan por él: los datos siempre vienen de la red. Las rutas con extensión (sitemap, robots, verificación de Google) quedan fuera del fallback a `index.html`.
- Sin conexión, `OfflineNotice` explica qué funciona. `AuthContext` guarda el último rol de cada cuenta en `localStorage` y lo usa mientras llega el perfil o si no llega, para que un jugador sin señal siga viendo su menú y su contador.
- En la app instalada, el landing manda al panel a quien ya tiene sesión; en el navegador no cambia.
- No hay, por ahora, un botón propio de «Instalar»: se usa el del navegador.

## Consecuencias

- Tras un despliegue, la versión nueva aparece al reabrir o recargar la app, no al instante.
- `vercel.json` permite `fonts.googleapis.com` y `fonts.gstatic.com` en `connect-src`, porque el service worker descarga las fuentes.
- El rol guardado solo decide qué se muestra; los permisos los siguen aplicando RLS y las funciones de Supabase.
- La app Android (TWA) se genera con PWABuilder (paquete `app.vercel.edh_tournaments.twa`). `public/.well-known/assetlinks.json` lleva la huella de su llave de firma para que abra sin barra de direcciones; si cambia la llave, hay que actualizarlo. La llave no se guarda en el repositorio.
- `vite-plugin-pwa` trae `workbox-build` como dependencia de desarrollo (con avisos moderados de `npm audit` en `glob`/`minimatch` que solo afectan al build).
