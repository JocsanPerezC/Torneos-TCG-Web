import { loadSupabase } from '@/lib/supabase/client';

export type AppRole = 'player' | 'organizer' | 'admin' | 'super_admin';
export type AssignableRole = Exclude<AppRole, 'super_admin'>;

export type AdminProfile = {
  id: string;
  displayName: string;
  nickname: string;
  avatarUrl?: string;
  role: AppRole;
  createdAt: string;
  /** Fecha de suspensión; sin valor, la cuenta está activa. */
  suspendedAt?: string;
  /** La cuenta todavía no acepta los términos y la política de privacidad vigentes. */
  consentPending: boolean;
};

export type AdminTournament = {
  id: string;
  name: string;
  format: string;
  status: string;
  isPublic: boolean;
  ownerId: string;
  createdAt: string;
  playerCount: number;
  roundCount: number;
};

export type AdminOverview = {
  profiles: AdminProfile[];
  tournaments: AdminTournament[];
  /** Inscripciones activas en todos los torneos (contador de "Jugadores activos"). */
  activePlayerCount: number;
};

type Row = Record<string, unknown>;
const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);
const relatedCount = (value: unknown) => Number(rows(value)[0]?.count ?? 0);

async function client() {
  const db = await loadSupabase();
  if (!db) throw new Error('Supabase no está configurado.');
  return db;
}

export async function loadAdminOverview(): Promise<AdminOverview> {
  const db = await client();
  const [profilesResponse, tournamentsResponse, activePlayersResponse] = await Promise.all([
    db
      .from('profiles')
      .select(
        'id, display_name, nickname, avatar_url, role, created_at, suspended_at, legal_consent_required',
      )
      .order('created_at', { ascending: false }),
    db
      .from('tournaments')
      .select(
        'id, owner_id, name, format, status, is_public, created_at, players(count), rounds(count)',
      )
      .order('created_at', { ascending: false }),
    db.from('players').select('id', { count: 'exact', head: true }).eq('is_active', true),
  ]);

  if (profilesResponse.error) throw profilesResponse.error;
  if (tournamentsResponse.error) throw tournamentsResponse.error;
  if (activePlayersResponse.error) throw activePlayersResponse.error;

  return {
    profiles: rows(profilesResponse.data).map((row) => ({
      id: String(row.id),
      displayName: String(row.display_name ?? 'Sin nombre'),
      nickname: String(row.nickname ?? ''),
      avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
      role:
        row.role === 'super_admin'
          ? 'super_admin'
          : row.role === 'admin'
            ? 'admin'
            : row.role === 'player'
              ? 'player'
              : 'organizer',
      createdAt: String(row.created_at),
      suspendedAt: row.suspended_at ? String(row.suspended_at) : undefined,
      consentPending: Boolean(row.legal_consent_required),
    })),
    activePlayerCount: activePlayersResponse.count ?? 0,
    tournaments: rows(tournamentsResponse.data).map((row) => ({
      id: String(row.id),
      ownerId: String(row.owner_id),
      name: String(row.name),
      format: String(row.format),
      status: String(row.status),
      isPublic: Boolean(row.is_public),
      createdAt: String(row.created_at),
      playerCount: relatedCount(row.players),
      roundCount: relatedCount(row.rounds),
    })),
  };
}

export async function updateProfileRole(profileId: string, role: AssignableRole) {
  const { error } = await (
    await client()
  ).rpc('set_profile_role', {
    target_profile_id: profileId,
    next_role: role,
  });
  if (error) throw error;
}

export type AuditAction =
  | 'account.created'
  | 'account.role_chosen'
  | 'account.updated'
  | 'account.role_changed'
  | 'account.deleted'
  | 'account.closed'
  | 'account.suspended'
  | 'account.unsuspended'
  | 'tournament.created'
  | 'tournament.finished'
  | 'tournament.deleted';

export type AuditEntry = {
  id: number;
  createdAt: string;
  actorId?: string;
  actorLabel: string;
  action: AuditAction;
  targetType: 'account' | 'tournament';
  targetId?: string;
  targetLabel: string;
  details: Record<string, unknown>;
};

/** Registro de acciones administrativas, del más reciente al más antiguo. */
export async function loadAuditLog(
  options: { targetId?: string; action?: AuditAction; limit?: number } = {},
) {
  let query = (await client())
    .from('admin_audit_log')
    .select(
      'id, created_at, actor_id, actor_label, action, target_type, target_id, target_label, details',
    )
    .order('created_at', { ascending: false })
    .limit(options.limit ?? 500);
  if (options.targetId) query = query.eq('target_id', options.targetId);
  // Filtrar en la base: con la actividad de torneos y cuentas, el límite dejaría fuera acciones viejas.
  if (options.action) query = query.eq('action', options.action);
  const { data, error } = await query;
  if (error) throw error;
  return rows(data).map((row): AuditEntry => ({
    id: Number(row.id),
    createdAt: String(row.created_at),
    actorId: row.actor_id ? String(row.actor_id) : undefined,
    actorLabel: String(row.actor_label ?? ''),
    action: String(row.action) as AuditAction,
    targetType: row.target_type === 'tournament' ? 'tournament' : 'account',
    targetId: row.target_id ? String(row.target_id) : undefined,
    targetLabel: String(row.target_label ?? ''),
    details:
      row.details && typeof row.details === 'object'
        ? (row.details as Record<string, unknown>)
        : {},
  }));
}

export type AccountRegistration = {
  playerId: string;
  name: string;
  active: boolean;
  tournamentId: string;
  tournamentName: string;
  tournamentStatus: string;
};

/** Inscripciones vinculadas a una cuenta, en cualquier torneo. */
export async function loadAccountRegistrations(profileId: string) {
  const { data, error } = await (
    await client()
  )
    .from('players')
    .select('id, name, is_active, tournament_id, tournaments(name, status)')
    .eq('profile_id', profileId);
  if (error) throw error;
  return rows(data).map((row): AccountRegistration => {
    const tournament = (Array.isArray(row.tournaments) ? row.tournaments[0] : row.tournaments) as
      Row | undefined;
    return {
      playerId: String(row.id),
      name: String(row.name),
      active: Boolean(row.is_active),
      tournamentId: String(row.tournament_id),
      tournamentName: String(tournament?.name ?? ''),
      tournamentStatus: String(tournament?.status ?? ''),
    };
  });
}

export type CountBucket = { label: string; count: number };
export type DayCount = { day: string; count: number };
export type AccessStats = {
  since: string;
  total: number;
  accounts: number;
  failed: number;
  byDay: DayCount[];
  failedByDay: DayCount[];
  byCountry: CountBucket[];
  byBrowser: CountBucket[];
  byDevice: CountBucket[];
};

const buckets = (value: unknown): CountBucket[] =>
  rows(value).map((row) => ({ label: String(row.label ?? ''), count: Number(row.count ?? 0) }));
const dayCounts = (value: unknown): DayCount[] =>
  rows(value).map((row) => ({ day: String(row.day ?? ''), count: Number(row.count ?? 0) }));

/** Accesos agregados de los últimos `daysBack` días. Solo superadministración. */
export async function loadAccessStats(daysBack: number): Promise<AccessStats> {
  const { data, error } = await (await client()).rpc('admin_access_stats', { p_days: daysBack });
  if (error) throw error;
  const stats = (data ?? {}) as Row;
  return {
    since: String(stats.since ?? ''),
    total: Number(stats.total ?? 0),
    accounts: Number(stats.accounts ?? 0),
    failed: Number(stats.failed ?? 0),
    byDay: dayCounts(stats.byDay),
    failedByDay: dayCounts(stats.failedByDay),
    byCountry: buckets(stats.byCountry),
    byBrowser: buckets(stats.byBrowser),
    byDevice: buckets(stats.byDevice),
  };
}

export type FailedLogin = {
  attemptedAt: string;
  accountId?: string;
  emailMasked: string;
  ipMasked?: string;
  country: string;
  city: string;
  browser: string;
  operatingSystem: string;
  deviceType: string;
};

/** Intentos de inicio de sesión fallidos recientes, en general o de una cuenta. */
export async function loadFailedLogins(accountId?: string, limit = 50) {
  const { data, error } = await (
    await client()
  ).rpc('admin_failed_logins', {
    // Sin cuenta, la función usa su valor por defecto (todas).
    p_account: accountId,
    p_limit: limit,
  });
  if (error) throw error;
  return rows(data).map((row): FailedLogin => ({
    attemptedAt: String(row.attempted_at),
    accountId: row.account_id ? String(row.account_id) : undefined,
    emailMasked: String(row.email_masked ?? ''),
    ipMasked: row.ip_masked ? String(row.ip_masked) : undefined,
    country: String(row.country ?? ''),
    city: String(row.city ?? ''),
    browser: String(row.browser ?? ''),
    operatingSystem: String(row.operating_system ?? ''),
    deviceType: String(row.device_type ?? ''),
  }));
}
