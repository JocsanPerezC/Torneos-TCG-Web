import { describe, expect, it } from 'vitest';
import { podSaveError, preparePodForSave } from '@/domain/podSave';
import type { Pod } from '@/domain/types';

const pod = (results: Pod['results']): Pod => ({
  id: 'pod',
  number: 1,
  playerIds: ['a', 'b', 'c'],
  results,
});

const complete = pod([
  { playerId: 'a', points: 3, kills: 2, outcome: 'win', winMethod: 'combo' },
  { playerId: 'b', points: 0, kills: 0, outcome: 'loss', winMethod: 'combat' },
  { playerId: 'c', points: 0, kills: 0, outcome: 'loss' },
]);

describe('podSaveError', () => {
  it('acepta una mesa completa', () => {
    expect(podSaveError({ tracksKills: true }, complete)).toBeUndefined();
  });

  it('pide resultados para cada jugador', () => {
    expect(podSaveError({ tracksKills: true }, pod(complete.results!.slice(0, 2)))).toBe(
      'completeResults',
    );
    expect(podSaveError({ tracksKills: false }, pod(complete.results!.slice(0, 2)))).toBe(
      'completeResultsWithoutKills',
    );
  });

  it('pide el resultado de cada jugador', () => {
    const withoutOutcome = pod(
      complete.results!.map((result) => ({ ...result, outcome: undefined })),
    );
    expect(podSaveError({ tracksKills: true }, withoutOutcome)).toBe('outcomeRequired');
  });
});

describe('preparePodForSave', () => {
  const now = new Date('2026-11-28T20:00:00Z');

  it('anota la hora la primera vez y respeta la corregida', () => {
    expect(preparePodForSave({}, complete, now).finishedAt).toBe(now.toISOString());
    expect(
      preparePodForSave({}, { ...complete, finishedAt: '2026-11-28T19:30:00.000Z' }, now)
        .finishedAt,
    ).toBe('2026-11-28T19:30:00.000Z');
  });

  it('deja la forma de victoria solo en el ganador y si está habilitada', () => {
    const tracked = preparePodForSave({ tracksWinMethod: true, winMethods: ['combo'] }, complete);
    expect(tracked.results?.map((result) => result.winMethod)).toEqual([
      'combo',
      undefined,
      undefined,
    ]);
    const untracked = preparePodForSave({ tracksWinMethod: false }, complete);
    expect(untracked.results?.every((result) => result.winMethod === undefined)).toBe(true);
  });
});
