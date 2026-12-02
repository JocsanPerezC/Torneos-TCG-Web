# 0010. Vista previa al compartir

Fecha: 2026-12-02

## Contexto

Los organizadores comparten la vista pública, la invitación y los perfiles por WhatsApp o Discord, y el enlace salía sin imagen ni descripción. Esas apps no ejecutan JavaScript: solo leen las etiquetas Open Graph del HTML, y la app es una SPA con un único `index.html`.

## Decisión

- `index.html` trae una vista previa general (título, descripción, `og:*`, `twitter:*` y `public/og-image.png`, de 1200 × 630) entre los comentarios `<!-- vista-previa -->` y `<!-- /vista-previa -->`.
- `api/share.ts` es una función de Vercel (la primera del proyecto). `vercel.json` le reescribe `/t/:slug`, `/u/:apodo` y `/unirse/:token`. Toma el `index.html` del mismo despliegue, consulta Supabase con la clave pública (`get_public_tournament`, `get_public_profile`, `get_joinable_tournament`, todas abiertas a `anon`) y cambia ese bloque y el `<title>` por el nombre y el estado del torneo, del jugador o de la invitación. Si algo falla, deja la vista previa general. La respuesta se guarda 5 minutos en el CDN.
- La imagen es la misma para todo el sitio; el nombre y el estado van en el título y la descripción. Una imagen por torneo necesitaría `@vercel/og` y se descartó por ahora.
- En la app, «Compartir» (`src/components/ui/ShareButton.tsx`) abre el menú de compartir del sistema (celular y computadora; en Windows, el de Windows) y, donde el navegador no lo ofrece (Firefox de escritorio), copia el enlace. Está en el Resumen del torneo (`PublicLinkPanel`, con Copiar y Vista pública) y en la vista pública.

## Consecuencias

- La función lee `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (o sus nombres `NEXT_PUBLIC_*`) de las variables de Vercel en tiempo de ejecución: deben estar disponibles para las funciones, no solo para el build.
- Si se edita la cabecera de `index.html`, hay que conservar los dos comentarios del bloque.
- `og-image.png` sale de `scripts/og-image.html` (instrucciones dentro) y queda fuera de la caché del service worker.
- Los textos de la vista previa están solo en español: los lectores de enlaces no dicen su idioma.
- En `npm run dev` no hay funciones: la vista previa solo se prueba en un despliegue de Vercel. En los despliegues de vista previa con protección de Vercel, la función no puede leer su propio `index.html`.
