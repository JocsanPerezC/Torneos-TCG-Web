# Sistema de diseño

## Propósito

Esta guía conserva la identidad de Torneos TCG al diseñar o modificar pantallas. La interfaz debe sentirse lúdica, clara y orientada a administrar torneos sin perder legibilidad en datos densos.

## Principios

- Prioriza información de torneo, acciones claras y tablas legibles.
- Mantén una sola acción primaria visible por contexto.
- Usa detalles juguetones con moderación; la información debe dominar sobre la decoración.
- Reutiliza patrones existentes antes de introducir componentes, colores o efectos nuevos.

## Fundamentos visuales

| Elemento                 | Uso                                                 |
| ------------------------ | --------------------------------------------------- |
| Fondo                    | Crema `#FCFAEC` con el patrón `edh-bg-pattern.svg`. |
| Superficies              | Blanco cálido `#FFFFFF` para tarjetas y secciones.  |
| Texto y bordes           | Negro suave `#111111`.                              |
| Acción principal         | Verde `#21B876`.                                    |
| Navegación e información | Azul `#3D5AFB`.                                     |
| Superficie secundaria    | Crema grisácea `#F2F0E5`.                           |
| Estados apagados         | Gris cálido `#6B675C`.                              |
| Bordes suaves            | `#E7E2D2`.                                          |
| Acción destructiva       | Rojo `#C1272D`.                                     |
| Acento excepcional       | Violeta `#5B1FE0`.                                  |

### Tokens

Declarados en `src/styles/base.css`. En CSS se usan con `var()`. Los colores también existen como utilidades de Tailwind (`bg-paper`, `text-ink-soft`, `border-border-strong`…).

| Token                 | Valor                              | Uso                                         |
| --------------------- | ---------------------------------- | ------------------------------------------- |
| `--ink-soft`          | `#514D45`                          | Texto secundario sobre superficies claras.  |
| `--primary-strong`    | `#168050`                          | Texto verde y estados de éxito.             |
| `--primary-hover`     | `#1B9563`                          | Hover de la acción principal.               |
| `--danger-text`       | `#A44840`                          | Texto de error y avisos suaves.             |
| `--border-strong`     | `#DED6C5`                          | Borde de paneles y campos.                  |
| `--paper`             | `#FFFDF7`                          | Fondo de paneles.                           |
| `--highlight`         | `#FFF6CB`                          | Resaltado amarillo.                         |
| `--accent-soft`       | `#E9EDFF`                          | Fondo suave azul.                           |
| `--violet-soft`       | `#EEE9FF`                          | Fondo suave violeta.                        |
| `--success-soft`      | `#E5F7EC`                          | Fondo suave verde.                          |
| `--pastel-sky`        | `#F3F5FF`                          | Tarjeta de métrica celeste.                 |
| `--pastel-mint`       | `#F2FFF7`                          | Tarjeta de métrica menta.                   |
| `--pastel-butter`     | `#FFF7DF`                          | Tarjeta de métrica amarilla.                |
| `--app-radius-sm`     | `0.65rem 0.3rem`                   | Chips, campos y controles pequeños.         |
| `--app-radius-md`     | `1rem 0.4rem`                      | Tarjetas internas y bloques medianos.       |
| `--app-radius-lg`     | `1.35rem 0.65rem`                  | Paneles, modales y tarjetas principales.    |
| `--app-radius-pill`   | `999px`                            | Botones y pastillas.                        |
| `--app-shadow-sm`     | `3px 4px 0 rgba(17, 17, 17, 0.1)`  | Elementos pequeños.                         |
| `--app-shadow-md`     | `5px 6px 0 rgba(17, 17, 17, 0.1)`  | Paneles y tarjetas.                         |
| `--app-shadow-lg`     | `8px 9px 0 rgba(17, 17, 17, 0.12)` | Modales y capas superpuestas.               |
| `--app-text-2xs`      | `0.7rem`                           | Mínimo legible: etiquetas, sellos y pistas. |
| `--app-text-xs`       | `0.75rem`                          | Metadatos y textos de apoyo.                |
| `--app-text-sm`       | `0.8rem`                           | Texto secundario y celdas de tabla.         |
| `--app-text-md`       | `0.875rem`                         | Texto de cuerpo compacto.                   |
| `--app-title-sm`      | `1rem`                             | Subtítulo dentro de una hoja.               |
| `--app-title-md`      | `1.2rem`                           | Título de tarjeta, panel o mesa.            |
| `--app-title-lg`      | `1.4rem`                           | Título de una hoja o pestaña.               |
| `--app-title-xl`      | `clamp(1.6rem, 3.5vw, 2.4rem)`     | Titular destacado dentro de una pantalla.   |
| `--app-title-display` | `clamp(2rem, 4.5vw, 3rem)`         | Título principal de la pantalla.            |

No escribas un `font-size` menor que `--app-text-2xs` (11,2 px) ni un valor suelto entre 0.7 y 0.9rem: usa el token. Para un título nuevo en CSS usa un `--app-title-*`; solo las cifras grandes, la vista pública proyectada y la bitácora de batalla tienen tamaño propio. Los radios, sombras y textos llevan el prefijo `app-` para no pisar `--radius-*`, `--shadow-*` ni `--text-*` de Tailwind, que usan `rounded-*` y `shadow-*`. Usa estos tokens antes de escribir un hex, radio o sombra nuevos.

Además hay familias de color con su propio token: error (`--danger-soft`, `--danger-soft-strong`, `--danger-border`), dorado de victoria (`--gold`, `--gold-text`, `--gold-soft`, `--gold-border`), azul (`--accent-text`, `--accent-tint`, `--accent-border`), verde (`--success-tint`, `--success-border`, `--forest`) y `--pastel-lilac`.

### Modo oscuro

Configuración → «Modo oscuro» pone `html.dark`, que redefine los tokens en `src/styles/base.css` (solo en pantalla: al imprimir se usa el claro). La tinta pasa a crema, así que los bordes marcados y las sombras desplazadas se conservan; las sombras son negras. El landing, Acerca de y las páginas legales siguen en claro.

- No escribas colores sueltos para fondos, bordes o textos: usa un token. Si agregas un token de color, define también su valor dentro de `html.dark`.
- Los colores fijos que valen igual en los dos temas (asientos del contador, pips de color de mazo, `color: #fff` sobre un relleno de color) pueden quedar como están.
- Para un caso puntual, agrega una regla `html.dark …` al final del archivo del área.
- Revisa los cambios en los dos temas: `node scripts/captura.mjs muestrario#<sección> --dark`.

La tipografía base es **Fredoka**. Combina esquinas redondeadas ligeramente irregulares, bordes oscuros de 1.5–2 px y sombras cortas desplazadas. No conviertas esos elementos en un efecto pesado.

## Superficies y fichas

- Las hojas (encabezado del torneo, contenido de cada pestaña, mesas de juego, notas de la bitácora) llevan el borde oscuro y la sombra desplazada: son la identidad.
- **Dentro de una hoja no hay otra caja con borde.** Cada elemento de un grupo (interruptor de reglas, cifra del resumen, récord) es una **ficha**: fondo suave (`--secondary` o el tono pastel que ya tenga) y esquinas redondeadas, sin borde.
- Excepciones: las mesas de juego son objetos y conservan su marco dentro de la ronda; la lista de jugadores y el cuadro de cada jugador al cargar una mesa son filas blancas con borde fino. Al cargar una mesa, nombre, resultado y puntos van en el mismo cuadro, sin línea que los separe.

## Componentes y estados

- Reutiliza `Button`, `Modal`, `LanguageSelector` y las clases compartidas, como `.app-button`, antes de crear equivalentes.
- Las acciones primarias usan verde; las secundarias, una superficie clara con borde; las peligrosas, rojo.
- Usa azul para navegación, selección e información breve, no para competir con la acción primaria.
- Un estado deshabilitado debe verse inactivo y conservar una explicación si la razón no es evidente.
- Las animaciones deben ser breves y opcionales; respeta `prefers-reduced-motion`.
- Mientras llegan datos, muestra un esqueleto con la forma de lo que va a aparecer (`src/components/feedback/Skeleton.tsx`). Mientras se descarga el código de una pantalla, el router muestra `RouteLoading`, que aparece a los 300 ms.
- Los formularios usan `noValidate` y muestran el motivo de cada error debajo de su campo con `.app-field-error`, `aria-invalid` y `aria-describedby`; el foco va al primer campo con error. No dependas de los globos nativos del navegador.
- Las estadísticas (del torneo y del jugador) reutilizan las notas de `battle-ledger.css`: sello numerado, cifra grande en el color del récord y un glifo de `BattleGlyphs`.

## Diseño responsive y accesible

- Diseña desde 320 px de ancho y evita depender de una vista de escritorio.
- En pantallas pequeñas, apila controles sin ocultar acciones esenciales ni forzar desplazamiento horizontal innecesario.
- Conserva foco visible, navegación por teclado, objetivos táctiles cómodos, etiquetas accesibles y contraste suficiente.
- Los iconos decorativos son `aria-hidden`; los iconos interactivos requieren nombre accesible.

## Contenido e idiomas

- Todo texto visible nuevo debe incorporarse en español e inglés en `src/i18n/es/` y `src/i18n/en/` (en el archivo del área).
- Prefiere etiquetas breves y directas, especialmente en botones y controles de torneo.
- No codifiques textos de interfaz directamente en componentes cuando exista el sistema de traducciones.

## Evitar

- Fuentes nuevas, gradientes genéricos, glassmorphism o un rediseño global sin aprobación explícita.
- Nuevos valores de color, espaciado o radios cuando un token o patrón existente resuelva el caso.
- Cambios visuales en rutas no activas o implementaciones paralelas.
