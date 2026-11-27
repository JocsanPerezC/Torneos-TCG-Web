import type { AdminOverview, AdminProfile, AdminTournament } from '@/data/adminRepository';

export type TrendPeriod = 'week' | 'month';
export type PeriodBucket = { start: Date; count: number };

const DAY = 24 * 60 * 60 * 1000;
/** Un torneo activo creado hace más de esto se marca como "activo desde hace mucho". */
export const STALE_TOURNAMENT_DAYS = 30;

/** Inicio (hora local) de la semana (lunes) o del mes que contiene `date`. */
export function periodStart(date: Date, period: TrendPeriod) {
  if (period === 'month') return new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function previousPeriod(start: Date, period: TrendPeriod, steps: number) {
  return period === 'month'
    ? new Date(start.getFullYear(), start.getMonth() - steps, 1)
    : new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7 * steps);
}

/**
 * Cuenta las fechas en los últimos `periods` periodos, del más antiguo al actual.
 * Los periodos sin registros aparecen con 0; las fechas inválidas o fuera del rango se ignoran.
 */
export function countByPeriod(
  dates: string[],
  period: TrendPeriod,
  periods: number,
  now = new Date(),
): PeriodBucket[] {
  const current = periodStart(now, period);
  const buckets = Array.from({ length: periods }, (_, index) => ({
    start: previousPeriod(current, period, periods - 1 - index),
    count: 0,
  }));
  const indexByStart = new Map(buckets.map((bucket, index) => [bucket.start.getTime(), index]));
  for (const value of dates) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) continue;
    const index = indexByStart.get(periodStart(date, period).getTime());
    if (index !== undefined) buckets[index].count += 1;
  }
  return buckets;
}

export type OrganizerRank = {
  ownerId: string;
  profile?: AdminProfile;
  tournaments: number;
  players: number;
};

/** Organizadores con más torneos; a igual cantidad, el que reúne más jugadores. */
export function topOrganizers(overview: AdminOverview, limit = 5): OrganizerRank[] {
  const profilesById = new Map(overview.profiles.map((profile) => [profile.id, profile]));
  const byOwner = new Map<string, OrganizerRank>();
  for (const tournament of overview.tournaments) {
    const rank = byOwner.get(tournament.ownerId) ?? {
      ownerId: tournament.ownerId,
      profile: profilesById.get(tournament.ownerId),
      tournaments: 0,
      players: 0,
    };
    rank.tournaments += 1;
    rank.players += tournament.playerCount;
    byOwner.set(tournament.ownerId, rank);
  }
  return [...byOwner.values()]
    .sort((a, b) => b.tournaments - a.tournaments || b.players - a.players)
    .slice(0, limit);
}

export type AttentionReport = {
  /** Activos sin ningún jugador inscrito. */
  withoutPlayers: AdminTournament[];
  /** Activos con jugadores, pero sin rondas todavía. */
  withoutRounds: AdminTournament[];
  /** Activos creados hace más de STALE_TOURNAMENT_DAYS días. */
  stale: AdminTournament[];
  /** Cuentas que aún no aceptan los términos vigentes. */
  consentPending: AdminProfile[];
  suspended: AdminProfile[];
};

export function attentionReport(overview: AdminOverview, now = new Date()): AttentionReport {
  const active = overview.tournaments.filter((tournament) => tournament.status === 'activo');
  const staleBefore = now.getTime() - STALE_TOURNAMENT_DAYS * DAY;
  return {
    withoutPlayers: active.filter((tournament) => tournament.playerCount === 0),
    withoutRounds: active.filter(
      (tournament) => tournament.playerCount > 0 && tournament.roundCount === 0,
    ),
    stale: active.filter((tournament) => new Date(tournament.createdAt).getTime() < staleBefore),
    consentPending: overview.profiles.filter((profile) => profile.consentPending),
    suspended: overview.profiles.filter((profile) => Boolean(profile.suspendedAt)),
  };
}

export type SortDirection = 'asc' | 'desc';
export type SortState<K extends string> = { key: K; direction: SortDirection };

/** Lee un orden de la URL ("nombre" asc, "-nombre" desc); si no es válido, usa el de reserva. */
export function parseSort<K extends string>(
  value: string | null,
  keys: readonly K[],
  fallback: SortState<K>,
): SortState<K> {
  if (!value) return fallback;
  const direction: SortDirection = value.startsWith('-') ? 'desc' : 'asc';
  const key = value.replace(/^-/, '') as K;
  return keys.includes(key) ? { key, direction } : fallback;
}

export const formatSort = <K extends string>(sort: SortState<K>) =>
  `${sort.direction === 'desc' ? '-' : ''}${sort.key}`;

/** Valor para la URL: sin parámetro cuando es el orden por defecto. */
export const sortParam = <K extends string>(sort: SortState<K>, fallback: SortState<K>) =>
  sort.key === fallback.key && sort.direction === fallback.direction ? null : formatSort(sort);

/** Ordena sin mutar; los valores vacíos van siempre al final. */
export function sortRows<T, K extends string>(
  rows: T[],
  sort: SortState<K>,
  value: (row: T, key: K) => string | number | undefined,
) {
  const factor = sort.direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = value(a, sort.key);
    const right = value(b, sort.key);
    if (left === undefined || left === '') return right === undefined || right === '' ? 0 : 1;
    if (right === undefined || right === '') return -1;
    return (
      (typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right), undefined, { sensitivity: 'base' })) * factor
    );
  });
}

export const ADMIN_PAGE_SIZE = 25;

/** Página pedida (desde 1), ajustada al rango válido, y sus filas. */
export function paginate<T>(rows: T[], page: number, size = ADMIN_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return {
    page: current,
    pages,
    from: rows.length ? (current - 1) * size + 1 : 0,
    to: Math.min(current * size, rows.length),
    rows: rows.slice((current - 1) * size, current * size),
  };
}

/** Al pulsar otra columna se usa su orden natural; la misma columna invierte el orden. */
export function nextSort<K extends string>(
  current: SortState<K>,
  key: K,
  descendingFirst: readonly K[],
): SortState<K> {
  if (current.key === key) return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  return { key, direction: descendingFirst.includes(key) ? 'desc' : 'asc' };
}

/** Techo "redondo" para el eje: 1, 2, 5 o 10 por potencia de diez, nunca menor que 1. */
export function niceCeiling(value: number) {
  if (value <= 1) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((step) => step * magnitude).find((step) => step >= value)!;
}

export type AccountSortKey = 'nombre' | 'rol' | 'registro' | 'acceso';
export const ACCOUNT_SORT_KEYS: AccountSortKey[] = ['nombre', 'rol', 'registro', 'acceso'];
export type TournamentSortKey =
  'nombre' | 'organizador' | 'estado' | 'participantes' | 'rondas' | 'fecha';
export const TOURNAMENT_SORT_KEYS: TournamentSortKey[] = [
  'nombre',
  'organizador',
  'estado',
  'participantes',
  'rondas',
  'fecha',
];
