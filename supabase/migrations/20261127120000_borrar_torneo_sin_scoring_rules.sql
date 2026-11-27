-- La tabla scoring_rules ya no se usa (la app no la lee ni la escribe) y se quitó a mano en
-- producción. delete_tournament seguía borrando de ella y fallaba con
-- `relation "public.scoring_rules" does not exist`. Esta migración deja el historial igual que
-- producción: quita la tabla (si existe) y reemplaza la función sin ella.

DROP TABLE IF EXISTS public.scoring_rules;

CREATE OR REPLACE FUNCTION public.delete_tournament(tournament_id uuid) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_tournament_owner(tournament_id) then
    raise exception 'Not authorized to delete this tournament';
  end if;

  delete from public.pod_results pr
  using public.pods po, public.rounds r
  where pr.pod_id = po.id
    and po.round_id = r.id
    and r.tournament_id = delete_tournament.tournament_id;

  delete from public.pod_players pp
  using public.pods po, public.rounds r
  where pp.pod_id = po.id
    and po.round_id = r.id
    and r.tournament_id = delete_tournament.tournament_id;

  delete from public.pods po
  using public.rounds r
  where po.round_id = r.id
    and r.tournament_id = delete_tournament.tournament_id;

  delete from public.rounds r
  where r.tournament_id = delete_tournament.tournament_id;

  delete from public.players p
  where p.tournament_id = delete_tournament.tournament_id;

  delete from public.tournaments t
  where t.id = delete_tournament.tournament_id;
end;
$$;
