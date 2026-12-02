# Guía de trabajo

- Responde en español y de forma concisa.
- Inspecciona únicamente los archivos relevantes antes de editar.
- Mantén los cambios pequeños, enfocados y compatibles con el estilo existente.
- No modifiques archivos ajenos a la solicitud ni reescribas código sin necesidad.
- No instales dependencias, no cambies configuraciones ni ejecutes migraciones salvo que sea necesario para la tarea.
- Ejecuta la validación mínima pertinente: formato para estilo, pruebas para lógica y compilación para cambios de integración.
- No expliques pasos internos; al terminar, indica el resultado, los archivos modificados y la validación realizada.
- Reutiliza utilidades y componentes existentes antes de crear otros nuevos.

## Contexto persistente para agentes

- Para cambios transversales, de rutas, estado, persistencia o idiomas, consulta `docs/architecture.md` antes de editar. No hace falta leerlo para ajustes estrictamente locales.
- Para auditorías o cambios visuales, consulta `docs/design-system.md` y conserva accesibilidad, responsive e i18n.
- Las rutas activas están en `src/app/AppRouter.tsx`; cada pantalla vive en `src/features/<área>/` y lo compartido en `src/components/`. Ver la estructura en `docs/architecture.md`.
- `docs/pendientes.md` es el backlog de producto; `docs/decisions/` conserva decisiones técnicas duraderas. No dupliques su contenido en otros archivos.
- Mantén `src/i18n/es/` y `src/i18n/en/` con las mismas claves cuando agregues texto visible: un archivo por área, con el mismo nombre en ambos idiomas.
- Crea o actualiza una decisión en `docs/decisions/` solo si cambia una frontera arquitectónica, una fuente de verdad, una integración externa o una regla que afectará trabajo futuro.
- Si cambian las rutas activas, las capas de datos, el modelo de persistencia o los comandos de validación, actualiza también `docs/architecture.md`.

## Agentes del proyecto

Hay cuatro agentes con las mismas instrucciones para Codex (`.codex/agents/*.toml`) y Claude Code (`.claude/agents/*.md`). Pídelos por su nombre cuando corresponda; si cambias uno, cambia también su par.

- `revisor`: revisa un cambio contra estas reglas antes de subirlo, sin editar.
- `migraciones`: revisa migraciones de Supabase, funciones redefinidas, permisos y su alineación con tipos y datos.
- `textos`: cuida los textos en español e inglés (paridad, área correcta, claves sin uso, tono).
- `interfaz`: implementa o pule cambios visuales según `docs/design-system.md` y los verifica en `/muestrario`.

## Skills del proyecto

Procedimientos que se cargan en la conversación (`/nombre` en Claude Code, `$nombre` en Codex). Viven en `.claude/skills/<nombre>/SKILL.md` y, con el mismo contenido, en `.agents/skills/<nombre>/SKILL.md`; si cambias una, cambia la otra (y agrega las nuevas a las excepciones de `.gitignore`).

- `orientacion`: antes de una tarea amplia, ubica lo activo y resume alcance, riesgos y validación sin editar.
- `pantalla-nueva`: crea una ruta o pantalla con todas sus piezas (router, feature, textos, estilos, muestrario, docs).
- `migracion`: prepara una migración nueva de Supabase y alinea tipos y datos; nunca la aplica.
- `decision`: registra una decisión en `docs/decisions/`.
- `captura`: capturas de una ruta o de `/muestrario` en computadora y celular, ES y EN, con `scripts/captura.mjs`.
