import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const unavailableLocation = 'Ubicación no disponible';

type AssignableRole = 'player' | 'organizer' | 'admin';
type LoginAccessRow = {
  account_id: string;
  accessed_at: string;
  ip_address: string | null;
  country: string;
  city: string;
  browser: string;
  operating_system: string;
  device_type: string;
};
type LoginAccess = {
  accessedAt: string;
  location: string;
  browser: string;
  operatingSystem: string;
  deviceType: string;
  maskedIp: string;
};

const validRole = (value: unknown): value is AssignableRole =>
  value === 'player' || value === 'organizer' || value === 'admin';
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

function clientIp(headers: Headers) {
  return (
    headers.get('cf-connecting-ip') ??
    headers.get('x-real-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    null
  );
}

function isPrivateIp(ip: string) {
  return (
    ip === '::1' ||
    ip.startsWith('10.') ||
    ip.startsWith('127.') ||
    ip.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    ip.startsWith('fc') ||
    ip.startsWith('fd')
  );
}

async function approximateLocation(ip: string | null) {
  if (!ip || isPrivateIp(ip)) return { country: unavailableLocation, city: unavailableLocation };
  try {
    const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(2_500),
    });
    const data = (await response.json()) as {
      success?: boolean;
      city?: string;
      country_code?: string;
    };
    if (!response.ok || !data.success || !text(data.city) || !text(data.country_code))
      throw new Error();
    return { country: text(data.country_code), city: text(data.city) };
  } catch {
    return { country: unavailableLocation, city: unavailableLocation };
  }
}

function userAgentDetails(userAgent: string | null) {
  const value = userAgent ?? '';
  const browser = /Edg\//.test(value)
    ? 'Microsoft Edge'
    : /OPR\//.test(value)
      ? 'Opera'
      : /Firefox\//.test(value)
        ? 'Firefox'
        : /Chrome\//.test(value)
          ? 'Chrome'
          : /Safari\//.test(value)
            ? 'Safari'
            : 'Navegador no disponible';
  const operatingSystem = /Windows NT/.test(value)
    ? 'Windows'
    : /Android/.test(value)
      ? 'Android'
      : /iPhone|iPad|iPod/.test(value)
        ? 'iOS'
        : /Mac OS X/.test(value)
          ? 'macOS'
          : /Linux/.test(value)
            ? 'Linux'
            : 'Sistema operativo no disponible';
  const deviceType = /iPad|Tablet/.test(value)
    ? 'Tableta'
    : /Mobi|Android/.test(value)
      ? 'Móvil'
      : value
        ? 'Escritorio'
        : 'Dispositivo no disponible';
  return { browser, operatingSystem, deviceType };
}

function maskedIp(ip: string | null) {
  if (!ip) return 'IP no disponible';
  const ipv4 = ip.split('.');
  if (ipv4.length === 4) return `${ipv4[0]}.${ipv4[1]}.xxx.xxx`;
  const ipv6 = ip.split(':').filter(Boolean);
  return ipv6.length ? `${ipv6.slice(0, 2).join(':')}:xxxx:xxxx` : 'IP no disponible';
}

const json = (payload: unknown) =>
  Response.json(payload, { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** "ana@correo.com" -> "an***@correo.com": suficiente para reconocerlo, sin guardarlo entero. */
function maskEmail(email: string) {
  const [local, domain = ''] = email.split('@');
  return `${local.slice(0, 2)}***@${domain}`;
}

// Límites del registro de intentos fallidos por hora. El de IP es alto a propósito: muchas
// personas pueden compartir la misma red (un Wi-Fi público comparte IP). Pasado el límite
// el intento no se registra; el inicio de sesión nunca se bloquea por esto.
const FAILED_PER_EMAIL_PER_HOUR = 10;
const FAILED_PER_IP_PER_HOUR = 100;
const FAILED_RETENTION_DAYS = 90;

type AuditEntry = {
  action:
    | 'account.updated'
    | 'account.role_changed'
    | 'account.deleted'
    | 'account.suspended'
    | 'account.unsuspended';
  targetId: string;
  targetLabel: string;
  details?: Record<string, unknown>;
};

function serializeLoginAccess(access: LoginAccessRow): LoginAccess {
  const location =
    access.city === unavailableLocation || access.country === unavailableLocation
      ? unavailableLocation
      : `${access.city}, ${access.country}`;
  return {
    accessedAt: access.accessed_at,
    location,
    browser: access.browser,
    operatingSystem: access.operating_system,
    deviceType: access.device_type,
    maskedIp: maskedIp(access.ip_address),
  };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(url, serviceKey);
    const body = (await request.json()) as Record<string, unknown>;
    const action = body.action;

    // Sin sesión: la pantalla de login avisa de un intento fallido. Siempre responde igual,
    // exista o no la cuenta, para no revelar qué correos están registrados.
    if (action === 'log-login-failure') {
      const email = text(body.email).toLowerCase();
      if (!email.includes('@') || email.length > 320) return json({ ok: true });
      const ip = clientIp(request.headers);
      const emailHash = await sha256(email);
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const [byEmail, byIp] = await Promise.all([
        adminClient
          .from('failed_login_attempts')
          .select('id', { count: 'exact', head: true })
          .eq('email_hash', emailHash)
          .gte('attempted_at', hourAgo),
        ip
          ? adminClient
              .from('failed_login_attempts')
              .select('id', { count: 'exact', head: true })
              .eq('ip_address', ip)
              .gte('attempted_at', hourAgo)
          : Promise.resolve({ count: 0, error: null }),
      ]);
      if (byEmail.error) throw byEmail.error;
      if (byIp.error) throw byIp.error;
      if ((byEmail.count ?? 0) >= FAILED_PER_EMAIL_PER_HOUR) return json({ ok: true });
      if ((byIp.count ?? 0) >= FAILED_PER_IP_PER_HOUR) return json({ ok: true });

      const [{ data: accountId }, location] = await Promise.all([
        adminClient.rpc('account_id_for_email', { candidate_email: email }),
        approximateLocation(ip),
      ]);
      const device = userAgentDetails(request.headers.get('user-agent'));
      const { error } = await adminClient.from('failed_login_attempts').insert({
        account_id: accountId ?? null,
        email_hash: emailHash,
        email_masked: maskEmail(email),
        ip_address: ip,
        country: location.country,
        city: location.city,
        browser: device.browser,
        operating_system: device.operatingSystem,
        device_type: device.deviceType,
      });
      if (error) throw error;
      await adminClient
        .from('failed_login_attempts')
        .delete()
        .lt(
          'attempted_at',
          new Date(Date.now() - FAILED_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString(),
        );
      return json({ ok: true });
    }

    const authorization = request.headers.get('Authorization');
    if (!authorization) throw new Error('No autorizado');

    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const {
      data: { user: caller },
      error: callerError,
    } = await callerClient.auth.getUser();
    if (callerError || !caller) throw new Error('No autorizado');

    if (action === 'log-login') {
      const ip = clientIp(request.headers);
      const [location, device] = await Promise.all([
        approximateLocation(ip),
        Promise.resolve(userAgentDetails(request.headers.get('user-agent'))),
      ]);
      const { error } = await adminClient.from('login_accesses').insert({
        account_id: caller.id,
        ip_address: ip,
        country: location.country,
        city: location.city,
        browser: device.browser,
        operating_system: device.operatingSystem,
        device_type: device.deviceType,
      });
      if (error) throw error;
      return Response.json(
        { ok: true },
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (action === 'delete-self') {
      if (text(body.confirmation) !== 'ELIMINAR')
        throw new Error('Escribe ELIMINAR para confirmar la eliminación de tu cuenta');

      const { count: ownedTournaments, error: tournamentsError } = await adminClient
        .from('tournaments')
        .select('id', { count: 'exact', head: true })
        .eq('owner_id', caller.id);
      if (tournamentsError) throw tournamentsError;
      if ((ownedTournaments ?? 0) > 0)
        throw new Error(
          'No puedes eliminar tu cuenta mientras tengas torneos. Elimínalos antes de continuar; la transferencia aún no está disponible.',
        );

      const avatarBucket = adminClient.storage.from('profile-avatars');
      const { data: avatarFiles, error: avatarListError } = await avatarBucket.list(caller.id);
      if (avatarListError) throw avatarListError;
      if (avatarFiles?.length) {
        const { error: avatarRemoveError } = await avatarBucket.remove(
          avatarFiles.map((file) => `${caller.id}/${file.name}`),
        );
        if (avatarRemoveError) throw avatarRemoveError;
      }

      const { error: unlinkPlayersError } = await adminClient
        .from('players')
        .update({ profile_id: null, avatar_url: null })
        .eq('profile_id', caller.id);
      if (unlinkPlayersError) throw unlinkPlayersError;

      // Nombre visible antes de borrar el perfil, para el registro de Actividad.
      const { data: closingProfile } = await adminClient
        .from('profiles')
        .select('display_name, nickname')
        .eq('id', caller.id)
        .maybeSingle();
      const closingLabel = closingProfile?.nickname || closingProfile?.display_name || '';

      const { error } = await adminClient.auth.admin.deleteUser(caller.id);
      if (error) throw error;

      // Registro de auditoría (migración 20261201120000): la cuenta ya no existe, así que va sin
      // actor_id. Si falla, la cuenta ya se eliminó; se informa en los logs.
      const { error: auditError } = await adminClient.from('admin_audit_log').insert({
        actor_id: null,
        actor_label: closingLabel,
        action: 'account.closed',
        target_type: 'account',
        target_id: caller.id,
        target_label: closingLabel,
        details: {},
      });
      if (auditError) console.error('admin_audit_log', auditError.message);
      return Response.json(
        { ok: true },
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { data: callerProfile, error: profileError } = await adminClient
      .from('profiles')
      .select('role, display_name, nickname')
      .eq('id', caller.id)
      .single();
    if (profileError || callerProfile.role !== 'super_admin')
      throw new Error('Solo un super administrador puede gestionar cuentas');
    const callerLabel = callerProfile.nickname || callerProfile.display_name || '';

    // Registro de auditoría: si falla, la acción ya se hizo; se informa en los logs.
    const audit = async (entry: AuditEntry) => {
      const { error } = await adminClient.from('admin_audit_log').insert({
        actor_id: caller.id,
        actor_label: callerLabel,
        action: entry.action,
        target_type: 'account',
        target_id: entry.targetId,
        target_label: entry.targetLabel,
        details: entry.details ?? {},
      });
      if (error) console.error('admin_audit_log', error.message);
    };

    /** Cuenta sobre la que se actúa; otro superadministrador solo se cambia desde la base. */
    const loadTarget = async (targetId: string) => {
      if (!targetId) throw new Error('Cuenta inválida');
      if (targetId === caller.id)
        throw new Error('No puedes modificar tu propia cuenta desde este panel');
      const { data, error } = await adminClient
        .from('profiles')
        .select('role, display_name, nickname, suspended_at')
        .eq('id', targetId)
        .single();
      if (error || !data) throw new Error('Cuenta no encontrada');
      if (data.role === 'super_admin')
        throw new Error('Otro superadministrador solo se puede modificar desde la base de datos');
      return { ...data, label: data.nickname || data.display_name || '' };
    };

    if (action === 'list') {
      const { data, error } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (error) throw error;
      const ids = data.users.map((user) => user.id);
      const { data: profiles, error: profilesError } = await adminClient
        .from('profiles')
        .select('id, display_name, nickname, avatar_url, role, created_at, suspended_at')
        .in('id', ids);
      if (profilesError) throw profilesError;
      const { data: accessRows, error: accessError } = ids.length
        ? await adminClient
            .from('latest_login_accesses')
            .select(
              'account_id, accessed_at, ip_address, country, city, browser, operating_system, device_type',
            )
            .in('account_id', ids)
        : { data: [], error: null };
      if (accessError) throw accessError;
      const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
      const latestAccessByAccount = new Map<string, LoginAccess>();
      for (const access of (accessRows ?? []) as LoginAccessRow[]) {
        if (!latestAccessByAccount.has(access.account_id))
          latestAccessByAccount.set(access.account_id, serializeLoginAccess(access));
      }
      return Response.json(
        {
          users: data.users.map((user) => {
            const profile = profileById.get(user.id);
            return {
              id: user.id,
              email: user.email ?? '',
              displayName: profile?.display_name ?? '',
              nickname: profile?.nickname ?? '',
              avatarUrl: profile?.avatar_url ?? null,
              role: profile?.role ?? 'organizer',
              createdAt: profile?.created_at ?? user.created_at,
              suspendedAt: profile?.suspended_at ?? null,
              lastAccess: latestAccessByAccount.get(user.id) ?? null,
            };
          }),
        },
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const id = text(body.id);
    if (action === 'history') {
      if (!id) throw new Error('Cuenta inválida');
      const { data, error } = await adminClient
        .from('login_accesses')
        .select(
          'account_id, accessed_at, ip_address, country, city, browser, operating_system, device_type',
        )
        .eq('account_id', id)
        .order('accessed_at', { ascending: false });
      if (error) throw error;
      return Response.json(
        { accesses: ((data ?? []) as LoginAccessRow[]).map(serializeLoginAccess) },
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const displayName = text(body.displayName);
    const email = text(body.email);
    const password = text(body.password);
    const role = body.role;

    if (action === 'create') {
      if (!displayName || !email || password.length < 8 || !validRole(role))
        throw new Error(
          'Nombre, correo, contraseña de al menos 8 caracteres y rol válido son obligatorios',
        );
      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: displayName },
      });
      if (error || !data.user) throw error ?? new Error('No se pudo crear la cuenta');
      const { error: updateError } = await adminClient
        .from('profiles')
        // role_locked: el rol lo eligió el superadministrador. Sin esto, la cuenta nueva debía
        // "completar el perfil" al entrar y podía cambiarse el rol (un admin quedaba degradado).
        .update({ display_name: displayName, role, role_locked: true })
        .eq('id', data.user.id);
      if (updateError) throw updateError;
      // El trigger de la migración 20261201120000 registra 'account.created' como si la cuenta
      // se hubiera creado sola: aquí la creó un superadministrador.
      const { error: auditError } = await adminClient
        .from('admin_audit_log')
        .update({
          actor_id: caller.id,
          actor_label: callerLabel,
          target_label: displayName,
          details: { provider: 'email', byAdmin: true, role },
        })
        .eq('action', 'account.created')
        .eq('target_id', data.user.id);
      if (auditError) console.error('admin_audit_log', auditError.message);
      return Response.json(
        { ok: true },
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (action === 'update') {
      if (!id || !displayName || !email || !validRole(role))
        throw new Error('Datos de cuenta inválidos');
      const target = await loadTarget(id);
      const { data: authTarget } = await adminClient.auth.admin.getUserById(id);
      if (password && password.length < 8)
        throw new Error('La contraseña debe tener al menos 8 caracteres');

      // Apodo: mismas reglas que el perfil (2 a 24 caracteres, único sin distinguir mayúsculas).
      const nickname = text(body.nickname).replace(/\s+/g, ' ');
      if (nickname.length < 2 || nickname.length > 24)
        throw new Error('El apodo debe tener entre 2 y 24 caracteres');
      const { count: nicknameTaken, error: nicknameError } = await adminClient
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        // ilike sin comodines: se escapan \, % y _ para comparar el texto tal cual.
        .ilike(
          'nickname',
          nickname.replace(/[\\%_]/g, (match) => `\\${match}`),
        )
        .neq('id', id);
      if (nicknameError) throw nicknameError;
      if ((nicknameTaken ?? 0) > 0) throw new Error('Ese apodo ya está en uso. Prueba con otro.');

      // Foto: se valida antes de tocar nada; luego se sube o se borra en la carpeta de la cuenta.
      const avatar = body.avatar as { data?: unknown; type?: unknown } | undefined;
      let avatarBytes: Uint8Array | undefined;
      const avatarType = text(avatar?.type);
      if (avatar) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(avatarType))
          throw new Error('La foto debe ser JPG, PNG o WebP');
        avatarBytes = Uint8Array.from(atob(text(avatar.data)), (char) => char.charCodeAt(0));
        if (!avatarBytes.length || avatarBytes.length > 2 * 1024 * 1024)
          throw new Error('La foto debe pesar como máximo 2 MB');
      }
      const avatarBucket = adminClient.storage.from('profile-avatars');
      let avatarUrl: string | null | undefined;
      if (avatarBytes) {
        const { error: uploadError } = await avatarBucket.upload(`${id}/avatar`, avatarBytes, {
          upsert: true,
          contentType: avatarType,
        });
        if (uploadError) throw uploadError;
        avatarUrl = `${avatarBucket.getPublicUrl(`${id}/avatar`).data.publicUrl}?v=${Date.now()}`;
      } else if (body.removeAvatar === true) {
        const { data: files, error: listError } = await avatarBucket.list(id);
        if (listError) throw listError;
        if (files?.length) {
          const { error: removeError } = await avatarBucket.remove(
            files.map((file) => `${id}/${file.name}`),
          );
          if (removeError) throw removeError;
        }
        avatarUrl = null;
      }

      const attributes: {
        email: string;
        password?: string;
        user_metadata: { display_name: string; avatar_url?: string | null };
      } = { email, user_metadata: { display_name: displayName } };
      if (password) attributes.password = password;
      if (avatarUrl !== undefined) attributes.user_metadata.avatar_url = avatarUrl;
      const { error } = await adminClient.auth.admin.updateUserById(id, attributes);
      if (error) throw error;
      const { error: updateError } = await adminClient
        .from('profiles')
        .update({
          display_name: displayName,
          nickname,
          role,
          ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {}),
        })
        .eq('id', id);
      if (updateError?.code === '23505')
        throw new Error('Ese apodo ya está en uso. Prueba con otro.');
      if (updateError) throw updateError;

      // Solo se registra qué cambió, nunca la contraseña ni el contenido de la foto.
      const changed = [
        displayName !== (target.display_name ?? '') && 'displayName',
        nickname !== (target.nickname ?? '') && 'nickname',
        email.toLowerCase() !== (authTarget?.user?.email ?? '').toLowerCase() && 'email',
        Boolean(password) && 'password',
        avatarUrl !== undefined && 'avatar',
      ].filter(Boolean);
      const targetLabel = nickname || displayName;
      if (changed.length)
        await audit({
          action: 'account.updated',
          targetId: id,
          targetLabel,
          details: { fields: changed },
        });
      if (role !== target.role)
        await audit({
          action: 'account.role_changed',
          targetId: id,
          targetLabel,
          details: { from: target.role, to: role },
        });
      return json({ ok: true });
    }

    if (action === 'suspend' || action === 'unsuspend') {
      const target = await loadTarget(id);
      const suspend = action === 'suspend';
      const reason = text(body.reason).slice(0, 200);
      // Supabase Auth bloquea el inicio de sesión y la renovación de la sesión mientras dure.
      const { error } = await adminClient.auth.admin.updateUserById(id, {
        ban_duration: suspend ? '876000h' : 'none',
      });
      if (error) throw error;
      const { error: updateError } = await adminClient
        .from('profiles')
        .update({
          suspended_at: suspend ? new Date().toISOString() : null,
          suspended_reason: suspend ? reason || null : null,
        })
        .eq('id', id);
      if (updateError) throw updateError;
      await audit({
        action: suspend ? 'account.suspended' : 'account.unsuspended',
        targetId: id,
        targetLabel: target.label,
        details: suspend && reason ? { reason } : {},
      });
      return json({ ok: true });
    }

    if (action === 'delete') {
      const target = await loadTarget(id);
      const { data: authTarget } = await adminClient.auth.admin.getUserById(id);

      // La foto vive en Storage, fuera de la base: se borra antes para no dejarla huérfana.
      const avatarBucket = adminClient.storage.from('profile-avatars');
      const { data: avatarFiles, error: avatarListError } = await avatarBucket.list(id);
      if (avatarListError) throw avatarListError;
      if (avatarFiles?.length) {
        const { error: avatarRemoveError } = await avatarBucket.remove(
          avatarFiles.map((file) => `${id}/${file.name}`),
        );
        if (avatarRemoveError) throw avatarRemoveError;
      }

      const { error } = await adminClient.auth.admin.deleteUser(id);
      if (error) throw error;
      await audit({
        action: 'account.deleted',
        targetId: id,
        targetLabel: target.label,
        details: { role: target.role, email: maskEmail(authTarget?.user?.email ?? '') },
      });
      return json({ ok: true });
    }

    throw new Error('Acción no válida');
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Error inesperado' },
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
