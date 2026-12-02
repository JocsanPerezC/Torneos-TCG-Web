-- Actividad completa en Administración → Actividad (ver docs/decisions/0006-consola-de-administracion.md).
--
-- Hasta ahora admin_audit_log solo guardaba acciones de admins sobre cuentas o torneos ajenos.
-- Desde esta migración también registra:
--   * tournament.created: cualquier torneo nuevo.
--   * tournament.finished: un torneo pasa a 'finalizado', por su dueño o por el cierre automático
--     (sin responsable y con details.automatic = true).
--   * tournament.deleted: cualquier torneo borrado, también por su dueño. No se registran los
--     torneos que caen en cascada al eliminar una cuenta: ya queda la eliminación de la cuenta.
--   * account.created: cuenta nueva (al crearse su perfil).
--   * account.role_chosen: rol elegido al completar el registro.
--   * account.closed: el dueño elimina su cuenta. Lo escribe la Edge Function admin-users, que hay
--     que volver a desplegar.
-- Registrar nunca debe impedir la acción: si el insert falla, se avisa con un WARNING y sigue.
--
-- Depende de 20261126120000_consola_admin.sql (tabla, audit_account_label y triggers que se
-- redefinen aquí) y de 20261030120000_apodo_de_jugador.sql (columna profiles.nickname).

-- 1. Acciones admitidas ------------------------------------------------------------------------

ALTER TABLE public.admin_audit_log DROP CONSTRAINT IF EXISTS admin_audit_log_action_check;
ALTER TABLE public.admin_audit_log ADD CONSTRAINT admin_audit_log_action_check CHECK (action = ANY (ARRAY[
  'account.created', 'account.role_chosen', 'account.updated', 'account.role_changed',
  'account.deleted', 'account.closed', 'account.suspended', 'account.unsuspended',
  'tournament.created', 'tournament.finished', 'tournament.deleted'
]));

-- 2. Torneos -----------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.audit_tournament_created() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  actor uuid := coalesce(auth.uid(), new.owner_id);
begin
  begin
    insert into public.admin_audit_log
      (actor_id, actor_label, action, target_type, target_id, target_label, details)
    values (
      actor,
      coalesce(public.audit_account_label(actor), ''),
      'tournament.created',
      'tournament',
      new.id::text,
      new.name,
      jsonb_build_object(
        'ownerId', new.owner_id,
        'owner', coalesce(public.audit_account_label(new.owner_id), ''),
        'format', new.format
      )
    );
  exception when others then
    raise warning 'admin_audit_log tournament.created: %', sqlerrm;
  end;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.audit_tournament_created() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS audit_tournament_created ON public.tournaments;
CREATE TRIGGER audit_tournament_created AFTER INSERT ON public.tournaments
  FOR EACH ROW EXECUTE FUNCTION public.audit_tournament_created();

CREATE OR REPLACE FUNCTION public.audit_tournament_finished() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  actor uuid := auth.uid();
begin
  if new.status = 'finalizado' and old.status is distinct from 'finalizado' then
    begin
      insert into public.admin_audit_log
        (actor_id, actor_label, action, target_type, target_id, target_label, details)
      values (
        actor,
        coalesce(public.audit_account_label(actor), ''),
        'tournament.finished',
        'tournament',
        new.id::text,
        new.name,
        jsonb_build_object(
          'ownerId', new.owner_id,
          'owner', coalesce(public.audit_account_label(new.owner_id), ''),
          'automatic', actor is null
        )
      );
    exception when others then
      raise warning 'admin_audit_log tournament.finished: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.audit_tournament_finished() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS audit_tournament_finished ON public.tournaments;
CREATE TRIGGER audit_tournament_finished AFTER UPDATE OF status ON public.tournaments
  FOR EACH ROW EXECUTE FUNCTION public.audit_tournament_finished();

-- Antes solo registraba el borrado de un torneo ajeno por un admin; ahora registra cualquiera.
-- details.byAdmin distingue el caso anterior. El trigger audit_admin_tournament_delete se conserva.
CREATE OR REPLACE FUNCTION public.audit_admin_tournament_delete() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  actor uuid := auth.uid();
begin
  -- Cascada al eliminar la cuenta dueña: la eliminación de la cuenta ya queda registrada.
  if not exists (select 1 from public.profiles where id = old.owner_id) then
    return old;
  end if;
  begin
    insert into public.admin_audit_log
      (actor_id, actor_label, action, target_type, target_id, target_label, details)
    values (
      actor,
      coalesce(public.audit_account_label(actor), ''),
      'tournament.deleted',
      'tournament',
      old.id::text,
      old.name,
      jsonb_build_object(
        'ownerId', old.owner_id,
        'owner', coalesce(public.audit_account_label(old.owner_id), ''),
        'status', old.status,
        'byAdmin', actor is not null and actor <> old.owner_id
      )
    );
  exception when others then
    raise warning 'admin_audit_log tournament.deleted: %', sqlerrm;
  end;
  return old;
end;
$$;
REVOKE ALL ON FUNCTION public.audit_admin_tournament_delete() FROM PUBLIC, anon, authenticated;

-- 3. Cuentas -----------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.audit_account_created() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  label text := coalesce(nullif(new.nickname, ''), new.display_name, '');
begin
  begin
    insert into public.admin_audit_log
      (actor_id, actor_label, action, target_type, target_id, target_label, details)
    values (
      new.id,
      label,
      'account.created',
      'account',
      new.id::text,
      label,
      jsonb_build_object('provider', new.auth_provider)
    );
  exception when others then
    raise warning 'admin_audit_log account.created: %', sqlerrm;
  end;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.audit_account_created() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS audit_account_created ON public.profiles;
CREATE TRIGGER audit_account_created AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_account_created();

-- Versión anterior en 20261126120000_consola_admin.sql: conserva el registro del cambio de rol
-- hecho por otra cuenta y agrega el rol que cada cuenta elige al completar su registro
-- (complete_signup_role y complete_google_signup_role bloquean el rol con role_locked).
CREATE OR REPLACE FUNCTION public.audit_profile_role_change() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  actor uuid := auth.uid();
begin
  if actor is not null and actor = new.id and not old.role_locked and new.role_locked then
    begin
      insert into public.admin_audit_log
        (actor_id, actor_label, action, target_type, target_id, target_label, details)
      values (
        actor,
        coalesce(nullif(new.nickname, ''), new.display_name, ''),
        'account.role_chosen',
        'account',
        new.id::text,
        coalesce(nullif(new.nickname, ''), new.display_name, ''),
        jsonb_build_object('role', new.role)
      );
    exception when others then
      raise warning 'admin_audit_log account.role_chosen: %', sqlerrm;
    end;
  elsif new.role is distinct from old.role and actor is not null and actor <> new.id then
    insert into public.admin_audit_log
      (actor_id, actor_label, action, target_type, target_id, target_label, details)
    values (
      actor,
      coalesce(public.audit_account_label(actor), ''),
      'account.role_changed',
      'account',
      new.id::text,
      coalesce(nullif(new.nickname, ''), new.display_name, ''),
      jsonb_build_object('from', old.role, 'to', new.role)
    );
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.audit_profile_role_change() FROM PUBLIC, anon, authenticated;
