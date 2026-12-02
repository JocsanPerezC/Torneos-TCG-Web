---
name: orientacion
description: Antes de una tarea amplia o poco clara, lee las reglas y la arquitectura del proyecto, ubica las rutas y archivos activos y resume alcance, riesgos y validación, sin editar nada. Úsala al empezar algo que toca varias áreas o cuando no está claro dónde vive lo que se pide.
---

<!-- Skill del proyecto. La misma copia vive en .claude/skills/ (Claude Code) y .agents/skills/ (Codex): si cambias una, cambia la otra. -->

# Orientación

No edites nada en esta fase.

## 1. Leer lo justo

- `AGENTS.md` y el `AGENTS.md` de la carpeta objetivo (`src/AGENTS.md`, `supabase/AGENTS.md`).
- `docs/architecture.md`.
- Según la tarea: `docs/design-system.md` (visual), `docs/pendientes.md` (si viene del backlog), `docs/decisions/` (si toca algo ya decidido; empieza por los títulos con `grep -h "^#" docs/decisions/*.md`), `docs/operacion.md` (despliegue, variables de entorno, Supabase).

## 2. Ubicar lo activo

- La ruta en `src/app/AppRouter.tsx` y el archivo que carga su `lazyNamed`: esa es la pantalla activa. No asumas que un componente con nombre parecido está en uso; confírmalo con `grep` de sus imports.
- Lógica pura en `src/domain/`, estado en `src/state/`, persistencia en `src/data/`, textos en `src/i18n/es|en/<área>.ts`, estilos en `src/styles/<área>.css`.
- Si toca la base, la última migración que define cada tabla o función afectada.

## 3. Resumen para el usuario

Breve y en español:

- **Alcance**: qué se pide, en una o dos frases, y qué queda fuera.
- **Archivos**: los que habría que tocar, con ruta.
- **Riesgos**: modo demo, permisos o RLS, textos en dos idiomas, 390 px, migraciones pendientes, decisiones existentes que lo condicionan.
- **Validación**: la mínima (`npm run build`, `npm run lint`, `npm test` si cambia `src/domain/` o los textos, la skill `captura` si es visual) y qué agentes conviene usar (`interfaz`, `textos`, `migraciones`, `revisor`).
- **Preguntas**: solo las que cambian el plan.

Después espera la confirmación antes de editar, salvo que la tarea ya lo autorice.
