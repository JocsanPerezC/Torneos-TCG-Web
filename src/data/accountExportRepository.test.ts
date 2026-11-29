import { describe, expect, it } from 'vitest';
import { mergePlayedTournaments } from '@/data/accountExportRepository';
import type { PlayerTournament, PlayerTournamentResult } from '@/data/playerRepository';

const joined = (id: string, createdAt: string): PlayerTournament => ({
  id,
  name: `Torneo ${id}`,
  format: 'Commander',
  status: 'activo',
  publicSlug: id,
  plannedRounds: 3,
  roundCount: 1,
  completedRounds: 0,
  participantName: 'Ana',
  createdAt,
  deckLocked: true,
});

const result = (id: string, createdAt: string): PlayerTournamentResult => ({
  id,
  name: `Torneo ${id}`,
  format: 'Commander',
  publicSlug: id,
  createdAt,
  playerCount: 8,
  position: 2,
  isFinal: true,
  roundsPlayed: 3,
  wins: 2,
  losses: 1,
  draws: 0,
  points: 6,
  kills: 1,
});

describe('mergePlayedTournaments', () => {
  it('une inscripción y resultado del mismo torneo y ordena del más reciente', () => {
    const merged = mergePlayedTournaments(
      [joined('a', '2026-10-01'), joined('b', '2026-11-01')],
      [result('a', '2026-10-01'), result('c', '2026-11-15')],
    );
    expect(merged.map((entry) => entry.id)).toEqual(['c', 'b', 'a']);
    expect(merged[2].participantName).toBe('Ana');
    expect(merged[2].result?.position).toBe(2);
    expect(merged[1].result).toBeUndefined();
  });
});
