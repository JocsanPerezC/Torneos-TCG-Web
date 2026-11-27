import { describe, expect, it } from 'vitest';
import { repeatablePlayers } from '@/domain/repeatTournament';
import type { Player, Tournament } from '@/domain/types';

const player = (name: string, tieBreaker: number, extra: Partial<Player> = {}): Player => ({
  id: name,
  name,
  active: true,
  tieBreaker,
  ...extra,
});

const tournament = (players: Player[]): Tournament => ({
  id: 't',
  ownerId: 'o',
  name: 'Liga',
  format: 'Commander',
  information: '',
  plannedRounds: 3,
  status: 'finalizado',
  isPublic: true,
  publicSlug: 'liga',
  maxPlayers: 8,
  maxTables: 2,
  createdAt: '',
  players,
  rounds: [],
});

describe('repeatablePlayers', () => {
  it('repite solo a los manuales activos, en orden y sin nombres repetidos', () => {
    const { manual, linked } = repeatablePlayers(
      tournament([
        player('Carla', 3),
        player('Ana', 1),
        player('Beto', 2, { profileId: 'cuenta-beto' }),
        player('Diego', 4, { active: false }),
        player(' ana ', 5),
      ]),
    );
    expect(manual).toEqual(['Ana', 'Carla']);
    expect(linked.map((item) => item.name)).toEqual(['Beto']);
  });
});
