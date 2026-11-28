-- "Tu forma de ganar" en /estadisticas: victorias del jugador por forma de victoria, con el
-- tiempo promedio de las que tienen tiempo de mesa. Requiere 20261128120000_forma_de_victoria.sql.
-- Solo cuentan los torneos que siguen registrando la forma y las formas que siguen habilitadas.

CREATE FUNCTION public.get_my_player_win_methods() RETURNS TABLE(
    win_method text,
    wins integer,
    average_win_seconds integer
)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
#variable_conflict use_column
begin
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role::text = 'player'
  ) then
    raise exception 'Only player accounts can view player statistics';
  end if;

  return query
    select
      result.win_method,
      count(*)::integer,
      round(avg(
        case
          when table_pod.finished_at is not null
            and table_round.started_at is not null
            and table_pod.finished_at >= table_round.started_at
          then extract(epoch from (table_pod.finished_at - table_round.started_at))
        end
      ))::integer
    from public.players player
    join public.tournaments tournament on tournament.id = player.tournament_id
    join public.pod_results result
      on result.player_id = player.id and result.outcome = 'win'
    join public.pods table_pod on table_pod.id = result.pod_id
    join public.rounds table_round on table_round.id = table_pod.round_id
    where player.profile_id = auth.uid()
      and tournament.tracks_win_method
      and result.win_method is not null
      and result.win_method = any (tournament.win_methods)
      and table_round.status = 'completada'
    group by result.win_method;
end;
$$;

REVOKE ALL ON FUNCTION public.get_my_player_win_methods() FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_my_player_win_methods() TO authenticated, service_role;
