import { describe, expect, it } from 'vitest';
import { reopenRoundError } from '@/domain/roundReopen';
import type { Round } from '@/domain/types';

const now = Date.parse('2026-11-29T20:00:00Z');
const round = (id: string, status: Round['status'], startedAt = '2026-11-29T18:00:00Z'): Round => ({
  id,
  number: 1,
  status,
  seed: 1,
  startedAt,
  pods: [],
});

describe('reopenRoundError', () => {
  it('reabre la última ronda terminada de un torneo activo', () => {
    const last = round('r2', 'completada');
    expect(
      reopenRoundError({ status: 'activo', rounds: [round('r1', 'completada'), last] }, last, now),
    ).toBeUndefined();
  });

  it('no reabre rondas anteriores, ni en curso, ni de torneos finalizados', () => {
    const first = round('r1', 'completada');
    const active = round('r2', 'activa');
    expect(reopenRoundError({ status: 'activo', rounds: [first, active] }, first, now)).toBe(
      'notLast',
    );
    expect(reopenRoundError({ status: 'activo', rounds: [first, active] }, active, now)).toBe(
      'notCompleted',
    );
    expect(reopenRoundError({ status: 'finalizado', rounds: [first] }, first, now)).toBe(
      'tournamentFinished',
    );
  });

  it('no reabre una ronda que la base cerraría sola por vencida', () => {
    const old = round('r1', 'completada', '2026-11-27T19:00:00Z');
    expect(reopenRoundError({ status: 'activo', rounds: [old] }, old, now)).toBe('expired');
  });
});
