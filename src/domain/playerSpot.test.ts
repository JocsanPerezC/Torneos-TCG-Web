import { describe, expect, it } from 'vitest';
import { findParticipant, playerSpot, tournamentWinners } from '@/domain/playerSpot';
import type { Round, Tournament } from '@/domain/types';

const player = (id: string, name: string) => ({ id, name, active: true, tieBreaker: 0 });

function tournament(rounds: Round[]): Tournament {
  return {
    id: 't',
    ownerId: 'o',
    name: 'Liga',
    format: 'Commander',
    information: '',
    plannedRounds: 3,
    status: 'activo',
    isPublic: true,
    publicSlug: 'liga',
    maxPlayers: 8,
    maxTables: 2,
    players: [player('a', 'Ana'), player('b', 'Bruno'), player('c', 'Carla'), player('d', 'Diego')],
    rounds,
    createdAt: '2026-11-30T00:00:00Z',
  };
}

const finished: Round = {
  id: 'r1',
  number: 1,
  status: 'completada',
  seed: 1,
  pods: [
    {
      id: 'p1',
      number: 1,
      playerIds: ['a', 'b', 'c', 'd'],
      results: [
        { playerId: 'a', points: 3, kills: 2, outcome: 'win' },
        { playerId: 'b', points: 0, kills: 0, outcome: 'loss' },
        { playerId: 'c', points: 0, kills: 0, outcome: 'loss' },
        { playerId: 'd', points: 0, kills: 0, outcome: 'loss' },
      ],
    },
  ],
};

describe('playerSpot', () => {
  it('encuentra al participante por nombre sin importar mayúsculas ni espacios', () => {
    expect(findParticipant(tournament([]), '  ana ')?.id).toBe('a');
    expect(playerSpot(tournament([]), 'Elena')).toBeUndefined();
  });

  it('no da posición mientras no hay resultados', () => {
    const spot = playerSpot(tournament([]), 'Bruno');
    expect(spot).toMatchObject({ playerId: 'b', rank: undefined, points: 0, playerCount: 4 });
    expect(spot?.table).toBeUndefined();
  });

  it('muestra la mesa de la ronda en juego con sus rivales y la posición acumulada', () => {
    const active: Round = {
      id: 'r2',
      number: 2,
      status: 'activa',
      seed: 2,
      pods: [{ id: 'p2', number: 3, playerIds: ['a', 'b', 'c', 'd'] }],
    };
    const spot = playerSpot(tournament([finished, active]), 'Ana');
    expect(spot).toMatchObject({ rank: 1, points: 3, round: { number: 2, status: 'activa' } });
    expect(spot?.table).toEqual({
      number: 3,
      opponents: ['Bruno', 'Carla', 'Diego'],
      outcome: undefined,
      points: undefined,
    });
  });

  it('no muestra mesa si la última ronda es un borrador o ya terminó', () => {
    const draft: Round = { ...finished, id: 'r2', number: 2, status: 'borrador' };
    expect(playerSpot(tournament([finished, draft]), 'Ana')?.table).toBeUndefined();
    expect(playerSpot(tournament([finished]), 'Ana')?.table).toBeUndefined();
  });
});

describe('tournamentWinners', () => {
  it('devuelve a quien quedó primero, o a nadie sin resultados', () => {
    expect(tournamentWinners(tournament([]))).toEqual([]);
    expect(tournamentWinners(tournament([finished]))).toEqual(['Ana']);
  });
});
