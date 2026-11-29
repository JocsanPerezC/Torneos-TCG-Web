import type { Round, Tournament } from '@/domain/types';

/**
 * Horas que una ronda puede seguir activa: pasado ese plazo, la base la cierra sola
 * (`complete_expired_rounds`), así que reabrirla no serviría.
 */
export const ROUND_EXPIRY_HOURS = 48;

/** Por qué no se puede reabrir una ronda; coincide con las claves de `app.tournament.reopenErrors`. */
export type ReopenRoundError = 'notCompleted' | 'notLast' | 'tournamentFinished' | 'expired';

/**
 * Solo se reabre la última ronda, terminada, de un torneo activo y dentro del plazo en que la
 * ronda podría seguir activa. Así no cambian los emparejamientos de rondas posteriores.
 */
export function reopenRoundError(
  tournament: Pick<Tournament, 'status' | 'rounds'>,
  round: Round,
  now = Date.now(),
): ReopenRoundError | undefined {
  if (tournament.status === 'finalizado') return 'tournamentFinished';
  if (round.status !== 'completada') return 'notCompleted';
  if (tournament.rounds.at(-1)?.id !== round.id) return 'notLast';
  if (round.startedAt && now - Date.parse(round.startedAt) >= ROUND_EXPIRY_HOURS * 3_600_000)
    return 'expired';
  return undefined;
}
