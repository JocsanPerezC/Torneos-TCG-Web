import { describe, expect, it } from 'vitest';
import { nextStep } from '@/domain/nextStep';
import type { Pod, Round, RoundStatus, Tournament } from '@/domain/types';

const players = (count: number, inactive = 0) =>
  Array.from({ length: count + inactive }, (_, index) => ({
    id: `p${index}`,
    name: `P${index}`,
    active: index < count,
    tieBreaker: index,
  }));

const pod = (id: string, withResult: boolean): Pod => ({
  id,
  number: 1,
  playerIds: ['p0', 'p1', 'p2'],
  results: withResult
    ? [
        { playerId: 'p0', points: 3, kills: 0, outcome: 'win' },
        { playerId: 'p1', points: 0, kills: 0, outcome: 'loss' },
        { playerId: 'p2', points: 0, kills: 0, outcome: 'loss' },
      ]
    : undefined,
});

const round = (number: number, status: RoundStatus, pods: Pod[] = []): Round => ({
  id: `r${number}`,
  number,
  status,
  seed: number,
  pods,
});

const tournament = (extra: Partial<Tournament>): Tournament => ({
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
  createdAt: '',
  players: players(6),
  rounds: [],
  ...extra,
});

describe('nextStep', () => {
  it('pide jugadores si hay menos de tres activos', () => {
    expect(nextStep(tournament({ players: players(2, 3) }))).toEqual({
      kind: 'players',
      activePlayers: 2,
    });
  });

  it('propone generar la primera ronda y la siguiente tras completar una', () => {
    expect(nextStep(tournament({}))).toEqual({ kind: 'generate', round: 1 });
    expect(nextStep(tournament({ rounds: [round(1, 'completada')] }))).toEqual({
      kind: 'generate',
      round: 2,
    });
  });

  it('propone iniciar una ronda generada', () => {
    expect(
      nextStep(tournament({ rounds: [round(1, 'completada'), round(2, 'borrador')] })),
    ).toEqual({ kind: 'start', round: 2 });
  });

  it('cuenta las mesas con resultado de la ronda en juego, aunque falten jugadores', () => {
    expect(
      nextStep(
        tournament({
          players: players(2),
          rounds: [round(1, 'activa', [pod('a', true), pod('b', false)])],
        }),
      ),
    ).toEqual({ kind: 'results', round: 1, tables: 2, tablesWithResults: 1 });
  });

  it('con todas las rondas completadas solo falta cerrar', () => {
    expect(
      nextStep(
        tournament({
          plannedRounds: 2,
          rounds: [round(2, 'completada'), round(1, 'completada')],
        }),
      ),
    ).toEqual({ kind: 'close' });
  });
});
