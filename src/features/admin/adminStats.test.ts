import { describe, expect, it } from 'vitest';
import type { AdminOverview, AdminProfile, AdminTournament } from '@/data/adminRepository';
import {
  attentionReport,
  countByPeriod,
  paginate,
  parseSort,
  periodStart,
  sortRows,
  topOrganizers,
} from '@/features/admin/adminStats';

const profile = (id: string, extra: Partial<AdminProfile> = {}): AdminProfile => ({
  id,
  displayName: id,
  nickname: '',
  role: 'organizer',
  createdAt: '2026-01-01T00:00:00Z',
  consentPending: false,
  ...extra,
});
const tournament = (id: string, extra: Partial<AdminTournament> = {}): AdminTournament => ({
  id,
  name: id,
  format: 'Commander',
  status: 'activo',
  isPublic: true,
  ownerId: 'a',
  createdAt: '2026-11-20T12:00:00',
  playerCount: 4,
  roundCount: 1,
  ...extra,
});

describe('periodStart', () => {
  it('empieza la semana el lunes', () => {
    // Miércoles 25 de noviembre de 2026 → lunes 23.
    expect(periodStart(new Date(2026, 10, 25, 15), 'week')).toEqual(new Date(2026, 10, 23));
    // Un domingo pertenece a la semana que empezó el lunes anterior.
    expect(periodStart(new Date(2026, 10, 29), 'week')).toEqual(new Date(2026, 10, 23));
  });

  it('empieza el mes el día 1', () => {
    expect(periodStart(new Date(2026, 10, 25), 'month')).toEqual(new Date(2026, 10, 1));
  });
});

describe('countByPeriod', () => {
  const now = new Date(2026, 10, 26, 10);

  it('cuenta por mes, con ceros en los meses vacíos', () => {
    const buckets = countByPeriod(
      ['2026-11-02T10:00:00', '2026-11-20T10:00:00', '2026-09-15T10:00:00', 'no-es-fecha'],
      'month',
      3,
      now,
    );
    expect(buckets.map((bucket) => bucket.count)).toEqual([1, 0, 2]);
    expect(buckets[0].start).toEqual(new Date(2026, 8, 1));
  });

  it('ignora las fechas fuera del rango', () => {
    const buckets = countByPeriod(['2025-01-01T10:00:00', '2026-11-24T10:00:00'], 'week', 2, now);
    expect(buckets.map((bucket) => bucket.count)).toEqual([0, 1]);
  });
});

describe('topOrganizers', () => {
  it('ordena por torneos y desempata por jugadores', () => {
    const overview: AdminOverview = {
      profiles: [profile('a'), profile('b')],
      activePlayerCount: 0,
      tournaments: [
        tournament('1', { ownerId: 'a', playerCount: 2 }),
        tournament('2', { ownerId: 'b', playerCount: 8 }),
        tournament('3', { ownerId: 'a', playerCount: 3 }),
        tournament('4', { ownerId: 'c', playerCount: 30 }),
      ],
    };
    const ranks = topOrganizers(overview);
    expect(ranks.map((rank) => [rank.ownerId, rank.tournaments, rank.players])).toEqual([
      ['a', 2, 5],
      ['c', 1, 30],
      ['b', 1, 8],
    ]);
    expect(ranks[1].profile).toBeUndefined();
  });
});

describe('attentionReport', () => {
  it('separa torneos activos sin jugadores, sin rondas y antiguos', () => {
    const now = new Date('2026-11-26T12:00:00');
    const report = attentionReport(
      {
        activePlayerCount: 0,
        profiles: [
          profile('p1', { consentPending: true }),
          profile('p2', { suspendedAt: '2026-11-01T00:00:00Z' }),
        ],
        tournaments: [
          tournament('vacío', { playerCount: 0, roundCount: 0 }),
          tournament('sin-rondas', { roundCount: 0 }),
          tournament('antiguo', { createdAt: '2026-09-01T00:00:00' }),
          tournament('terminado', { status: 'finalizado', playerCount: 0 }),
        ],
      },
      now,
    );
    expect(report.withoutPlayers.map((item) => item.id)).toEqual(['vacío']);
    expect(report.withoutRounds.map((item) => item.id)).toEqual(['sin-rondas']);
    expect(report.stale.map((item) => item.id)).toEqual(['antiguo']);
    expect(report.consentPending.map((item) => item.id)).toEqual(['p1']);
    expect(report.suspended.map((item) => item.id)).toEqual(['p2']);
  });
});

describe('orden y paginación', () => {
  it('lee el orden de la URL y rechaza claves desconocidas', () => {
    const fallback = { key: 'fecha', direction: 'desc' } as const;
    expect(parseSort('-nombre', ['nombre', 'fecha'], fallback)).toEqual({
      key: 'nombre',
      direction: 'desc',
    });
    expect(parseSort('otra', ['nombre', 'fecha'], fallback)).toEqual(fallback);
    expect(parseSort(null, ['nombre', 'fecha'], fallback)).toEqual(fallback);
  });

  it('ordena con los vacíos al final en ambas direcciones', () => {
    const rows = [{ v: 2 }, { v: undefined }, { v: 1 }];
    const value = (row: { v?: number }) => row.v;
    expect(sortRows(rows, { key: 'v', direction: 'asc' }, value).map((row) => row.v)).toEqual([
      1,
      2,
      undefined,
    ]);
    expect(sortRows(rows, { key: 'v', direction: 'desc' }, value).map((row) => row.v)).toEqual([
      2,
      1,
      undefined,
    ]);
  });

  it('ajusta la página al rango válido', () => {
    const rows = Array.from({ length: 30 }, (_, index) => index);
    expect(paginate(rows, 2, 25)).toMatchObject({ page: 2, pages: 2, from: 26, to: 30 });
    expect(paginate(rows, 9, 25).page).toBe(2);
    expect(paginate([], 1, 25)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0 });
  });
});
