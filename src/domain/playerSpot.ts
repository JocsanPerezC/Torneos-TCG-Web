import { standings } from '@/domain/scoring';
import type { Player, ResultOutcome, RoundStatus, Tournament } from '@/domain/types';

/** Dónde está un jugador dentro de un torneo: su ronda, su mesa y su posición. */
export interface PlayerSpot {
  playerId: string;
  /** Posición en la clasificación; sin definir mientras no haya ningún resultado anotado. */
  rank?: number;
  points: number;
  playerCount: number;
  round?: { number: number; status: RoundStatus };
  /** Su mesa, solo mientras la ronda está en juego. */
  table?: {
    number: number;
    opponents: string[];
    outcome?: ResultOutcome;
    points?: number;
  };
}

const sameName = (a: string, b: string) =>
  a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/**
 * El participante con ese nombre. La vista pública no expone cuentas, pero un nombre no se
 * repite dentro de un torneo, así que basta para encontrar al jugador.
 */
export function findParticipant(tournament: Tournament, name: string): Player | undefined {
  return tournament.players.find((player) => sameName(player.name, name));
}

export function playerSpot(
  tournament: Tournament,
  participantName: string,
): PlayerSpot | undefined {
  const me = findParticipant(tournament, participantName);
  if (!me) return undefined;
  const rows = standings(tournament);
  const row = rows.find((item) => item.player.id === me.id);
  const hasResults = tournament.rounds.some((round) =>
    round.pods.some((pod) => (pod.results?.length ?? 0) > 0),
  );
  const round = tournament.rounds.at(-1);
  const pod =
    round?.status === 'activa'
      ? round.pods.find((item) => item.playerIds.includes(me.id))
      : undefined;
  const names = new Map(tournament.players.map((player) => [player.id, player.name]));
  const result = pod?.results?.find((item) => item.playerId === me.id);
  return {
    playerId: me.id,
    rank: hasResults ? row?.rank : undefined,
    points: row?.points ?? 0,
    playerCount: tournament.players.filter((player) => player.active).length,
    round: round ? { number: round.number, status: round.status } : undefined,
    table: pod
      ? {
          number: pod.number,
          opponents: pod.playerIds.filter((id) => id !== me.id).map((id) => names.get(id) ?? ''),
          outcome: result?.outcome,
          points: result?.points,
        }
      : undefined,
  };
}

/** Quienes terminaron primeros (pueden ser varios si empatan). */
export function tournamentWinners(tournament: Tournament): string[] {
  const hasResults = tournament.rounds.some((round) =>
    round.pods.some((pod) => (pod.results?.length ?? 0) > 0),
  );
  if (!hasResults) return [];
  return standings(tournament)
    .filter((row) => row.rank === 1)
    .map((row) => row.player.name);
}
