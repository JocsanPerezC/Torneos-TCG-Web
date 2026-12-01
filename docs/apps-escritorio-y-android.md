# Apps para Windows y Android

Estado al 2026-12-01: la PWA está hecha y probada en la rama `pwa`, sin publicar en `main`. Este documento guarda el objetivo, lo hecho y lo que falta, para retomarlo.

## Objetivo

1. **Organizadores:** poder compartirles un instalador para Windows (un «.exe» o equivalente) para que tengan la app como programa en la compu de la tienda.
2. **Jugadores:** que también la tengan en el celular. Primero **Android**; iPhone queda fuera por ahora (App Store cuesta 99 USD al año y Apple suele rechazar apps que solo envuelven una web).

Las dos se construyen sobre la **PWA**: es la misma web, instalable, que se actualiza sola con cada despliegue.

## Hecho (rama `pwa`)

- PWA con `vite-plugin-pwa`: manifest, service worker de Workbox e íconos en `public/icons/`. Detalle técnico en [decisions/0009-app-instalable.md](decisions/0009-app-instalable.md) y en [architecture.md](architecture.md) («App instalable (PWA)»).
- La app instalada abre en `/dashboard` (sin sesión, en `/login`); dentro de ella, el landing manda al panel a quien tiene sesión.
- Sin conexión: la app abre, el contador funciona y aparece un aviso; los datos de Supabase necesitan internet.
- El último rol de cada cuenta se recuerda en el dispositivo para que un jugador sin señal vea su menú y su contador.
- Probado con `npm run build` + `npx vite preview` (instalada desde Brave en Windows): se instala, abre en su ventana y funciona.
- Sin botón propio de «Instalar app» por ahora: se usa el del navegador.

## Falta

### 1. Publicar la PWA en producción

- Revisar la rama `pwa`, unirla a `main` y desplegar. Las tiendas necesitan la dirección pública real (`edh-tournaments.vercel.app`).
- Antes, opcional: probarla en el celular con el enlace de prueba que Vercel crea para la rama.
- Si hubiera que revertir: Instant Rollback de Vercel para la web y, para limpiar los service workers ya instalados, desplegar con `selfDestroying: true` en `VitePWA` (un `git revert` solo no basta, porque `vercel.json` devuelve `index.html` para el `sw.js` borrado y el navegador no lo desinstala).

### 2. Windows para organizadores: Microsoft Store (recomendado)

Un paquete de Windows generado desde la PWA con [PWABuilder](https://www.pwabuilder.com). Elegido sobre Tauri o Electron porque:

- Microsoft lo firma al publicarlo en la Store: sin el aviso «Windows protegió tu PC».
- Por dentro usa Edge, así que el inicio con Google funciona igual que en la web (Google bloquea su inicio de sesión dentro de ventanas embebidas de Tauri/Electron).
- Se actualiza solo con cada despliegue de `main`.

Pasos:

1. Crear la cuenta de desarrollador en Microsoft Partner Center (personal: unos 19 USD una vez, con verificación de identidad). Lo hace el dueño de la cuenta.
2. Reservar el nombre «EDH Tournaments» y copiar la identidad del paquete y del editor.
3. Generar el paquete (MSIX) en PWABuilder con esos datos, a partir de `https://edh-tournaments.vercel.app`.
4. Subirlo a la Store: descripción, capturas, clasificación por edad y política de privacidad (`/privacy`).
5. Esperar la revisión (horas a días) y compartir el enlace de la Store a los organizadores.

Si se quisiera un `.exe` fuera de la Store: Tauri con la web cargada o empaquetada, más un flujo propio para Google (abrir el navegador del sistema y volver con un enlace de la app) y un certificado de firma (Azure Trusted Signing desde unos 10 USD al mes, o un certificado de 100–400 USD al año).

### 3. Android para jugadores: Play Store como TWA

Una app Android liviana (Trusted Web Activity) que abre la PWA en Chrome a pantalla completa. El inicio con Google funciona y se actualiza sola.

1. Generar el proyecto con PWABuilder (Android) o Bubblewrap: da un APK (para instalar directo) y un AAB (para Play Store).
2. Crear la llave de firma y **guardarla en un lugar seguro** (sin ella no se pueden publicar actualizaciones). No va al repositorio.
3. Publicar `/.well-known/assetlinks.json` en la web con la huella de esa llave, para que no aparezca la barra con la URL. Revisar que `vercel.json` no lo mande a `index.html`.
4. Cuenta de Google Play Console (25 USD una vez). Las cuentas personales nuevas deben hacer una prueba cerrada con unos 12 testers durante 14 días antes de publicar.
5. Mientras tanto, el APK se puede compartir directo (el usuario debe permitir «instalar apps de origen desconocido»), o los jugadores pueden usar «Agregar a la pantalla de inicio» desde Chrome.

### Pendientes menores

- Botón propio de «Instalar app» (en Configuración; en iPhone, instrucciones de Compartir → Agregar a inicio).
- Probar el inicio con Google en la app instalada desde producción.
- `npm audit` marca 4 avisos moderados en `glob`/`minimatch`, que trae `workbox-build`; solo afectan al build.
