import { describe, expect, it } from 'vitest';
import { maxKills, podEntryErrors, quickOutcomes, quickWinner } from '@/domain/podEntry';

const players = ['a', 'b', 'c', 'd'];

describe('podEntryErrors', () => {
  it('marca resultado, puntos y kills que faltan o no son válidos', () => {
    const errors = podEntryErrors(
      {
        a: { outcome: 'win', points: '3', kills: '2' },
        b: { points: '', kills: '0' },
        c: { outcome: 'loss', points: '-1', kills: '4' },
        d: { outcome: 'loss', points: '0', kills: '1.5' },
      },
      players,
      true,
    );
    expect(errors.a).toBeUndefined();
    expect(errors.b).toEqual({ outcome: 'outcomeRequired', points: 'pointsInvalid' });
    // En una mesa de 4, nadie puede eliminar a más de 3.
    expect(errors.c).toEqual({ points: 'pointsInvalid', kills: 'killsInvalid' });
    expect(errors.d).toEqual({ kills: 'killsInvalid' });
  });

  it('no revisa kills si el torneo no las registra', () => {
    expect(podEntryErrors({ a: { outcome: 'win', points: '3', kills: '' } }, ['a'], false)).toEqual(
      {},
    );
  });

  it('el máximo de kills es eliminar a todos los demás', () => {
    expect(maxKills(5)).toBe(4);
    expect(maxKills(3)).toBe(2);
  });
});

describe('¿Quién ganó?', () => {
  it('un ganador y el resto pierde', () => {
    expect(quickOutcomes(players, 'b')).toEqual({ a: 'loss', b: 'win', c: 'loss', d: 'loss' });
  });

  it('empate de toda la mesa', () => {
    expect(quickOutcomes(['a', 'b'], 'draw')).toEqual({ a: 'draw', b: 'draw' });
  });

  it('reconoce la opción que describe los resultados elegidos', () => {
    expect(quickWinner(players, quickOutcomes(players, 'c'))).toBe('c');
    expect(quickWinner(players, quickOutcomes(players, 'draw'))).toBe('draw');
    expect(quickWinner(players, { a: 'win', b: 'win', c: 'loss', d: 'loss' })).toBeUndefined();
    expect(quickWinner(players, { a: 'win', b: 'draw', c: 'loss', d: 'loss' })).toBeUndefined();
  });
});
