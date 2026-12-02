import { loadSupabase } from '@/lib/supabase/client';
import type { Json } from '@/lib/supabase/database.types';
import type { Pod, ResultOutcome, Tournament } from '@/domain/types';
import { enabledWinMethods, isWinMethod } from '@/domain/winMethods';
import { cleanRuleTags, isBracket } from '@/domain/tournamentRules';

type Row = Record<string, unknown>;
const asArray = (value: unknown) => (Array.isArray(value) ? (value as Row[]) : []);
const asOutcome = (value: unknown): ResultOutcome | undefined =>
  value === 'win' || value === 'loss' || value === 'draw' ? value : undefined;
const mapTournament = (row: Row): Tournament => {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: String(row.name),
    format: String(row.format),
    information: String(row.information ?? ''),
    plannedRounds: Number(row.planned_rounds),
    status: row.status as Tournament['status'],
    isPublic: Boolean(row.is_public),
    publicSlug: String(row.public_slug),
    maxPlayers: Number(row.max_players ?? 32),
    maxTables: Number(row.max_tables ?? 8),
    tracksKills: Boolean(row.tracks_kills ?? true),
    tracksFirstBlood: Boolean(row.tracks_first_blood ?? false),
    // Sin la migración de forma de victoria las columnas no existen: queda sin definir.
    tracksWinMethod:
      row.tracks_win_method === undefined ? undefined : Boolean(row.tracks_win_method),
    winMethods: Array.isArray(row.win_methods)
      ? enabledWinMethods(row.win_methods.map(String))
      : undefined,
    // Igual que la forma de victoria: sin la migración de reglas del torneo, sin definir.
    maxBracket:
      row.max_bracket === undefined
        ? undefined
        : isBracket(Number(row.max_bracket))
          ? (Number(row.max_bracket) as Tournament['maxBracket'])
          : null,
    ruleTags: Array.isArray(row.rule_tags) ? cleanRuleTags(row.rule_tags) : undefined,
    createdAt: String(row.created_at),
    players: asArray(row.players).map((p) => ({
      id: String(p.id),
      name: String(p.name),
      active: Boolean(p.is_active),
      tieBreaker: Number(p.tie_breaker),
      profileId: p.profile_id ? String(p.profile_id) : undefined,
      avatarUrl: p.avatar_url ? String(p.avatar_url) : undefined,
      deck: p.deck_name
        ? {
            name: String(p.deck_name),
            url: String(p.deck_url ?? ''),
            commander: p.deck_commander ? String(p.deck_commander) : undefined,
            commanderImage: p.deck_commander_image ? String(p.deck_commander_image) : undefined,
            colors: String(p.deck_colors ?? ''),
          }
        : undefined,
    })),
    rounds: asArray(row.rounds)
      .map((round) => ({
        id: String(round.id),
        number: Number(round.number),
        status: round.status as Tournament['rounds'][number]['status'],
        seed: Number(round.seed),
        startedAt: round.started_at ? String(round.started_at) : undefined,
        endedAt: round.ended_at ? String(round.ended_at) : undefined,
        pods: asArray(round.pods).map((pod) => ({
          id: String(pod.id),
          number: Number(pod.number),
          playerIds: asArray(pod.pod_players).map((player) => String(player.player_id)),
          notes: pod.notes ? String(pod.notes) : undefined,
          finishedAt: pod.finished_at ? String(pod.finished_at) : undefined,
          results: asArray(pod.pod_results).map((result) => ({
            playerId: String(result.player_id),
            points: Number(result.points),
            kills: Number(result.kills),
            firstBlood: Boolean(result.first_blood),
            outcome: asOutcome(result.outcome),
            winMethod: isWinMethod(result.win_method) ? result.win_method : undefined,
          })),
        })),
      }))
      .sort((a, b) => a.number - b.number),
  };
};
/**
 * Columnas de la forma de victoria. Solo se envían si el torneo ya las conoce: así, crear o
 * editar torneos sigue funcionando aunque la migración todavía no esté aplicada.
 */
const winMethodColumns = (t: Tournament) =>
  t.tracksWinMethod === undefined
    ? {}
    : { tracks_win_method: t.tracksWinMethod, win_methods: enabledWinMethods(t.winMethods) };

/** Bracket y etiquetas: se envían solo si el torneo ya los conoce (ver winMethodColumns). */
const tournamentRuleColumns = (t: Tournament) => ({
  ...(t.maxBracket === undefined ? {} : { max_bracket: t.maxBracket }),
  ...(t.ruleTags === undefined ? {} : { rule_tags: cleanRuleTags(t.ruleTags) }),
});

async function client() {
  const db = await loadSupabase();
  if (!db) throw new Error('Supabase no está configurado.');
  return db;
}
export async function loadOwnerTournaments(userId: string) {
  const { data, error } = await (
    await client()
  )
    .from('tournaments')
    .select('*, players(*), rounds(*, pods(*, pod_players(*), pod_results(*)))')
    .eq('owner_id', userId)
    .order('created_at');
  if (error) throw error;
  return asArray(data).map(mapTournament);
}
export async function loadAllTournaments() {
  const { data, error } = await (
    await client()
  )
    .from('tournaments')
    .select('*, players(*), rounds(*, pods(*, pod_players(*), pod_results(*)))')
    .order('created_at');
  if (error) throw error;
  return asArray(data).map(mapTournament);
}
export async function loadPublicTournament(slug: string) {
  const { data, error } = await (await client()).rpc('get_public_tournament', { slug });
  if (error) throw error;
  return data ? (data as unknown as Tournament) : undefined;
}
export async function insertTournament(t: Tournament) {
  const { error } = await (await client()).from('tournaments').insert({
    id: t.id,
    owner_id: t.ownerId,
    name: t.name,
    format: t.format,
    information: t.information,
    planned_rounds: t.plannedRounds,
    status: t.status,
    is_public: t.isPublic,
    public_slug: t.publicSlug,
    max_players: t.maxPlayers,
    max_tables: t.maxTables,
    tracks_kills: t.tracksKills ?? true,
    tracks_first_blood: t.tracksFirstBlood ?? false,
    ...winMethodColumns(t),
    ...tournamentRuleColumns(t),
  });
  if (error) throw error;
}
export async function persistTournament(t: Tournament) {
  const { error } = await (
    await client()
  )
    .from('tournaments')
    .update({
      name: t.name,
      format: t.format,
      information: t.information,
      planned_rounds: t.plannedRounds,
      status: t.status,
      is_public: t.isPublic,
      max_players: t.maxPlayers,
      max_tables: t.maxTables,
      tracks_kills: t.tracksKills ?? true,
      tracks_first_blood: t.tracksFirstBlood ?? false,
      ...winMethodColumns(t),
      ...tournamentRuleColumns(t),
    })
    .eq('id', t.id);
  if (error) throw error;
}
export async function persistTournamentSnapshot(t: Tournament) {
  const { error } = await (
    await client()
  ).rpc('save_tournament_snapshot', {
    snapshot: t as unknown as Json,
  });
  if (error) throw error;
}
export async function insertPlayers(tournamentId: string, players: Tournament['players']) {
  if (!players.length) return;
  const { error } = await (await client()).from('players').insert(
    players.map((p) => ({
      id: p.id,
      tournament_id: tournamentId,
      name: p.name,
      is_active: p.active,
      tie_breaker: p.tieBreaker,
    })),
  );
  if (error) throw error;
}
export async function persistPlayer(player: Tournament['players'][number]) {
  const { error } = await (
    await client()
  )
    .from('players')
    .update({ name: player.name, is_active: player.active })
    .eq('id', player.id);
  if (error) throw error;
}
export async function removeRemotePlayer(id: string) {
  const { error } = await (await client()).from('players').delete().eq('id', id);
  if (error) throw error;
}
export async function insertRound(tournamentId: string, round: Tournament['rounds'][number]) {
  const db = await client();
  const { error } = await db.from('rounds').insert({
    id: round.id,
    tournament_id: tournamentId,
    number: round.number,
    status: round.status,
    seed: round.seed,
    started_at: round.startedAt ?? null,
    ended_at: round.endedAt ?? null,
  });
  if (error) throw error;
  for (const pod of round.pods) {
    const { error: podError } = await db
      .from('pods')
      .insert({ id: pod.id, round_id: round.id, number: pod.number });
    if (podError) throw podError;
    const { error: membersError } = await db
      .from('pod_players')
      .insert(pod.playerIds.map((playerId) => ({ pod_id: pod.id, player_id: playerId })));
    if (membersError) throw membersError;
  }
}
export async function persistRound(round: Tournament['rounds'][number]) {
  const { error } = await (
    await client()
  )
    .from('rounds')
    .update({
      status: round.status,
      started_at: round.startedAt ?? null,
      ended_at: round.endedAt ?? null,
    })
    .eq('id', round.id);
  if (error) throw error;
}
/**
 * `withWinMethod`: el torneo ya tiene la columna (migración aplicada). Así también se puede
 * borrar una forma de victoria guardada; sin la columna, no se envía.
 */
export async function persistPod(
  pod: Pod,
  withWinMethod = pod.results?.some((r) => r.winMethod) ?? false,
) {
  const db = await client();
  const { error } = await db
    .from('pods')
    .update({ notes: pod.notes ?? null, finished_at: pod.finishedAt ?? null })
    .eq('id', pod.id);
  if (error) throw error;
  if (pod.results?.length) {
    const { error: resultError } = await db.from('pod_results').upsert(
      pod.results.map((r) => ({
        pod_id: pod.id,
        player_id: r.playerId,
        points: r.points,
        kills: r.kills,
        first_blood: r.firstBlood ?? false,
        outcome: r.outcome ?? null,
        ...(withWinMethod ? { win_method: r.winMethod ?? null } : {}),
      })),
      { onConflict: 'pod_id,player_id' },
    );
    if (resultError) throw resultError;
  }
}
export async function persistRoundMembers(pods: Pod[]) {
  const db = await client();
  const ids = pods.map((p) => p.id);
  const { error } = await db.from('pod_players').delete().in('pod_id', ids);
  if (error) throw error;
  const assignments = pods.flatMap((pod) =>
    pod.playerIds.map((playerId) => ({ pod_id: pod.id, player_id: playerId })),
  );
  const { error: insertError } = await db.from('pod_players').insert(assignments);
  if (insertError) throw insertError;
}
export async function deleteRemoteRound(id: string) {
  const { error } = await (await client()).from('rounds').delete().eq('id', id);
  if (error) throw error;
}
export async function deleteRemoteTournament(id: string) {
  const { error } = await (await client()).rpc('delete_tournament', { tournament_id: id });
  if (error) throw error;
}
