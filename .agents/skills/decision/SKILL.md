---
name: decision
description: Registra una decisión técnica duradera en docs/decisions/ (número siguiente, formato Contexto/Decisión/Consecuencias) y actualiza docs/architecture.md si hace falta. Úsala cuando cambie una frontera arquitectónica, una fuente de verdad, una integración externa o una regla que afecte trabajo futuro.
---

<!-- Skill del proyecto. La misma copia vive en .claude/skills/ (Claude Code) y .agents/skills/ (Codex): si cambias una, cambia la otra. -->

# Decisión

## ¿Hace falta?

Solo si cambia una frontera arquitectónica, una fuente de verdad, una integración externa o una regla que afectará trabajo futuro. Un ajuste visual, un arreglo o una pantalla más no llevan decisión. Si no hace falta, dilo y no crees nada.

## ¿Archivo nuevo o sección nueva?

Lee los títulos de `docs/decisions/` (`grep -h "^#" docs/decisions/*.md`).

- **Tema que ya tiene decisión** (perfil, mazos, consola de administración…): agrega al final de ese archivo una sección `## <Subtema>` con `### Contexto`, `### Decisión` y `### Consecuencias`. Si la nueva reemplaza algo anterior, dilo en la sección vieja con una línea («Reemplazado por …»), sin borrarla.
- **Tema nuevo**: crea `docs/decisions/NNNN-<tema-en-español>.md` con el número siguiente al mayor que exista (cuatro dígitos).

## Formato de un archivo nuevo

```markdown
# NNNN. <Título corto>

Fecha: AAAA-MM-DD

## Contexto

Qué problema o restricción llevó a decidir. Breve.

## Decisión

Qué se hace, con los nombres reales de archivos, tablas, funciones o variables.

## Consecuencias

- Qué cambia para el trabajo futuro, qué se pierde y qué hay que mantener a mano.
```

Escribe en español, en prosa breve, con nombres concretos (`src/...`, migración, variable de entorno) y sin repetir lo que ya está en `docs/architecture.md`: allí va el «cómo funciona», aquí el «por qué».

## Después

- Si cambian rutas activas, capas de datos, el modelo de persistencia o los comandos de validación, actualiza `docs/architecture.md` y enlaza la decisión (`Ver docs/decisions/NNNN-....md`).
- Si la decisión viene con una migración, nombra el archivo de la migración en la decisión y la decisión en la cabecera de la migración.
- Corre `npm run format:check` (los `.md` de `docs/` pasan por Prettier).

Informe: archivo creado o sección agregada y qué otros documentos tocaste.
