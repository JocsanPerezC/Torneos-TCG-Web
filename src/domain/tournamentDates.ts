import type { Tournament } from '@/domain/types';

/** Cuándo terminó: el fin de su última ronda; sin tiempos registrados, su creación. */
export function finishedAt(tournament: Tournament) {
  const ends = tournament.rounds.flatMap((round) => (round.endedAt ? [round.endedAt] : []));
  return ends.length ? ends.sort().at(-1)! : tournament.createdAt;
}
