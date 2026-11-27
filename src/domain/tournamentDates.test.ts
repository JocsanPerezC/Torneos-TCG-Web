import { describe, expect, it } from 'vitest';
import { finishedAt } from '@/domain/tournamentDates';
import type { Round, Tournament } from '@/domain/types';

const round = (number: number, startedAt?: string, endedAt?: string): Round => ({
  id: `r${number}`,
  number,
  status: 'completada',
  seed: number,
  startedAt,
  endedAt,
  pods: [],
});

const tournament = (rounds: Round[]): Tournament => ({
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
  createdAt: '2026-10-01T10:00:00Z',
  players: [],
  rounds,
});

describe('fechas del torneo', () => {
  it('usa el fin de la última ronda', () => {
    const played = tournament([
      round(2, '2026-10-24T20:00:00Z', '2026-10-24T21:00:00Z'),
      round(1, '2026-10-24T18:00:00Z', '2026-10-24T19:00:00Z'),
    ]);
    expect(finishedAt(played)).toBe('2026-10-24T21:00:00Z');
  });

  it('sin tiempos registrados usa la creación', () => {
    const unplayed = tournament([round(1)]);
    expect(finishedAt(unplayed)).toBe('2026-10-01T10:00:00Z');
  });
});
