import { hasCompletePodOutcomes } from '@/domain/scoring';
import type { Tournament } from '@/domain/types';

/** Mínimo de jugadores activos para generar una ronda (una mesa es de 3 a 5). */
export const MIN_ROUND_PLAYERS = 3;

/** Lo próximo que tiene que hacer el organizador en un torneo activo. */
export type NextStep =
  | { kind: 'players'; activePlayers: number }
  | { kind: 'generate'; round: number }
  | { kind: 'start'; round: number }
  | { kind: 'results'; round: number; tablesWithResults: number; tables: number }
  | { kind: 'close' };

/**
 * Sigue el flujo de Rondas: generar (borrador) → iniciar (activa) → registrar resultados →
 * completar; con todas las rondas planificadas completadas, solo falta cerrar el torneo.
 */
export function nextStep(tournament: Tournament): NextStep {
  const rounds = [...tournament.rounds].sort((first, second) => first.number - second.number);
  const last = rounds.at(-1);
  if (last?.status === 'activa')
    return {
      kind: 'results',
      round: last.number,
      tables: last.pods.length,
      tablesWithResults: last.pods.filter((pod) =>
        hasCompletePodOutcomes(pod, tournament.tracksKills !== false),
      ).length,
    };
  if (last?.status === 'borrador') return { kind: 'start', round: last.number };
  const completed = rounds.filter((round) => round.status === 'completada').length;
  if (completed >= tournament.plannedRounds) return { kind: 'close' };
  const activePlayers = tournament.players.filter((player) => player.active).length;
  if (activePlayers < MIN_ROUND_PLAYERS) return { kind: 'players', activePlayers };
  return { kind: 'generate', round: (last?.number ?? 0) + 1 };
}
