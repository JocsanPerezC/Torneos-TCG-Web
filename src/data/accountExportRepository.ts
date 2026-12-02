import { loadSupabase } from '@/lib/supabase/client';
import { listDecks, type Deck } from '@/data/deckRepository';
import {
  loadPlayerTournamentResults,
  loadPlayerTournaments,
  type PlayerTournament,
  type PlayerTournamentResult,
} from '@/data/playerRepository';
import { loadOwnerTournaments } from '@/data/tournamentRepository';
import type { PlayerDeck, Tournament } from '@/domain/types';

type Row = Record<string, unknown>;

/** Un torneo jugado: la inscripción (nombre y mazo) con su resultado, si ya hay. */
export type MyPlayedTournament = {
  id: string;
  name: string;
  format: string;
  createdAt: string;
  participantName?: string;
  deck?: PlayerDeck;
  result?: PlayerTournamentResult;
};

export type MyOrganizedTournament = {
  id: string;
  name: string;
  format: string;
  createdAt: string;
  status: Tournament['status'];
  players: number;
  plannedRounds: number;
  completedRounds: number;
};

/** "Mis datos" (Configuración): lo que la cuenta ya puede leer con sus permisos, para leerlo. */
export type MyData = {
  generatedAt: string;
  account: {
    email?: string;
    nickname?: string;
    displayName?: string;
    role?: string;
    authProvider?: string;
    createdAt?: string;
    termsAcceptedAt?: string;
    privacyAcceptedAt?: string;
    /** Sin definir si la migración del perfil público no está aplicada. */
    profileVisibility?: string;
  };
  decks: Deck[];
  playedTournaments?: MyPlayedTournament[];
  organizedTournaments?: MyOrganizedTournament[];
};

const text = (value: unknown) =>
  value === null || value === undefined ? undefined : String(value);

/** Une inscripciones y resultados por torneo, del más reciente al más antiguo. */
export function mergePlayedTournaments(
  joined: PlayerTournament[],
  results: PlayerTournamentResult[],
): MyPlayedTournament[] {
  const byId = new Map<string, MyPlayedTournament>();
  for (const entry of joined)
    byId.set(entry.id, {
      id: entry.id,
      name: entry.name,
      format: entry.format,
      createdAt: entry.createdAt,
      participantName: entry.participantName,
      deck: entry.deck,
    });
  for (const result of results) {
    const current = byId.get(result.id);
    if (current) current.result = result;
    else
      byId.set(result.id, {
        id: result.id,
        name: result.name,
        format: result.format,
        createdAt: result.createdAt,
        result,
      });
  }
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Si una parte falla, el resto se muestra igual. */
export async function loadMyData(
  account: { id: string; email?: string },
  isPlayer: boolean,
): Promise<MyData> {
  const db = await loadSupabase();
  if (!db) throw new Error('Supabase no está configurado.');
  const { data, error } = await db.from('profiles').select('*').eq('id', account.id).maybeSingle();
  if (error) throw error;
  const profile = (data ?? {}) as Row;
  const optional = <T>(work: Promise<T>) => work.catch(() => undefined);
  const [decks, joined, results, organized] = await Promise.all([
    optional(listDecks()),
    isPlayer ? optional(loadPlayerTournaments()) : undefined,
    isPlayer ? optional(loadPlayerTournamentResults()) : undefined,
    isPlayer ? undefined : optional(loadOwnerTournaments(account.id)),
  ]);
  return {
    generatedAt: new Date().toISOString(),
    account: {
      email: account.email,
      nickname: text(profile.nickname),
      displayName: text(profile.display_name),
      role: text(profile.role),
      authProvider: text(profile.auth_provider),
      createdAt: text(profile.created_at),
      termsAcceptedAt: text(profile.terms_accepted_at),
      privacyAcceptedAt: text(profile.privacy_accepted_at),
      profileVisibility: text(profile.profile_visibility),
    },
    decks: decks ?? [],
    ...(isPlayer
      ? { playedTournaments: mergePlayedTournaments(joined ?? [], results ?? []) }
      : {
          organizedTournaments: (organized ?? [])
            .map((tournament) => ({
              id: tournament.id,
              name: tournament.name,
              format: tournament.format,
              createdAt: tournament.createdAt,
              status: tournament.status,
              players: tournament.players.length,
              plannedRounds: tournament.plannedRounds,
              completedRounds: tournament.rounds.filter((round) => round.status === 'completada')
                .length,
            }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        }),
  };
}
