import type { ResultOutcome } from '@/domain/types';

/** Lo que el organizador escribió para un jugador de la mesa, antes de guardarlo. */
export type PodEntryDraft = {
  outcome?: ResultOutcome;
  points: string;
  kills: string;
};

/** Qué campo de un jugador está mal; coincide con las claves de `app.tournament.entryErrors`. */
export type PodEntryErrors = {
  outcome?: 'outcomeRequired';
  points?: 'pointsInvalid';
  kills?: 'killsInvalid';
};

const wholeNumber = (value: string) => /^\d+$/.test(value.trim());

/** Kills posibles en una mesa: como mucho, eliminar a todos los demás. */
export const maxKills = (players: number) => Math.max(0, players - 1);

/**
 * Valida cada jugador de la mesa para mostrar el error junto a su campo. Las mismas reglas que
 * `podSaveError`, pero campo por campo.
 */
export function podEntryErrors(
  entries: Record<string, PodEntryDraft>,
  playerIds: string[],
  tracksKills: boolean,
): Record<string, PodEntryErrors> {
  const errors: Record<string, PodEntryErrors> = {};
  for (const playerId of playerIds) {
    const entry = entries[playerId];
    const playerErrors: PodEntryErrors = {};
    if (!entry?.outcome) playerErrors.outcome = 'outcomeRequired';
    if (!entry || !wholeNumber(entry.points)) playerErrors.points = 'pointsInvalid';
    if (
      tracksKills &&
      (!entry || !wholeNumber(entry.kills) || Number(entry.kills) > maxKills(playerIds.length))
    )
      playerErrors.kills = 'killsInvalid';
    if (Object.keys(playerErrors).length) errors[playerId] = playerErrors;
  }
  return errors;
}

/**
 * "¿Quién ganó?": un ganador y el resto pierde, o empate de toda la mesa. Devuelve el resultado
 * de cada jugador.
 */
export function quickOutcomes(
  playerIds: string[],
  winner: string | 'draw',
): Record<string, ResultOutcome> {
  return Object.fromEntries(
    playerIds.map((playerId) => [
      playerId,
      winner === 'draw' ? 'draw' : playerId === winner ? 'win' : 'loss',
    ]),
  );
}

/** Qué opción de "¿Quién ganó?" describe los resultados elegidos, si alguna lo hace. */
export function quickWinner(
  playerIds: string[],
  outcomes: Record<string, ResultOutcome | undefined>,
): string | 'draw' | undefined {
  if (playerIds.length && playerIds.every((playerId) => outcomes[playerId] === 'draw'))
    return 'draw';
  const winners = playerIds.filter((playerId) => outcomes[playerId] === 'win');
  if (
    winners.length === 1 &&
    playerIds.every((playerId) => playerId === winners[0] || outcomes[playerId] === 'loss')
  )
    return winners[0];
  return undefined;
}
