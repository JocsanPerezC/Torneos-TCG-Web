# Contexto del frontend

- La aplicación arranca en `src/main.tsx` y `src/app/App.tsx`; `src/app/AppRouter.tsx` solo declara las rutas.
- Importa siempre con el alias `@/` (por ejemplo, `@/components/ui/button`), no con rutas relativas.
- Cada pantalla vive en `src/features/<área>/`, con sus piezas propias en `components/`. Lo que comparten varias áreas va en `src/components/` (`ui/`, `layout/`, `feedback/`, `tournament/`, `decks/`); si una pieza de un área empieza a usarse en otra, muévela ahí.
- Los estilos están en `src/styles/`, importados en orden desde `src/index.css`; agrega reglas en el archivo de su área y respeta ese orden.
- El estado de autenticación y torneos vive en `src/state/`. La lógica pura de emparejamientos, puntuación y clasificación vive en `src/domain/`; no la dupliques en componentes.
- La persistencia pasa por `src/data/` y `src/lib/supabase/client.ts`. El modo demo usa `localStorage` cuando Supabase no está configurado. El cliente se carga bajo demanda: usa `await loadSupabase()` para consultar y `supabaseConfigured` para saber si hay Supabase; no lo importes de forma estática.
- Todo texto visible nuevo debe tener claves equivalentes en español e inglés en `src/i18n/es/` y `src/i18n/en/` (en el archivo del área que corresponda, el mismo en ambos idiomas), y consumirlas desde la interfaz activa.
- Para cambios de UI, reutiliza las clases y componentes existentes antes de añadir estilos nuevos. Valida con compilación; agrega pruebas cuando cambie lógica observable.
- Para cambios visuales, consulta `docs/design-system.md` y conserva los tokens, responsive, accesibilidad e i18n.
- Todo formulario valida cada campo y le dice al usuario, junto al campo, qué está mal (patrón de `src/lib/account/authValidation.ts` y `AuthPage.tsx`). `src/app/FormLimits.tsx` traduce los mensajes nativos: si cambias su lógica, limpia siempre el mensaje anterior.
