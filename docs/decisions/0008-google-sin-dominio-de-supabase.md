# 0008. Inicio de sesión con Google sin el dominio de Supabase

Fecha: 2026-11-30

## Contexto

Con `signInWithOAuth`, Google redirige al callback del proyecto de Supabase y su pantalla dice «Ir a TU-PROYECTO.supabase.co». Mostrar otro dominio exige un dominio personalizado de Supabase (de pago) o verificar la marca en Google, que se traba porque el callback no es un dominio propio.

## Decisión

Si existe `VITE_GOOGLE_CLIENT_ID`, el botón «Continuar con Google» usa Google Identity Services (el botón oficial, con FedCM cuando el navegador lo admite). Google entrega un ID token en la propia página y la app abre la sesión con `supabase.auth.signInWithIdToken`, con un nonce de un solo uso (Google recibe su SHA-256 y Supabase el valor original). Si Turnstile está activo, el token del captcha va en la misma llamada. Sin la variable, o si el script de Google no carga, se mantiene `signInWithOAuth`.

## Consecuencias

- Google muestra el nombre de la app o el dominio desde el que se abre, no el de Supabase. Gratis.
- El botón lo dibuja Google (estilo propio, no el de la app); se muestra solo cuando el consentimiento legal y el captcha están listos.
- `vercel.json` permite `accounts.google.com/gsi` en `script-src`, `style-src`, `connect-src` y `frame-src`, y el referrer pasa de `no-referrer` a `strict-origin-when-cross-origin` (el botón valida el origen).
- El Client ID debe tener los orígenes de JavaScript autorizados y figurar entre los Client IDs del proveedor Google en Supabase.
