-- Consola de administración: auditoría de acciones administrativas, suspensión de cuentas,
-- intentos de inicio de sesión fallidos, estadísticas de accesos y protección entre
-- superadministradores.
--
-- Orden de despliegue: aplicar esta migración, luego desplegar la Edge Function admin-users
-- y por último el frontend (la consola ya lee las columnas y funciones nuevas).

-- 1. Suspensión de cuentas -------------------------------------------------------------------
-- La suspensión real la hace Supabase Auth (ban_duration desde la Edge Function): impide
-- iniciar sesión y renovar la sesión. Estas columnas solo la muestran en la consola. Las cuentas
-- no pueden escribirlas: authenticated solo tiene UPDATE sobre display_name, avatar_url y
-- nickname (ver 20261102180000_permisos_de_perfil.sql).

ALTER TABLE public.profiles
  ADD COLUMN suspended_at timestamp with time zone,
  ADD COLUMN suspended_reason text,
  ADD CONSTRAINT profiles_suspended_reason_length CHECK (char_length(suspended_reason) <= 200);

-- 2. Registro de auditoría -------------------------------------------------------------------
-- Solo lo escriben la Edge Function (service_role) y los triggers de abajo; los admins lo leen.

CREATE TABLE public.admin_audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_label text DEFAULT ''::text NOT NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  target_label text DEFAULT ''::text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb NOT NULL,
  CONSTRAINT admin_audit_log_action_check CHECK (action = ANY (ARRAY[
    'account.updated', 'account.role_changed', 'account.deleted',
    'account.suspended', 'account.unsuspended', 'tournament.deleted'
  ])),
  CONSTRAINT admin_audit_log_target_type_check CHECK (target_type = ANY (ARRAY['account', 'tournament']))
);

CREATE INDEX admin_audit_log_created_at_idx ON public.admin_audit_log (created_at DESC);
CREATE INDEX admin_audit_log_target_idx ON public.admin_audit_log (target_type, target_id);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read audit log" ON public.admin_audit_log
  FOR SELECT TO authenticated USING (public.is_admin());

REVOKE ALL ON TABLE public.admin_audit_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.admin_audit_log TO authenticated;
GRANT ALL ON TABLE public.admin_audit_log TO service_role;

-- Nombre visible de una cuenta para el registro (apodo o, si no tiene, su nombre).
CREATE FUNCTION public.audit_account_label(account uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(nullif(nickname, ''), display_name, '')
  from public.profiles
  where id = account;
$$;
REVOKE ALL ON FUNCTION public.audit_account_label(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.audit_account_label(uuid) TO service_role;

-- Un admin borra un torneo que no es suyo (delete_tournament con su sesión).
CREATE FUNCTION public.audit_admin_tournament_delete() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  actor uuid := auth.uid();
begin
  if actor is not null and actor <> old.owner_id and public.is_admin() then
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
        'status', old.status
      )
    );
  end if;
  return old;
end;
$$;
REVOKE ALL ON FUNCTION public.audit_admin_tournament_delete() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER audit_admin_tournament_delete AFTER DELETE ON public.tournaments
  FOR EACH ROW EXECUTE FUNCTION public.audit_admin_tournament_delete();

-- Cambio de rol hecho con la sesión de otra cuenta (set_profile_role). La Edge Function usa
-- service_role, sin auth.uid(), y registra sus propios cambios.
CREATE FUNCTION public.audit_profile_role_change() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  actor uuid := auth.uid();
begin
  if new.role is distinct from old.role and actor is not null and actor <> new.id then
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

CREATE TRIGGER audit_profile_role_change AFTER UPDATE OF role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_profile_role_change();

-- 3. Protección entre superadministradores ----------------------------------------------------
-- Un superadministrador ya no puede cambiar el rol de otro; eso solo se hace desde la base.
-- La Edge Function aplica la misma regla a editar, suspender y eliminar.

CREATE OR REPLACE FUNCTION public.set_profile_role(target_profile_id uuid, next_role public.app_role) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.is_super_admin() then
    raise exception 'Only a super administrator can change roles';
  end if;

  if next_role::text = 'super_admin' then
    raise exception 'The super_admin role can only be assigned from the database';
  end if;

  if target_profile_id = auth.uid() then
    raise exception 'A super administrator cannot change their own role';
  end if;

  if exists (
    select 1 from public.profiles where id = target_profile_id and role::text = 'super_admin'
  ) then
    raise exception 'Another super administrator can only be changed from the database';
  end if;

  update public.profiles set role = next_role where id = target_profile_id;
  if not found then raise exception 'Profile not found'; end if;
end;
$$;

-- 4. Intentos de inicio de sesión fallidos ----------------------------------------------------
-- Los registra la Edge Function (acción log-login-failure, sin sesión), con límite por correo
-- y por IP. Es informativo: no bloquea cuentas. Se guardan 90 días.

CREATE TABLE public.failed_login_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  attempted_at timestamp with time zone DEFAULT now() NOT NULL,
  account_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  email_hash text NOT NULL,
  email_masked text NOT NULL,
  ip_address text,
  country text NOT NULL,
  city text NOT NULL,
  browser text NOT NULL,
  operating_system text NOT NULL,
  device_type text NOT NULL
);

CREATE INDEX failed_login_attempts_attempted_at_idx ON public.failed_login_attempts (attempted_at DESC);
CREATE INDEX failed_login_attempts_email_idx ON public.failed_login_attempts (email_hash, attempted_at);
CREATE INDEX failed_login_attempts_ip_idx ON public.failed_login_attempts (ip_address, attempted_at);
CREATE INDEX failed_login_attempts_account_idx ON public.failed_login_attempts (account_id, attempted_at DESC);

ALTER TABLE public.failed_login_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.failed_login_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.failed_login_attempts TO service_role;

-- Cuenta a la que corresponde un correo. Solo la usa la Edge Function, que siempre responde
-- igual exista o no la cuenta, así que no permite averiguar qué correos están registrados.
CREATE FUNCTION public.account_id_for_email(candidate_email text) RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'auth', 'public'
    AS $$
  select id from auth.users where lower(email) = lower(trim(candidate_email)) limit 1;
$$;
REVOKE ALL ON FUNCTION public.account_id_for_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.account_id_for_email(text) TO service_role;

-- IP enmascarada, igual que la que muestra la Edge Function.
CREATE FUNCTION public.masked_ip(ip text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
  select case
    when ip is null or ip = '' then null
    when ip ~ '^\d+\.\d+\.\d+\.\d+$' then split_part(ip, '.', 1) || '.' || split_part(ip, '.', 2) || '.xxx.xxx'
    else split_part(ip, ':', 1) || ':' || split_part(ip, ':', 2) || ':xxxx:xxxx'
  end;
$$;

-- Intentos fallidos recientes, en general o de una cuenta. Solo superadministración.
CREATE FUNCTION public.admin_failed_logins(p_account uuid DEFAULT NULL, p_limit integer DEFAULT 50)
    RETURNS TABLE (
      attempted_at timestamp with time zone,
      account_id uuid,
      email_masked text,
      ip_masked text,
      country text,
      city text,
      browser text,
      operating_system text,
      device_type text
    )
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
#variable_conflict use_column
begin
  if not public.is_super_admin() then
    raise exception 'Only a super administrator can read failed sign-in attempts';
  end if;
  return query
    select f.attempted_at, f.account_id, f.email_masked, public.masked_ip(f.ip_address),
           f.country, f.city, f.browser, f.operating_system, f.device_type
    from public.failed_login_attempts f
    where p_account is null or f.account_id = p_account
    order by f.attempted_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end;
$$;
REVOKE ALL ON FUNCTION public.admin_failed_logins(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_failed_logins(uuid, integer) TO authenticated, service_role;

-- 5. Estadísticas de accesos -----------------------------------------------------------------
-- Accesos exitosos y fallidos agregados de los últimos p_days días (1 a 365), por día (UTC),
-- país, navegador y dispositivo. Solo superadministración.

CREATE FUNCTION public.admin_access_stats(p_days integer DEFAULT 30) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  since timestamp with time zone :=
    date_trunc('day', now()) - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365) - 1);
begin
  if not public.is_super_admin() then
    raise exception 'Only a super administrator can read access statistics';
  end if;

  return jsonb_build_object(
    'since', since,
    'total', (select count(*) from public.login_accesses where accessed_at >= since),
    'accounts', (select count(distinct account_id) from public.login_accesses where accessed_at >= since),
    'failed', (select count(*) from public.failed_login_attempts where attempted_at >= since),
    'byDay', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'count', total) order by day)
      from (
        select date_trunc('day', accessed_at)::date as day, count(*) as total
        from public.login_accesses where accessed_at >= since group by 1
      ) t
    ), '[]'::jsonb),
    'failedByDay', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'count', total) order by day)
      from (
        select date_trunc('day', attempted_at)::date as day, count(*) as total
        from public.failed_login_attempts where attempted_at >= since group by 1
      ) t
    ), '[]'::jsonb),
    'byCountry', coalesce((
      select jsonb_agg(jsonb_build_object('label', label, 'count', total) order by total desc)
      from (
        select country as label, count(*) as total
        from public.login_accesses where accessed_at >= since
        group by 1 order by 2 desc limit 8
      ) t
    ), '[]'::jsonb),
    'byBrowser', coalesce((
      select jsonb_agg(jsonb_build_object('label', label, 'count', total) order by total desc)
      from (
        select browser as label, count(*) as total
        from public.login_accesses where accessed_at >= since
        group by 1 order by 2 desc limit 8
      ) t
    ), '[]'::jsonb),
    'byDevice', coalesce((
      select jsonb_agg(jsonb_build_object('label', label, 'count', total) order by total desc)
      from (
        select device_type as label, count(*) as total
        from public.login_accesses where accessed_at >= since
        group by 1 order by 2 desc limit 8
      ) t
    ), '[]'::jsonb)
  );
end;
$$;
REVOKE ALL ON FUNCTION public.admin_access_stats(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_access_stats(integer) TO authenticated, service_role;
