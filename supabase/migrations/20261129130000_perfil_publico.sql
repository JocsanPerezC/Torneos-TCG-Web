-- Perfil público del jugador (/u/:apodo), fase 1 (ver docs/decisions/0007-perfil-publico.md).
--
-- 1) Cada cuenta decide si su perfil es público. Por defecto es privado: nadie queda expuesto
--    sin elegirlo. La fase 2 (amigos) agregará 'friends' a la restricción.
-- 2) get_public_profile(apodo) devuelve, solo si el perfil es público y la cuenta es de jugador,
--    lo mismo que "Mis estadísticas" pero contando únicamente torneos públicos: historial por
--    torneo (con el mazo de cada inscripción), forma reciente, tiempos y formas de victoria.
--    Nunca devuelve el correo, el nombre real ni datos de cuentas: solo apodo, avatar y fecha
--    de alta. Los cálculos replican get_my_player_tournament_results, get_my_recent_results,
--    get_my_player_win_times y get_my_player_win_methods; si cambian, hay que cambiar ambos.
-- No depende de otras migraciones posteriores al 2026-10-29 salvo forma_de_victoria
-- (20261128120000) y mazo_por_torneo (20261102170000).

ALTER TABLE public.profiles
  ADD COLUMN profile_visibility text DEFAULT 'private' NOT NULL;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_profile_visibility_check
  CHECK (profile_visibility = ANY (ARRAY['private'::text, 'public'::text]));

-- Cada cuenta cambia su visibilidad desde Perfil (la política "profile own" limita a la propia fila).
GRANT UPDATE (profile_visibility) ON TABLE public.profiles TO authenticated;

CREATE FUNCTION public.get_public_profile(p_nickname text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  with target as (
    select profile.id, profile.nickname, profile.avatar_url, profile.created_at
    from public.profiles profile
    where lower(profile.nickname) = lower(trim(p_nickname))
      and profile.role::text = 'player'
      and profile.profile_visibility = 'public'
  ),
  -- Solo inscripciones en torneos públicos.
  linked_entries as (
    select player.id as player_id, player.tournament_id, player.deck_name, player.deck_url,
      player.deck_commander, player.deck_commander_image, player.deck_colors
    from public.players player
    join target on target.id = player.profile_id
    join public.tournaments tournament on tournament.id = player.tournament_id
    where tournament.is_public
  ),
  linked_tournaments as (select distinct tournament_id from linked_entries),
  complete_pods as (
    select pod.id as pod_id
    from public.pods pod
    join public.rounds round on round.id = pod.round_id
    join linked_tournaments linked on linked.tournament_id = round.tournament_id
    where (select count(*) from public.pod_players seat where seat.pod_id = pod.id)
      = (select count(*) from public.pod_results result where result.pod_id = pod.id and result.outcome is not null)
  ),
  all_totals as (
    select p.tournament_id, p.id as player_id,
      count(pr.pod_id)::integer as rounds_played,
      count(*) filter (where pr.outcome = 'win' and cp.pod_id is not null)::integer as wins,
      count(*) filter (where pr.outcome = 'loss' and cp.pod_id is not null)::integer as losses,
      count(*) filter (where pr.outcome = 'draw' and cp.pod_id is not null)::integer as draws,
      coalesce(sum(pr.points), 0)::integer as points,
      coalesce(sum(case when tournament.tracks_kills then pr.kills else 0 end), 0)::integer as kills
    from public.players p
    join linked_tournaments linked on linked.tournament_id = p.tournament_id
    join public.tournaments tournament on tournament.id = p.tournament_id
    left join public.pod_results pr on pr.player_id = p.id
    left join complete_pods cp on cp.pod_id = pr.pod_id
    group by p.tournament_id, p.id, tournament.tracks_kills
  ),
  opponent_strength as (
    select own.tournament_id, own.player_id, coalesce(avg(opponent.points), 0) as value
    from all_totals own
    left join public.pod_results own_result on own_result.player_id = own.player_id
    left join public.pod_results opponent_result on opponent_result.pod_id = own_result.pod_id and opponent_result.player_id <> own.player_id
    left join all_totals opponent on opponent.tournament_id = own.tournament_id and opponent.player_id = opponent_result.player_id
    group by own.tournament_id, own.player_id
  ),
  ranks as (
    select totals.tournament_id, totals.player_id,
      (rank() over (partition by totals.tournament_id order by totals.points desc, totals.wins desc, totals.draws desc, totals.losses asc,
        case when totals.wins + totals.losses + totals.draws > 0 then (totals.wins + totals.draws * 0.5) / (totals.wins + totals.losses + totals.draws) else 0 end desc,
        totals.kills desc, strength.value desc))::integer as position,
      (count(*) over (partition by totals.tournament_id))::integer as player_count
    from all_totals totals
    join opponent_strength strength on strength.tournament_id = totals.tournament_id and strength.player_id = totals.player_id
  ),
  history as (
    select tournament.id, tournament.name, tournament.format, tournament.public_slug, tournament.created_at,
      standing.player_count, standing.position,
      (tournament.status = 'finalizado' or (select count(*) from public.rounds round where round.tournament_id = tournament.id and round.status = 'completada') >= tournament.planned_rounds) as is_final,
      totals.rounds_played, totals.wins, totals.losses, totals.draws, totals.points, totals.kills,
      entry.deck_name, entry.deck_url, entry.deck_commander, entry.deck_commander_image, entry.deck_colors
    from linked_entries entry
    join public.tournaments tournament on tournament.id = entry.tournament_id
    join all_totals totals on totals.tournament_id = entry.tournament_id and totals.player_id = entry.player_id
    join ranks standing on standing.tournament_id = entry.tournament_id and standing.player_id = entry.player_id
  ),
  recent as (
    select tournament.name as tournament_name, round.number as round_number, result.outcome::text as outcome,
      result.points, case when tournament.tracks_kills then result.kills else 0 end as kills,
      coalesce(round.ended_at, round.started_at, tournament.created_at) as played_at
    from linked_entries entry
    join public.pod_results result on result.player_id = entry.player_id
    join public.pods pod on pod.id = result.pod_id
    join public.rounds round on round.id = pod.round_id
    join public.tournaments tournament on tournament.id = round.tournament_id
    where result.outcome is not null
    order by played_at desc, round.number desc
    limit 5
  ),
  won_tables as (
    select result.win_method, tournament.tracks_win_method, tournament.win_methods,
      table_round.status as round_status,
      case
        when table_pod.finished_at is not null
          and table_round.started_at is not null
          and table_pod.finished_at >= table_round.started_at
        then extract(epoch from (table_pod.finished_at - table_round.started_at))
      end as seconds,
      (select count(*) from public.pod_players seat where seat.pod_id = table_pod.id)
        = (select count(*) from public.pod_results other where other.pod_id = table_pod.id and other.outcome is not null)
        as complete
    from linked_entries entry
    join public.pod_results result on result.player_id = entry.player_id and result.outcome = 'win'
    join public.pods table_pod on table_pod.id = result.pod_id
    join public.rounds table_round on table_round.id = table_pod.round_id
    join public.tournaments tournament on tournament.id = table_round.tournament_id
  ),
  method_counts as (
    select win_method, count(*)::integer as wins, round(avg(seconds))::integer as average_seconds
    from won_tables
    where tracks_win_method
      and win_method is not null
      and win_method = any (win_methods)
      and round_status = 'completada'
    group by win_method
  )
  select jsonb_build_object(
    'nickname', target.nickname,
    'avatarUrl', target.avatar_url,
    'memberSince', target.created_at,
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', h.id, 'name', h.name, 'format', h.format, 'publicSlug', h.public_slug,
        'createdAt', h.created_at, 'playerCount', h.player_count, 'position', h.position,
        'isFinal', h.is_final, 'roundsPlayed', h.rounds_played, 'wins', h.wins,
        'losses', h.losses, 'draws', h.draws, 'points', h.points, 'kills', h.kills,
        'deck', case when h.deck_name is null then null else jsonb_build_object(
          'name', h.deck_name, 'url', h.deck_url, 'commander', h.deck_commander,
          'commanderImage', h.deck_commander_image, 'colors', h.deck_colors
        ) end
      ) order by h.created_at desc)
      from history h
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(jsonb_build_object(
        'tournamentName', r.tournament_name, 'roundNumber', r.round_number,
        'outcome', r.outcome, 'points', r.points, 'kills', r.kills
      ) order by r.played_at desc, r.round_number desc)
      from recent r
    ), '[]'::jsonb),
    'winTimes', (
      select jsonb_build_object(
        'timedWins', count(*),
        'averageSeconds', round(avg(w.seconds)),
        'fastestSeconds', round(min(w.seconds))
      )
      from won_tables w
      where w.complete and w.seconds is not null
    ),
    'winMethods', coalesce((
      select jsonb_agg(jsonb_build_object(
        'method', m.win_method, 'wins', m.wins, 'averageSeconds', m.average_seconds
      ))
      from method_counts m
    ), '[]'::jsonb)
  )
  from target;
$$;

REVOKE ALL ON FUNCTION public.get_public_profile(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_profile(text) TO anon, authenticated, service_role;
