import { loadSupabase } from '@/lib/supabase/client';
import type { PlayerWinTimes, RecentResult } from '@/data/playerRepository';
import type { ProfileTournament, ProfileVisibility } from '@/domain/publicProfile';
import { isWinMethod, WIN_METHODS, type WinMethodCount } from '@/domain/winMethods';

type Row = Record<string, unknown>;

export type PublicProfile = {
  nickname: string;
  avatarUrl?: string;
  memberSince: string;
  history: ProfileTournament[];
  recent: RecentResult[];
  winTimes: PlayerWinTimes;
  winMethods: WinMethodCount[];
};

async function client() {
  const db = await loadSupabase();
  if (!db) throw new Error('Supabase no está configurado.');
  return db;
}

const rows = (value: unknown) => (Array.isArray(value) ? (value as Row[]) : []);
const optionalNumber = (value: unknown) =>
  value === null || value === undefined ? undefined : Number(value);

/** Arma el perfil desde el JSON de `get_public_profile`. Exportado para las pruebas. */
export function mapPublicProfile(data: Row): PublicProfile {
  const times = (data.winTimes ?? {}) as Row;
  return {
    nickname: String(data.nickname),
    avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
    memberSince: String(data.memberSince),
    history: rows(data.history).map((entry) => {
      const deck = entry.deck as Row | null | undefined;
      return {
        id: String(entry.id),
        name: String(entry.name),
        format: String(entry.format ?? ''),
        publicSlug: String(entry.publicSlug),
        createdAt: String(entry.createdAt),
        playerCount: Number(entry.playerCount ?? 0),
        position: Number(entry.position ?? 0),
        isFinal: Boolean(entry.isFinal),
        roundsPlayed: Number(entry.roundsPlayed ?? 0),
        wins: Number(entry.wins ?? 0),
        losses: Number(entry.losses ?? 0),
        draws: Number(entry.draws ?? 0),
        points: Number(entry.points ?? 0),
        kills: Number(entry.kills ?? 0),
        deck: deck
          ? {
              name: String(deck.name),
              url: String(deck.url ?? ''),
              commander: deck.commander ? String(deck.commander) : undefined,
              commanderImage: deck.commanderImage ? String(deck.commanderImage) : undefined,
              colors: String(deck.colors ?? ''),
            }
          : undefined,
      };
    }),
    recent: rows(data.recent).flatMap((entry) =>
      entry.outcome === 'win' || entry.outcome === 'loss' || entry.outcome === 'draw'
        ? [
            {
              tournamentName: String(entry.tournamentName),
              roundNumber: Number(entry.roundNumber),
              outcome: entry.outcome,
              points: Number(entry.points ?? 0),
              kills: Number(entry.kills ?? 0),
            },
          ]
        : [],
    ),
    winTimes: {
      timedWins: Number(times.timedWins ?? 0),
      averageSeconds: optionalNumber(times.averageSeconds),
      fastestSeconds: optionalNumber(times.fastestSeconds),
    },
    winMethods: rows(data.winMethods)
      .flatMap((entry) =>
        isWinMethod(entry.method)
          ? [
              {
                method: entry.method,
                wins: Number(entry.wins ?? 0),
                averageSeconds: optionalNumber(entry.averageSeconds),
              },
            ]
          : [],
      )
      .filter((count) => count.wins > 0)
      .sort(
        (a, b) => b.wins - a.wins || WIN_METHODS.indexOf(a.method) - WIN_METHODS.indexOf(b.method),
      ),
  };
}

/** Perfil público por apodo; `undefined` si no existe, es privado o no es de jugador. */
export async function loadPublicProfile(nickname: string): Promise<PublicProfile | undefined> {
  const { data, error } = await (
    await client()
  ).rpc('get_public_profile', {
    p_nickname: nickname,
  });
  if (error) throw error;
  return data ? mapPublicProfile(data as Row) : undefined;
}

/**
 * Visibilidad del perfil propio. `undefined` si la migración del perfil público aún no está
 * aplicada (la columna no existe): la opción no se muestra.
 */
export async function loadProfileVisibility(
  profileId: string,
): Promise<ProfileVisibility | undefined> {
  const { data, error } = await (
    await client()
  )
    .from('profiles')
    .select('profile_visibility')
    .eq('id', profileId)
    .maybeSingle();
  if (error) return undefined;
  const value = (data as Row | null)?.profile_visibility;
  return value === 'public' || value === 'private' ? value : undefined;
}

export async function saveProfileVisibility(profileId: string, visibility: ProfileVisibility) {
  const { error } = await (
    await client()
  )
    .from('profiles')
    .update({ profile_visibility: visibility })
    .eq('id', profileId);
  if (error) throw error;
}
