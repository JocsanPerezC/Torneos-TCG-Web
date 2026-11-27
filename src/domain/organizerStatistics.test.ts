import { describe, expect, it } from 'vitest';
import { organizerStatistics, playerIdentity } from '@/domain/organizerStatistics';
import type { Player, Result, Tournament } from '@/domain/types';

const player = (id: string, extra: Partial<Player> = {}): Player => ({
  id,
  name: id,
  active: true,
  tieBreaker: 0,
  ...extra,
});

/** Torneo de una ronda completada, con una mesa: el primero de `results` gana. */
function tournament(
  id: string,
  players: Player[],
  results: Result[],
  extra: Partial<Tournament> = {},
  endedAt = '2026-11-01T12:00:00Z',
): Tournament {
  return {
    id,
    ownerId: 'owner',
    name: id,
    format: 'Commander',
    information: '',
    plannedRounds: 1,
    status: 'finalizado',
    isPublic: true,
    publicSlug: id,
    maxPlayers: 4,
    maxTables: 1,
    createdAt: '2026-11-01T10:00:00Z',
    players,
    rounds: [
      {
        id: `${id}-r1`,
        number: 1,
        status: 'completada',
        seed: 1,
        endedAt,
        pods: [{ id: `${id}-p1`, number: 1, playerIds: players.map((p) => p.id), results }],
      },
    ],
    ...extra,
  };
}

const win = (playerId: string, points = 10): Result => ({
  playerId,
  points,
  kills: 0,
  outcome: 'win',
});
const loss = (playerId: string): Result => ({ playerId, points: 0, kills: 0, outcome: 'loss' });

const atraxa = { name: 'Mazo A', url: '', commander: 'Atraxa', colors: 'WUBG' };
const krenko = { name: 'Mazo K', url: '', commander: 'Krenko', colors: 'R' };

describe('playerIdentity', () => {
  it('usa la cuenta y, sin cuenta, el nombre sin mayúsculas ni espacios', () => {
    expect(playerIdentity(player('x', { profileId: 'p1', name: 'Ana' }))).toBe('profile:p1');
    expect(playerIdentity(player('y', { name: '  Ana ' }))).toBe('name:ana');
  });
});

describe('organizerStatistics', () => {
  const first = tournament(
    'Copa 1',
    [player('a1', { name: 'Ana', profileId: 'ana', deck: atraxa }), player('b1', { name: 'Beto' })],
    [win('a1'), loss('b1')],
    { createdAt: '2026-10-01T10:00:00Z' },
    '2026-10-01T12:00:00Z',
  );
  const second = tournament(
    'Copa 2',
    [
      player('a2', { name: 'Ana Nueva', profileId: 'ana', deck: atraxa }),
      player('b2', { name: 'beto ', deck: krenko }),
    ],
    [loss('a2'), win('b2')],
    { createdAt: '2026-11-01T10:00:00Z' },
  );
  const active = tournament('Liga', [player('c3', { name: 'Caro' })], [win('c3')], {
    status: 'activo',
    createdAt: '2026-11-20T10:00:00Z',
  });
  const stats = organizerStatistics([first, second, active]);

  it('cuenta torneos, personas distintas, rondas y mesas', () => {
    expect(stats).toMatchObject({ tournaments: 3, active: 1, finished: 2, players: 3 });
    expect(stats.rounds).toBe(3);
    expect(stats.tables).toBe(3);
  });

  it('ordena a los campeones del más reciente al más antiguo', () => {
    expect(
      stats.champions.map((champion) => [champion.tournament.id, champion.winners[0].player.name]),
    ).toEqual([
      ['Copa 2', 'beto '],
      ['Copa 1', 'Ana'],
    ]);
  });

  it('agrupa a los jugadores frecuentes y usa su nombre más reciente', () => {
    const ana = stats.regulars.find((regular) => regular.key === 'profile:ana')!;
    expect(ana).toMatchObject({ tournaments: 2, titles: 1, wins: 1, losses: 1 });
    expect(ana.player.name).toBe('Ana Nueva');
    const beto = stats.regulars.find((regular) => regular.key === 'name:beto')!;
    expect(beto).toMatchObject({ tournaments: 2, titles: 1, wins: 1, losses: 1 });
  });

  it('suma mesas y porcentaje de victorias por comandante', () => {
    expect(
      stats.commanders.map((commander) => [
        commander.name,
        commander.registrations,
        commander.tables,
        commander.winRate,
      ]),
    ).toEqual([
      ['Atraxa', 2, 2, 50],
      ['Krenko', 1, 1, 100],
    ]);
  });

  it('sin mesas decididas no inventa un porcentaje', () => {
    const unplayed = tournament('Nuevo', [player('d', { deck: krenko })], [], {
      status: 'activo',
      rounds: [],
    });
    expect(organizerStatistics([unplayed]).commanders[0]).toMatchObject({
      tables: 0,
      winRate: undefined,
    });
  });
});
