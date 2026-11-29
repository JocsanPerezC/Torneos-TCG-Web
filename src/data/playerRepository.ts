import type { PlayerDeck } from '@/domain/types';
import { WIN_METHODS, isWinMethod, type WinMethodCount } from '@/domain/winMethods';
import { loadSupabase } from '@/lib/supabase';

export type PlayerTournament = {
  id: string;
  name: string;
  format: string;
  status: 'activo' | 'finalizado';
  publicSlug: string;
  plannedRounds: number;
  roundCount: number;
  /** Rondas terminadas. Si faltara (función de Supabase sin actualizar), vale lo mismo que 0. */
  completedRounds: number;
  participantName: string;
  createdAt: string;
  /** Mazo elegido para el torneo, si lo hay. */
  deckId?: string;
  deck?: PlayerDeck;
  /** El torneo ya empezó (o terminó): el mazo no se puede cambiar. */
  deckLocked: boolean;
};

export type JoinableTournament = {
  id: string;
  name: string;
  format: string;
  availableSlots: number;
};

export type PlayerStatistics = {
  tournamentsPlayed: number;
  roundsPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  points: number;
  kills: number;
  podiums: number;
};

type Row = Record<string, unknown>;

async function client() {
  const db = await loadSupabase();
  if (!db) throw new Error('Supabase no está configurado.');
  return db;
}

export async function loadPlayerTournaments(): Promise<PlayerTournament[]> {
  const { data, error } = await (await client()).rpc('get_my_player_tournaments');
  if (error) throw error;
  return ((data ?? []) as Row[]).map((row) => ({
    id: String(row.tournament_id),
    name: String(row.name),
    format: String(row.format),
    status: row.status === 'finalizado' ? 'finalizado' : 'activo',
    publicSlug: String(row.public_slug),
    plannedRounds: Number(row.planned_rounds),
    roundCount: Number(row.round_count),
    completedRounds: Number(row.completed_round_count ?? 0),
    deckId: row.deck_id ? String(row.deck_id) : undefined,
    deck: row.deck_name
      ? {
          name: String(row.deck_name),
          url: '',
          commander: row.deck_commander ? String(row.deck_commander) : undefined,
          commanderImage: row.deck_commander_image ? String(row.deck_commander_image) : undefined,
          colors: String(row.deck_colors ?? ''),
        }
      : undefined,
    deckLocked: Boolean(row.deck_locked),
    participantName: String(row.participant_name),
    createdAt: String(row.created_at),
  }));
}

export async function loadPlayerStatistics(): Promise<PlayerStatistics> {
  const { data, error } = await (await client()).rpc('get_my_player_statistics');
  if (error) throw error;
  const row = ((data as Row[] | null) ?? [])[0] ?? {};
  return {
    tournamentsPlayed: Number(row.tournaments_played ?? 0),
    roundsPlayed: Number(row.rounds_played ?? 0),
    wins: Number(row.wins ?? 0),
    losses: Number(row.losses ?? 0),
    draws: Number(row.draws ?? 0),
    points: Number(row.points ?? 0),
    kills: Number(row.kills ?? 0),
    podiums: Number(row.podiums ?? 0),
  };
}

export type PlayerTournamentResult = {
  id: string;
  name: string;
  format: string;
  publicSlug: string;
  createdAt: string;
  playerCount: number;
  position: number;
  /** Falso mientras el torneo sigue en juego: la posición es provisional. */
  isFinal: boolean;
  roundsPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  points: number;
  kills: number;
};

export type RecentResult = {
  tournamentName: string;
  roundNumber: number;
  outcome: 'win' | 'loss' | 'draw';
  points: number;
  kills: number;
};

export async function loadPlayerTournamentResults(): Promise<PlayerTournamentResult[]> {
  const { data, error } = await (await client()).rpc('get_my_player_tournament_results');
  if (error) throw error;
  return ((data ?? []) as Row[]).map((row) => ({
    id: String(row.tournament_id),
    name: String(row.name),
    format: String(row.format),
    publicSlug: String(row.public_slug),
    createdAt: String(row.created_at),
    playerCount: Number(row.player_count ?? 0),
    position: Number(row.position ?? 0),
    isFinal: Boolean(row.is_final),
    roundsPlayed: Number(row.rounds_played ?? 0),
    wins: Number(row.wins ?? 0),
    losses: Number(row.losses ?? 0),
    draws: Number(row.draws ?? 0),
    points: Number(row.points ?? 0),
    kills: Number(row.kills ?? 0),
  }));
}

export async function loadRecentResults(limit = 5): Promise<RecentResult[]> {
  const { data, error } = await (await client()).rpc('get_my_recent_results', { p_limit: limit });
  if (error) throw error;
  return ((data ?? []) as Row[]).map((row) => ({
    tournamentName: String(row.tournament_name),
    roundNumber: Number(row.round_number),
    outcome: row.outcome === 'win' ? 'win' : row.outcome === 'draw' ? 'draw' : 'loss',
    points: Number(row.points ?? 0),
    kills: Number(row.kills ?? 0),
  }));
}

/** Tiempos de las victorias con tiempo registrado, en segundos. */
export type PlayerWinTimes = {
  timedWins: number;
  averageSeconds?: number;
  fastestSeconds?: number;
};

export async function loadPlayerWinTimes(): Promise<PlayerWinTimes> {
  const { data, error } = await (await client()).rpc('get_my_player_win_times');
  if (error) throw error;
  const row = ((data as Row[] | null) ?? [])[0] ?? {};
  const seconds = (value: unknown) =>
    value === null || value === undefined ? undefined : Number(value);
  return {
    timedWins: Number(row.timed_wins ?? 0),
    averageSeconds: seconds(row.average_win_seconds),
    fastestSeconds: seconds(row.fastest_win_seconds),
  };
}

/** Victorias del jugador por forma; vacío si el torneo no la registra o falta la migración. */
export async function loadPlayerWinMethods(): Promise<WinMethodCount[]> {
  const { data, error } = await (await client()).rpc('get_my_player_win_methods');
  if (error) throw error;
  return countsFromRows((data as Row[] | null) ?? []);
}

function countsFromRows(rows: Row[]): WinMethodCount[] {
  return rows
    .flatMap((row) =>
      isWinMethod(row.win_method)
        ? [
            {
              method: row.win_method,
              wins: Number(row.wins ?? 0),
              averageSeconds:
                row.average_win_seconds === null || row.average_win_seconds === undefined
                  ? undefined
                  : Number(row.average_win_seconds),
            },
          ]
        : [],
    )
    .filter((count) => count.wins > 0)
    .sort(
      (a, b) => b.wins - a.wins || WIN_METHODS.indexOf(a.method) - WIN_METHODS.indexOf(b.method),
    );
}

export async function loadJoinableTournament(
  token: string,
): Promise<JoinableTournament | undefined> {
  const { data, error } = await (await client()).rpc('get_joinable_tournament', { p_token: token });
  if (error) throw error;
  const row = (data as Row[] | null)?.[0];
  return row
    ? {
        id: String(row.tournament_id),
        name: String(row.name),
        format: String(row.format),
        availableSlots: Number(row.available_slots),
      }
    : undefined;
}

/** Inscribe a la cuenta y devuelve el id del torneo. */
export async function joinTournament(token: string, name: string) {
  const { data, error } = await (
    await client()
  ).rpc('join_tournament', { p_token: token, p_name: name });
  if (error) throw error;
  const result = (data ?? {}) as { tournamentId?: string };
  return result.tournamentId ? String(result.tournamentId) : undefined;
}

/** Elige (o quita, con null) el mazo de la propia inscripción, antes de la primera ronda. */
export async function setMyTournamentDeck(tournamentId: string, deckId: string | null) {
  const { error } = await (
    await client()
  ).rpc('set_my_tournament_deck', {
    p_tournament_id: tournamentId,
    p_deck_id: deckId,
  });
  if (error) throw error;
}

export async function loadTournamentJoinLink(tournamentId: string) {
  const { data, error } = await (
    await client()
  ).rpc('get_tournament_join_link', {
    p_tournament_id: tournamentId,
  });
  if (error) throw error;
  return data ? String(data) : undefined;
}

export async function loadTournamentJoinCode(tournamentId: string) {
  const { data, error } = await (
    await client()
  ).rpc('get_tournament_join_code', {
    p_tournament_id: tournamentId,
  });
  if (error) throw error;
  return data ? String(data) : undefined;
}

export async function createTournamentJoinLink(tournamentId: string) {
  const { data, error } = await (
    await client()
  ).rpc('create_or_rotate_tournament_join_link', {
    p_tournament_id: tournamentId,
  });
  if (error) throw error;
  return String(data);
}

export async function revokeTournamentJoinLink(tournamentId: string) {
  const { error } = await (
    await client()
  ).rpc('revoke_tournament_join_link', {
    p_tournament_id: tournamentId,
  });
  if (error) throw error;
}
