---
name: pantalla-nueva
description: Crea una pantalla o ruta nueva de la app con todas sus piezas en su sitio (ruta lazy en AppRouter, carpeta en src/features, textos ES/EN, estilos en el orden de index.css, muestrario y documentación). Úsala cuando pidan una página, sección o ruta nueva.
---

<!-- Skill del proyecto. La misma copia vive en .claude/skills/ (Claude Code) y .agents/skills/ (Codex): si cambias una, cambia la otra. -->

# Pantalla nueva

Antes de editar lee `docs/architecture.md` (rutas y estructura) y, si la pantalla tiene diseño propio, `docs/design-system.md`. Toma como modelo una pantalla parecida que ya exista: `src/features/decks/` (ruta solo para jugadores) o `src/features/about/` (pública).

## 1. Decide con el usuario (si no está claro)

- Área (`src/features/<área>/`, nombre corto en inglés y minúsculas) y ruta (en español, como `/mazos` o `/estadisticas`, salvo rutas técnicas).
- Quién la ve: pública, con sesión (`ConsentGuard`), solo un rol (`isPlayer`, `isOrganizer`, admin) o solo local (`LocalOnly`).
- Si aparece en un menú.

## 2. Piezas

1. **Pantalla**: `src/features/<área>/<Nombre>Page.tsx` con export con nombre. Si depende de sesión o rol, agrega `<Nombre>Route.tsx` que redirige y monta `Layout`, como `src/features/decks/DecksRoute.tsx`. Las piezas propias van en `src/features/<área>/components/`; antes de crear una, busca en `src/components/`.
2. **Ruta**: en `src/app/AppRouter.tsx`, `const X = lazyNamed(() => import('@/features/<área>/<Archivo>'), '<Export>')` y su `<Route>`, envuelto en `ConsentGuard` si es con sesión. Imports con `@/`, nunca relativos.
3. **Textos**: claves bajo `app.<área>`. Si el área ya tiene archivo en `src/i18n/es/` y `src/i18n/en/`, usa ese; si no, crea el mismo archivo en los dos idiomas (con el comentario de cabecera de los demás) y súmalo a `app` en ambos `index.ts`. Ningún texto visible escrito en el componente, tampoco `aria-label` ni `title`.
4. **Estilos**: primero las clases y componentes existentes. Si hace falta CSS propio, va en el archivo del área en `src/styles/`; si es un área nueva, crea `<área>.css` e impórtalo en `src/index.css` antes de `showcase.css` (el orden es la cascada). Solo tokens de `src/styles/base.css`; incluye en el mismo archivo sus reglas para 390 px.
5. **Formularios**: valida cada campo y muestra el error junto a él (patrón de `src/lib/account/authValidation.ts` y `AuthPage.tsx`).
6. **Datos**: si lee o guarda datos, pasa por `src/data/` y respeta el modo demo; si hace falta tocar la base, usa la skill `migracion`.
7. **Menú**: si va en la navegación de la cuenta, agrégala en `src/components/layout/AuthenticatedShell.tsx`. Si es pública e indexable, súmala a `public/sitemap.xml`.
8. **Muestrario**: si la pantalla exige sesión, agrega una variante con datos de `src/features/showcase/fixtures.ts` en `AppSections.tsx` y su entrada en la lista `sections` de `ComponentShowcasePage.tsx` (con su clave en `src/i18n/*/showcase.ts`).
9. **Documentación**: actualiza `docs/architecture.md` (tabla de `features/` y el párrafo de la ruta). Si el trabajo venía de `docs/pendientes.md`, márcalo ahí. Si cambia una frontera o una fuente de verdad, usa la skill `decision`.

## 3. Validación

`npm run build`, `npm run lint` y `npm test` (incluye la prueba de paridad ES/EN de `src/i18n/i18n.test.ts`). Después, la skill `captura` sobre la pantalla o su sección del muestrario, en computadora y celular.

Informe: ruta y quién la ve, archivos creados y modificados, validación y capturas.
