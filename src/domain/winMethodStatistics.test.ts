import { describe, expect, it } from 'vitest';
import { winMethodStatistics } from '@/domain/statistics';
import { organizerStatistics } from '@/domain/organizerStatistics';
import { countWinMethods } from '@/domain/winMethods';
import type { Pod, Round, Tournament } from '@/domain/types';
import type { WinMethod } from '@/domain/winMethods';

const players = ['ana', 'bruno', 'carla', 'diego'].map((id) => ({
  id,
  name: id,
  active: true,
  tieBreaker: 0,
}));

/** Mesa terminada a los `minutes` minutos; gana `winner` con `method`. */
function pod(id: string, winner: string, method: WinMethod | undefined, minutes: number): Pod {
  return {
    id,
    number: 1,
    playerIds: players.map((player) => player.id),
    finishedAt: new Date(Date.parse('2026-11-28T18:00:00Z') + minutes * 60_000).toISOString(),
    results: players.map((player) => ({
      playerId: player.id,
      points: player.id === winner ? 3 : 0,
      kills: 0,
      outcome: player.id === winner ? 'win' : 'loss',
      winMethod: player.id === winner ? method : undefined,
    })),
  };
}

function round(number: number, pods: Pod[], status: Round['status'] = 'completada'): Round {
  return {
    id: `r${number}`,
    number,
    status,
    seed: number,
    startedAt: '2026-11-28T18:00:00Z',
    pods,
  };
}

function tournament(rounds: Round[], extra: Partial<Tournament> = {}): Tournament {
  return {
    id: 't',
    ownerId: 'o',
    name: 'Liga',
    format: 'Commander',
    information: '',
    plannedRounds: 4,
    status: 'activo',
    isPublic: true,
    publicSlug: 't',
    maxPlayers: 32,
    maxTables: 8,
    tracksWinMethod: true,
    players,
    rounds,
    createdAt: '',
    ...extra,
  };
}

describe('countWinMethods', () => {
  it('ordena por victorias y promedia solo las que tienen tiempo', () => {
    expect(
      countWinMethods([
        { method: 'poison', seconds: 600 },
        { method: 'combo', seconds: 300 },
        { method: 'combo' },
        { method: 'combo', seconds: 500 },
      ]),
    ).toEqual([
      { method: 'combo', wins: 3, averageSeconds: 400 },
      { method: 'poison', wins: 1, averageSeconds: 600 },
    ]);
  });
});

describe('winMethodStatistics', () => {
  const rounds = [
    round(1, [pod('a', 'ana', 'combo', 30)]),
    round(2, [pod('b', 'ana', 'combo', 40)]),
    round(3, [pod('c', 'bruno', 'combat', 60)]),
    round(4, [pod('d', 'carla', 'poison', 50)]),
  ];

  it('cuenta las formas, encuentra al especialista y la vía más rápida', () => {
    const stats = winMethodStatistics(tournament(rounds));
    expect(stats.total).toBe(4);
    expect(stats.methods.map((count) => [count.method, count.wins])).toEqual([
      ['combo', 2],
      ['combat', 1],
      ['poison', 1],
    ]);
    expect(stats.specialists).toEqual([{ player: players[0], method: 'combo' }]);
    expect(stats.specialistValue).toBe(2);
    expect(stats.fastest).toEqual({ method: 'combo', averageSeconds: 35 * 60 });
    expect(stats.rare.map((entry) => [entry.method, entry.player.id, entry.roundNumber])).toEqual([
      ['combat', 'bruno', 3],
      ['poison', 'carla', 4],
    ]);
  });

  it('no cuenta rondas sin terminar ni formas deshabilitadas', () => {
    const stats = winMethodStatistics(
      tournament([...rounds, round(5, [pod('e', 'diego', 'combo', 20)], 'activa')], {
        winMethods: ['combo', 'combat'],
      }),
    );
    expect(stats.total).toBe(3);
    expect(stats.methods.map((count) => count.method)).toEqual(['combo', 'combat']);
  });

  it('queda vacía si el torneo no registra la forma de victoria', () => {
    expect(winMethodStatistics(tournament(rounds, { tracksWinMethod: false })).total).toBe(0);
  });
});

describe('organizerStatistics · forma de victoria', () => {
  it('suma formas de todos los torneos y la favorita de cada comandante', () => {
    const atraxa = { name: 'Atraxa', url: '', commander: 'Atraxa', colors: 'WUBG' };
    const withDeck = (t: Tournament): Tournament => ({
      ...t,
      players: t.players.map((player) =>
        player.id === 'ana' ? { ...player, deck: atraxa } : player,
      ),
    });
    const stats = organizerStatistics([
      withDeck(tournament([round(1, [pod('a', 'ana', 'poison', 30)])], { id: 't1' })),
      withDeck(tournament([round(1, [pod('b', 'ana', 'poison', 30)])], { id: 't2' })),
      tournament([round(1, [pod('c', 'bruno', 'combat', 30)])], {
        id: 't3',
        tracksWinMethod: false,
      }),
    ]);
    expect(stats.winMethods.map((count) => [count.method, count.wins])).toEqual([['poison', 2]]);
    expect(stats.commanderWinMethods).toEqual([
      expect.objectContaining({ name: 'Atraxa', method: 'poison', wins: 2, total: 2 }),
    ]);
  });
});
