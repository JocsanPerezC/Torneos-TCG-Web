# ADR 0007: perfil público del jugador

- Estado: aceptada (fase 1)
- Fecha: 2026-11-29

## Perfil público opcional y privado por defecto

### Decisión

Cada cuenta tiene `profiles.profile_visibility` (`private` o `public`), **privado por defecto**. Solo un jugador que lo activa en Configuración tiene página en `/u/:apodo`. El apodo ya es único (sin distinguir mayúsculas), así que sirve como dirección; si la persona lo cambia, el enlace viejo deja de funcionar.

La página muestra el apodo, la foto, el mes y año de alta y las estadísticas de **torneos públicos**: resumen, forma reciente, tiempos y formas de victoria (el mismo `StatisticsLedger` de "Mis estadísticas", con textos en tercera persona), el historial por torneo y sus comandantes. Nunca muestra el correo, el nombre real ni datos internos de la cuenta.

### Cómo se obtiene

- La tabla `profiles` sigue privada por RLS. Una sola función `SECURITY DEFINER`, `get_public_profile(apodo)`, devuelve todo en un JSON solo si el perfil es público y la cuenta es de jugador; si no, devuelve `null` (no distingue "no existe" de "es privado").
- La función replica los cálculos de `get_my_player_tournament_results`, `get_my_recent_results`, `get_my_player_win_times` y `get_my_player_win_methods`, limitados a torneos públicos. No se reescribieron esas funciones para compartir el código, para no arriesgar las estadísticas propias; **si cambia uno de esos cálculos, hay que cambiar ambos lados**.
- El resumen (totales y podios) y los comandantes se calculan en el navegador desde el historial (`src/domain/publicProfile.ts`), con pruebas.
- Migración: `20261129130000_perfil_publico.sql`. Sin ella, la opción no aparece en Configuración (`loadProfileVisibility` devuelve `undefined`) y `/u/:apodo` muestra "no existe o es privado".

### Consecuencias

- El aviso de privacidad describe el perfil público. No se cambió `LEGAL_VERSION` porque la función es opcional y empieza apagada; si se quiere pedir de nuevo el consentimiento, hay que subir la versión.
- Fase 2 (amigos): tabla `friendships` (quién pide, quién recibe, estado), funciones para enviar, aceptar, rechazar y eliminar, y una visibilidad `friends` que se agregará a la restricción de `profile_visibility`. La tabla une perfiles, no roles, así que servirá también para organizadores.
