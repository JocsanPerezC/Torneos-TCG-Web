import { describe, expect, it } from 'vitest';
import { mapPublicProfile } from '@/data/publicProfileRepository';

describe('mapPublicProfile', () => {
  it('interpreta la respuesta de get_public_profile', () => {
    const profile = mapPublicProfile({
      nickname: 'ana',
      avatarUrl: null,
      memberSince: '2026-08-02T00:00:00Z',
      history: [
        {
          id: 't1',
          name: 'Liga',
          format: 'Commander',
          publicSlug: 'liga',
          createdAt: '2026-11-01',
          playerCount: 8,
          position: 2,
          isFinal: true,
          roundsPlayed: 3,
          wins: 2,
          losses: 1,
          draws: 0,
          points: 6,
          kills: 2,
          deck: { name: 'Goblins', url: '', commander: 'Krenko', colors: 'R' },
        },
        { id: 't2', name: 'Copa', publicSlug: 'copa', createdAt: '2026-10-01', deck: null },
      ],
      recent: [
        { tournamentName: 'Liga', roundNumber: 3, outcome: 'win', points: 3, kills: 1 },
        { tournamentName: 'Liga', roundNumber: 2, outcome: null, points: 0, kills: 0 },
      ],
      winTimes: { timedWins: 2, averageSeconds: 1800, fastestSeconds: null },
      winMethods: [
        { method: 'combat', wins: 1, averageSeconds: null },
        { method: 'combo', wins: 3, averageSeconds: 1500 },
        { method: 'inventada', wins: 9 },
      ],
    });

    expect(profile.avatarUrl).toBeUndefined();
    expect(profile.history[0].deck?.commander).toBe('Krenko');
    expect(profile.history[1].deck).toBeUndefined();
    expect(profile.history[1].wins).toBe(0);
    // Una ronda sin resultado no cuenta en la forma reciente.
    expect(profile.recent).toHaveLength(1);
    expect(profile.winTimes).toEqual({
      timedWins: 2,
      averageSeconds: 1800,
      fastestSeconds: undefined,
    });
    // Formas desconocidas fuera; la más usada primero.
    expect(profile.winMethods.map((count) => count.method)).toEqual(['combo', 'combat']);
  });
});
