import { describe, expect, it } from 'vitest';
import {
  profileCommanders,
  profileStatistics,
  type ProfileTournament,
} from '@/domain/publicProfile';

const entry = (overrides: Partial<ProfileTournament>): ProfileTournament => ({
  id: 't',
  name: 'Liga',
  format: 'Commander',
  publicSlug: 'liga',
  createdAt: '2026-11-01',
  playerCount: 8,
  position: 4,
  isFinal: true,
  roundsPlayed: 3,
  wins: 1,
  losses: 2,
  draws: 0,
  points: 3,
  kills: 2,
  ...overrides,
});

describe('profileStatistics', () => {
  it('suma el historial y cuenta podios solo en torneos terminados', () => {
    const stats = profileStatistics([
      entry({ id: 'a', position: 1 }),
      entry({ id: 'b', position: 3, wins: 2, losses: 1, points: 6 }),
      entry({ id: 'c', position: 2, isFinal: false }),
      entry({ id: 'd', position: 5 }),
    ]);
    expect(stats).toEqual({
      tournamentsPlayed: 4,
      roundsPlayed: 12,
      wins: 5,
      losses: 7,
      draws: 0,
      points: 15,
      kills: 8,
      podiums: 2,
    });
  });

  it('un perfil sin torneos queda en cero', () => {
    expect(profileStatistics([]).tournamentsPlayed).toBe(0);
  });
});

describe('profileCommanders', () => {
  const deck = (commander?: string, colors = 'WU') => ({
    name: 'Mazo',
    url: '',
    commander,
    colors,
  });

  it('agrupa por comandante, sin distinguir mayúsculas, y ordena por torneos y victorias', () => {
    const commanders = profileCommanders([
      entry({ id: 'a', deck: deck('Atraxa', 'WUBG'), wins: 2 }),
      entry({ id: 'b', deck: deck('Krenko', 'R'), wins: 3 }),
      entry({ id: 'c', deck: deck('atraxa', 'WUBG'), wins: 1 }),
      entry({ id: 'd', deck: deck(undefined) }),
      entry({ id: 'e' }),
    ]);
    expect(commanders.map((item) => [item.name, item.tournaments, item.wins])).toEqual([
      ['Atraxa', 2, 3],
      ['Krenko', 1, 3],
    ]);
    expect(commanders[0].colors).toBe('WUBG');
    // Atraxa: 3 victorias y 4 derrotas en dos torneos → 43 %.
    expect(commanders[0].winRate).toBe(43);
  });
});
