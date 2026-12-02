import { describe, expect, it } from 'vitest';
import { makePairings, pairCost } from '@/domain/pairing';
import { tableSizes } from '@/domain/tableSizes';
import type { Player, Round } from '@/domain/types';

const players = (count: number): Player[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Jugador ${index + 1}`,
    active: true,
    tieBreaker: index + 1,
  }));

/** Ronda ya jugada con las mesas indicadas (solo importan los ids de cada mesa). */
const round = (number: number, groups: string[][]): Round =>
  ({
    id: `r${number}`,
    number,
    status: 'completada',
    seed: number,
    pods: groups.map((playerIds, index) => ({ id: `r${number}-m${index + 1}`, playerIds })),
  }) as unknown as Round;

/** Parejas que ya se enfrentaron en rondas anteriores y vuelven a coincidir. */
function repeatedPairs(groups: string[][], previous: Round[]) {
  const met = new Set<string>();
  for (const past of previous)
    for (const pod of past.pods)
      for (const a of pod.playerIds) for (const b of pod.playerIds) if (a < b) met.add(`${a}:${b}`);
  let repeats = 0;
  for (const group of groups)
    for (const a of group) for (const b of group) if (a < b && met.has(`${a}:${b}`)) repeats++;
  return repeats;
}

const chunks = (ids: string[], size: number) =>
  Array.from({ length: Math.ceil(ids.length / size) }, (_, index) =>
    ids.slice(index * size, index * size + size),
  );

describe('tableSizes', () => {
  it('reparte de 6 a 30 jugadores en mesas de 3 a 5, prefiriendo mesas de 4', () => {
    for (let count = 6; count <= 30; count++) {
      const sizes = tableSizes(count);
      expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(count);
      expect(sizes.every((size) => size >= 3 && size <= 5)).toBe(true);
      // Con mesas de 3 y 4 siempre alcanza: nunca hace falta una de 5 sin límite de mesas.
      expect(sizes.every((size) => size !== 5)).toBe(true);
      expect(sizes.filter((size) => size === 3).length).toBeLessThan(4);
    }
  });

  it('con 5 jugadores o menos arma una sola mesa', () => {
    expect(tableSizes(3)).toEqual([3]);
    expect(tableSizes(5)).toEqual([5]);
  });

  it('respeta el máximo de mesas subiendo a mesas de 5', () => {
    expect(tableSizes(10, 2)).toEqual([5, 5]);
    expect(tableSizes(14, 3)).toEqual([5, 5, 4]);
    expect(tableSizes(12, 3)).toEqual([4, 4, 4]);
  });

  it('rechaza un máximo de mesas que no alcanza o datos inválidos', () => {
    expect(() => tableSizes(12, 2)).toThrow();
    expect(() => tableSizes(0)).toThrow();
    expect(() => tableSizes(8, 0)).toThrow();
  });
});

describe('makePairings', () => {
  it('sienta a cada jugador exactamente una vez con las mesas de tableSizes', () => {
    for (const count of [3, 6, 7, 9, 11, 13, 17, 22]) {
      const groups = makePairings(players(count), [], {}, 42);
      expect(groups.map((group) => group.length)).toEqual(tableSizes(count));
      const seated = groups.flat();
      expect(new Set(seated).size).toBe(count);
      expect(seated.sort()).toEqual(
        players(count)
          .map((player) => player.id)
          .sort(),
      );
    }
  });

  it('respeta el máximo de mesas', () => {
    const groups = makePairings(players(14), [], {}, 7, 3);
    expect(groups).toHaveLength(3);
    expect(groups.map((group) => group.length)).toEqual([5, 5, 4]);
  });

  it('con la misma semilla da las mismas mesas', () => {
    const previous = [
      round(
        1,
        chunks(
          players(12).map((player) => player.id),
          4,
        ),
      ),
    ];
    const points = { p1: 5, p2: 3, p5: 4, p9: 2 };
    expect(makePairings(players(12), previous, points, 99)).toEqual(
      makePairings(players(12), previous, points, 99),
    );
  });

  it('en la primera ronda junta a los jugadores con puntos parecidos', () => {
    const points = Object.fromEntries(players(8).map((player, index) => [player.id, index]));
    const groups = makePairings(players(8), [], points, 3);
    const sorted = groups.map((group) => [...group].sort());
    expect(sorted).toContainEqual(['p1', 'p2', 'p3', 'p4']);
    expect(sorted).toContainEqual(['p5', 'p6', 'p7', 'p8']);
  });

  it('con 8 jugadores repite el mínimo posible de rivales en la segunda ronda', () => {
    const ids = players(8).map((player) => player.id);
    const previous = [round(1, chunks(ids, 4))];
    const groups = makePairings(players(8), previous, {}, 11);
    // Dos mesas de 4 salidas de dos mesas de 4: lo mejor es partir cada una 2 + 2 (2 parejas
    // repetidas por mesa).
    expect(repeatedPairs(groups, previous)).toBe(4);
  });

  it('con 12 jugadores repite el mínimo posible de rivales en la segunda ronda', () => {
    const ids = players(12).map((player) => player.id);
    const previous = [round(1, chunks(ids, 4))];
    const groups = makePairings(players(12), previous, {}, 5);
    // Cada mesa nueva de 4 toma jugadores de 3 mesas anteriores: al menos una pareja repetida.
    expect(repeatedPairs(groups, previous)).toBe(3);
  });

  it('con 16 jugadores evita repetir rivales en la segunda ronda', () => {
    const ids = players(16).map((player) => player.id);
    const previous = [round(1, chunks(ids, 4))];
    for (const seed of [1, 2, 3, 4, 5]) {
      const groups = makePairings(players(16), previous, {}, seed);
      expect(repeatedPairs(groups, previous)).toBe(0);
    }
  });

  it('la primera ronda sale mezclada por la semilla, no en orden de inscripción', () => {
    const ids = players(16).map((player) => player.id);
    const first = makePairings(players(16), [], {}, 1);
    expect(first).not.toEqual(chunks(ids, 4));
    expect(makePairings(players(16), [], {}, 2)).not.toEqual(first);
  });

  it('con 16 jugadores no repite rivales en la segunda ni en la tercera ronda', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const previous: Round[] = [];
      const points: Record<string, number> = {};
      for (let number = 1; number <= 3; number++) {
        const groups = makePairings(players(16), previous, points, seed * 10 + number);
        expect(repeatedPairs(groups, previous)).toBe(0);
        // Puntos de ejemplo: el primero de cada mesa gana 3, los demás suman 1.
        for (const group of groups)
          group.forEach((id, index) => (points[id] = (points[id] ?? 0) + (index === 0 ? 3 : 1)));
        previous.push(round(number, groups));
      }
    }
  });

  it('en rondas siguientes junta a los jugadores con puntos parecidos', () => {
    const ids = players(16).map((player) => player.id);
    const previous = [round(1, chunks(ids, 4))];
    // Un ganador por mesa de la ronda 1: los cuatro ganadores deberían compartir mesa.
    const points = Object.fromEntries(ids.map((id, index) => [id, index % 4 === 0 ? 4 : 1]));
    const groups = makePairings(players(16), previous, points, 3);
    expect(repeatedPairs(groups, previous)).toBe(0);
    expect(groups.map((group) => [...group].sort())).toContainEqual(['p1', 'p13', 'p5', 'p9']);
  });

  it('prefiere repetir rivales menos que separar puntos', () => {
    const ids = players(8).map((player) => player.id);
    const previous = [round(1, [ids.slice(0, 4), ids.slice(4)])];
    // Los cuatro primeros siguen arriba en puntos, pero ya jugaron juntos.
    const points = { p1: 9, p2: 9, p3: 9, p4: 9 };
    const groups = makePairings(players(8), previous, points, 8);
    expect(repeatedPairs(groups, previous)).toBe(4);
    expect(pairCost(groups, previous, points)).toBeLessThan(
      pairCost([ids.slice(0, 4), ids.slice(4)], previous, points),
    );
  });
});
