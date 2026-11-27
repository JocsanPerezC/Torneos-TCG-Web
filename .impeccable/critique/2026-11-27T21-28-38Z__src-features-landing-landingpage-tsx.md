---
target: landing /
total_score: 21
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 2
target_identity: "file:C:\\Users\\Admin\\OneDrive - Estudiantes ITCR\\Escritorio\\Torneos-TCG-Web\\src\\features\\landing\\LandingPage.tsx"
target_fingerprint: "sha256:e90b0c6c69c0239bc4acf8e0ec8cb49b465574bf84864cfd0dc46f1fe0bbfac3"
target_path: "C:\\Users\\Admin\\OneDrive - Estudiantes ITCR\\Escritorio\\Torneos-TCG-Web\\src\\features\\landing\\LandingPage.tsx"
timestamp: 2026-11-27T21-28-38Z
slug: src-features-landing-landingpage-tsx
---
# Crítica del landing (/)

Método: dual-agent (A: revisión de diseño · B: detector + navegador headless/CDP).

## Heurísticas
| # | Heurística | Nota | Hallazgo |
|---|---|---|---|
| 1 | Estado | 3 | Barra de progreso bien; ancla "Cómo funciona" aterriza en mesas vacías |
| 2 | Mundo real | 3 | Vocabulario de mesa excelente; "(4/5)" críptico; ☠ roto |
| 3 | Control | 2 | ~1040vh de escenarios fijos; menú no cierra con Escape |
| 4 | Consistencia | 2 | CTA con 3 nombres; "01" con 3 sentidos; gradiente |
| 5 | Prevención | 3 | Bajo riesgo |
| 6 | Reconocer | 2 | Propuesta de valor partida; CTA del hero desaparece |
| 7 | Flexibilidad | n/a | Persuade |
| 8 | Estética | 3 | Eyebrows en todas las secciones; 4 notas decorativas |
| 9 | Errores | 3 | Con reduced-motion el hero pierde botones |
| 10 | Ayuda | n/a | Persuade; falta "¿cuesta algo?" |
| Total | | 21/32 | Aceptable |

## Especificidad
Concepto y copy propios (tapete, máscara de pods, NightScroll). Estructura SaaS: eyebrows en 5 secciones, numeración triple, TableRail = grilla de 6 features, gradiente en .last-call (prohibido en design-system), prueba social sin nombres, ícono sin sentido en FinalCta, h1 = marca. Detector: 0 hallazgos (solo regex; tiny-text/contraste no corrieron). Medición en navegador: 17 font-size < 0.7rem en landing; mínimo 8.96px (.night-chip__badge).

## Prioridades
- [P1] CTA desaparece al hacer scroll; en móvil no hay CTA en ~9000px; con reduced-motion el hero (titular, tapete, botones) no se muestra. Fix: repetir acciones en .intro__final, mostrar overlay en flujo con reduce, barra CTA fija en móvil, CTA tras NightScroll. (harden, adapt)
- [P1] Propuesta de valor partida y h1 = marca. Fix: titular completo + línea concreta; kicker "Crea y juega torneos de Commander"; h1 = titular. (clarify, typeset)
- [P2] Conversión incoherente: "Crear cuenta" vs prueba escondida como ancla y renombrada. Fix: "Probar sin cuenta" primario en todas partes; FAQ "¿Cuesta algo?". (clarify)
- [P2] Tics genéricos: eyebrows, numeración triple, gradiente, ícono. (distill, quieter)
- [P2] Recorrido fijo excesivo (~10700px vs 3350 con reduce): intro 180vh, noche con fichas puestas, quitar riel fijo. (layout)
- [P3] ☠ sin glifo en Fredoka; 17 tamaños < 0.7rem; rojo de puntos choca con rojo destructivo. (polish)

## Personas
Jordan: no sabe qué es; pide cuenta antes de ver; sin precio; "(4/5)"; logo final sin acción.
Riley: ancla a mesas vacías; filas superpuestas a mitad del reorden; cambio de idioma no recalcula intro/noche; menú sin Escape.
Casey: sin CTA alcanzable; hamburguesa arriba-derecha; ~9600px; badges de 9px; tween de mask-size costoso.

## Menores
Lina 11 vs 5 puntos; tarjeta 06 es misión; dos píldoras ✦; "EDH" solo ≤560px.

## Preguntas
¿Por qué el visitante no provoca el reordenamiento? ¿Organizador o jugador primero? ¿Qué tiendas?
