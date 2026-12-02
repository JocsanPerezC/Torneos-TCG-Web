import { useCallback, useEffect, useState } from 'react';
import { FilterSelect } from '@/components/ui/FilterControls';
import { useAuth } from '@/state/AuthContext';
import { deleteRemoteTournament } from '@/data/tournamentRepository';
import { loadAdminOverview, type AdminOverview, type AdminProfile } from '@/data/adminRepository';
import { deleteManagedUser, listManagedUsers, type ManagedUser } from '@/data/adminUsersRepository';
import {
  Activity,
  Database,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
  Table,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import i18n from '@/i18n';

import { Layout } from '@/components/layout/Layout';
import { AdminDataInspector } from '@/features/admin/AdminDataInspector';
import { SuperAdminPlayerManagement } from '@/features/admin/SuperAdminPlayerManagement';
import { UserProfileModal } from '@/features/admin/UserProfileModal';
import {
  adminCache,
  adminCacheFor,
  refreshAdminTournaments,
  rememberAdmin,
  type AdminTab,
} from '@/features/admin/adminCache';
import { roleLabel } from '@/features/admin/adminFormat';
import {
  ACCOUNT_SORT_KEYS,
  nextSort,
  paginate,
  parseSort,
  sortParam,
  sortRows,
  TOURNAMENT_SORT_KEYS,
  type AccountSortKey,
  type SortState,
  type TournamentSortKey,
  type TrendPeriod,
} from '@/features/admin/adminStats';
import { useAdminUrl } from '@/features/admin/useAdminUrl';
import {
  AdminMobileSectionNav,
  AdminSectionNav,
  type AdminSection,
} from '@/features/admin/components/AdminSectionNav';
import { AdminSegmented, AdminToolbar } from '@/features/admin/components/AdminToolbar';
import { AdminAccountsTable } from '@/features/admin/components/AdminAccountsTable';
import {
  AdminTournamentsTable,
  type TournamentView,
} from '@/features/admin/components/AdminTournamentsTable';
import { AdminPagination } from '@/features/admin/components/AdminTable';
import { AdminHome } from '@/features/admin/components/AdminHome';
import { AdminActivity } from '@/features/admin/components/AdminActivity';
import { AdminAccess } from '@/features/admin/components/AdminAccess';
import { AdminAccountDetail } from '@/features/admin/components/AdminAccountDetail';
import { panel } from '@/components/ui/classes';

type StatusFilter = 'all' | 'activo' | 'finalizado';
type RoleFilter = 'all' | 'organizer' | 'player' | 'admin' | 'suspended';
const STATUS_FILTERS: StatusFilter[] = ['all', 'activo', 'finalizado'];
const ROLE_FILTERS: RoleFilter[] = ['all', 'organizer', 'player', 'admin', 'suspended'];
const DEFAULT_ACCOUNT_SORT: SortState<AccountSortKey> = { key: 'registro', direction: 'desc' };
const DEFAULT_TOURNAMENT_SORT: SortState<TournamentSortKey> = { key: 'fecha', direction: 'desc' };

const matchesRole = (profile: AdminProfile, filter: RoleFilter) =>
  filter === 'all' ||
  (filter === 'suspended'
    ? Boolean(profile.suspendedAt)
    : filter === 'admin'
      ? profile.role === 'admin' || profile.role === 'super_admin'
      : profile.role === filter);

const pick = <T extends string>(value: string, options: readonly T[], fallback: T) =>
  options.includes(value as T) ? (value as T) : fallback;

export function AdminDashboard() {
  const { user, isSuperAdmin } = useAuth();
  const cache = adminCacheFor(user?.id);
  const url = useAdminUrl();
  // Arranca con lo último cargado (si lo hay) y se actualiza en segundo plano.
  const [overview, setOverviewState] = useState<AdminOverview | undefined>(cache.overview);
  const [error, setError] = useState<string>();
  const [refreshing, setRefreshing] = useState(false);
  const [deletingTournament, setDeletingTournament] = useState<string>();
  const [managedUsers, setManagedUsersState] = useState<ManagedUser[]>(cache.managedUsers ?? []);
  const [editingUser, setEditingUser] = useState<ManagedUser>();
  // Cambia con "Actualizar" o tras una acción: las secciones que cargan sus datos los vuelven a pedir.
  const [refreshToken, setRefreshToken] = useState(0);
  const setOverview = (value: AdminOverview) => {
    rememberAdmin('overview', value);
    setOverviewState(value);
  };
  const setManagedUsers = (value: ManagedUser[]) => {
    rememberAdmin('managedUsers', value);
    setManagedUsersState(value);
  };

  const refreshOverview = async () => {
    try {
      setOverview(await loadAdminOverview());
      setError(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : i18n.t('app.admin.loadOverviewFailed'));
    }
  };
  const refreshManagedUsers = async () => {
    try {
      setManagedUsers(await listManagedUsers());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : i18n.t('app.admin.loadProfilesFailed'));
    }
  };
  /** Todo lo que muestra la consola: resumen, cuentas, torneos completos y secciones con datos propios. */
  const refreshAll = async () => {
    setRefreshing(true);
    setRefreshToken((token) => token + 1);
    await Promise.all([
      refreshOverview(),
      isSuperAdmin ? refreshManagedUsers() : undefined,
      adminCache.tournaments ? refreshAdminTournaments().catch(() => undefined) : undefined,
    ]);
    setRefreshing(false);
  };

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- carga asíncrona: el estado cambia al llegar la respuesta.
    void refreshOverview();
  }, []);
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- carga asíncrona: el estado cambia al llegar la respuesta.
    if (isSuperAdmin) void refreshManagedUsers();
  }, [isSuperAdmin]);

  const removeProfile = async (target: ManagedUser) => {
    if (!window.confirm(i18n.t('app.admin.deleteAccountConfirm', { name: target.displayName })))
      return;
    try {
      await deleteManagedUser(target.id);
      url.update({ cuenta: null });
      await refreshAll();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : i18n.t('app.admin.deleteAccountFailed'));
    }
  };
  const removeAdminTournament = async (target: AdminOverview['tournaments'][number]) => {
    if (!window.confirm(i18n.t('app.admin.deleteTournamentConfirm', { name: target.name }))) return;
    setDeletingTournament(target.id);
    try {
      await deleteRemoteTournament(target.id);
      await refreshAll();
      showToast(i18n.t('app.tournament.tournamentDeleted'));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : i18n.t('app.admin.deleteTournamentFailed'),
      );
    } finally {
      setDeletingTournament(undefined);
    }
  };

  const managedUsersById = new Map(managedUsers.map((managed) => [managed.id, managed]));
  const openEditor = (profile: AdminProfile) => {
    const managed = managedUsersById.get(profile.id);
    if (!managed) return;
    url.update({ cuenta: null });
    // El apodo y la foto salen del perfil por si la función del servidor no los envía.
    setEditingUser({
      ...managed,
      nickname: managed.nickname || profile.nickname,
      avatarUrl: managed.avatarUrl ?? profile.avatarUrl ?? null,
    });
  };
  const openAccount = (id: string) => url.update({ cuenta: id }, true);
  const { update: updateUrl } = url;
  const closeAccount = useCallback(() => updateUrl({ cuenta: null }), [updateUrl]);

  // Secciones solo de superadministración: un admin que llega con el enlace ve Inicio.
  const section: AdminTab = url.section === 'access' && !isSuperAdmin ? 'overview' : url.section;
  const search = url.get('q');
  const page = Number(url.get('pagina')) || 1;
  const profilesById = new Map(overview?.profiles.map((profile) => [profile.id, profile]));
  const playerCount =
    overview?.tournaments.reduce((total, tournament) => total + tournament.playerCount, 0) ?? 0;
  const accountProfiles =
    overview?.profiles.filter((profile) => isSuperAdmin || profile.role !== 'super_admin') ?? [];
  const adminCount = overview?.profiles.filter((profile) => profile.role === 'admin').length ?? 0;

  // Cuentas: búsqueda, rol, orden y página.
  const roleFilter = pick(url.get('rol'), ROLE_FILTERS, 'all');
  const accountSort = parseSort(url.get('orden'), ACCOUNT_SORT_KEYS, DEFAULT_ACCOUNT_SORT);
  const searchedProfiles = accountProfiles.filter((profile) =>
    `${profile.displayName} ${profile.nickname} ${profile.role} ${managedUsersById.get(profile.id)?.email ?? ''}`
      .toLocaleLowerCase()
      .includes(search.toLocaleLowerCase()),
  );
  const visibleProfiles = sortRows(
    searchedProfiles.filter((profile) => matchesRole(profile, roleFilter)),
    accountSort,
    (profile, key) =>
      key === 'nombre'
        ? profile.displayName
        : key === 'rol'
          ? roleLabel(profile.role)
          : key === 'registro'
            ? profile.createdAt
            : managedUsersById.get(profile.id)?.lastAccess?.accessedAt,
  );
  const accountPage = paginate(visibleProfiles, page);

  // Torneos: búsqueda, estado, vista, orden y página.
  const statusFilter = pick(url.get('estado'), STATUS_FILTERS, 'all');
  const tournamentView = pick<TournamentView>(url.get('vista'), ['table', 'cards'], 'table');
  const tournamentSort = parseSort(url.get('orden'), TOURNAMENT_SORT_KEYS, DEFAULT_TOURNAMENT_SORT);
  const searchedTournaments =
    overview?.tournaments.filter((tournament) =>
      `${tournament.name} ${tournament.format} ${profilesById.get(tournament.ownerId)?.displayName ?? ''}`
        .toLocaleLowerCase()
        .includes(search.toLocaleLowerCase()),
    ) ?? [];
  const visibleTournaments = sortRows(
    searchedTournaments.filter(
      (tournament) => statusFilter === 'all' || tournament.status === statusFilter,
    ),
    tournamentSort,
    (tournament, key) =>
      key === 'nombre'
        ? tournament.name
        : key === 'organizador'
          ? profilesById.get(tournament.ownerId)?.displayName
          : key === 'estado'
            ? tournament.status
            : key === 'participantes'
              ? tournament.playerCount
              : key === 'rondas'
                ? tournament.roundCount
                : tournament.createdAt,
  );
  const tournamentPage = paginate(visibleTournaments, page);
  const maxPlayers = Math.max(1, ...visibleTournaments.map((tournament) => tournament.playerCount));

  const sections: AdminSection[] = [
    { id: 'overview', label: i18n.t('app.admin.tabs.overview'), icon: LayoutDashboard },
    {
      id: 'accounts',
      label: i18n.t('app.admin.tabs.accounts'),
      icon: Users,
      count: overview ? accountProfiles.length : undefined,
    },
    {
      id: 'tournaments',
      label: i18n.t('app.admin.tabs.tournaments'),
      icon: Trophy,
      count: overview?.tournaments.length,
    },
    {
      id: 'players',
      label: i18n.t('app.admin.tabs.players'),
      shortLabel: i18n.t('app.admin.tabsShort.players'),
      icon: UserCheck,
      count: overview?.activePlayerCount,
    },
    {
      id: 'details',
      label: i18n.t('app.admin.tabs.details'),
      shortLabel: i18n.t('app.admin.tabsShort.details'),
      icon: Database,
      count: overview?.tournaments.length,
    },
    { id: 'activity', label: i18n.t('app.admin.tabs.activity'), icon: Activity },
    ...(isSuperAdmin
      ? [{ id: 'access' as const, label: i18n.t('app.admin.tabs.access'), icon: KeyRound }]
      : []),
  ];
  const sectionLabel = sections.find((item) => item.id === section)?.label;
  const shownOfTotal = (shown: number, total: number) =>
    shown === total
      ? i18n.t('app.admin.total', { count: total })
      : i18n.t('app.admin.shownOfTotal', { shown, total });
  const detailProfile = profilesById.get(url.get('cuenta'));

  return (
    <Layout
      wide
      sidebarSections={{
        title: i18n.t('app.admin.title'),
        render: (collapsed) => (
          <AdminSectionNav
            sections={sections}
            active={section}
            onSelect={url.goTo}
            note={i18n.t('app.admin.description')}
            collapsed={collapsed}
          />
        ),
        renderMobile: () => (
          <AdminMobileSectionNav sections={sections} active={section} onSelect={url.goTo} />
        ),
      }}
    >
      <div className="admin-console">
        <header className="admin-masthead">
          <div className="min-w-0">
            <nav className="admin-breadcrumb" aria-label={i18n.t('app.admin.breadcrumbLabel')}>
              <ol>
                <li>{i18n.t('app.admin.title')}</li>
                <li aria-current="page">{sectionLabel}</li>
              </ol>
            </nav>
            <p className="admin-masthead__eyebrow">
              <ShieldCheck size={16} aria-hidden="true" />
              {i18n.t('app.admin.restrictedAccess')}
            </p>
            <h1>{sectionLabel}</h1>
            <p className="admin-masthead__summary">
              {overview
                ? [
                    i18n.t('app.admin.summary.tournaments', {
                      count: overview.tournaments.length,
                    }),
                    i18n.t('app.admin.summary.players', { count: playerCount }),
                    i18n.t('app.admin.summary.accounts', { count: accountProfiles.length }),
                  ].join(' · ')
                : !error && i18n.t('app.admin.loadingOverview')}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="app-button app-button--secondary"
            disabled={refreshing}
            onClick={() => void refreshAll()}
          >
            <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? i18n.t('app.admin.refreshing') : i18n.t('app.admin.refresh')}
          </Button>
        </header>
        {error && <section className="app-inline-error mb-5">{error}</section>}
        {section === 'overview' && (
          <AdminHome
            overview={overview}
            accountCount={accountProfiles.length}
            adminCount={adminCount}
            isSuperAdmin={isSuperAdmin}
            period={url.get('periodo') === 'meses' ? 'month' : 'week'}
            onPeriod={(period: TrendPeriod) =>
              url.update({ periodo: period === 'month' ? 'meses' : null })
            }
            onOpenAccount={openAccount}
          />
        )}
        {overview && section === 'accounts' && (
          <section className={`${panel} admin-panel`}>
            <AdminToolbar
              search={search}
              onSearch={(value) => url.update({ q: value, pagina: null })}
              searchLabel={i18n.t('app.admin.accounts.search')}
              total={shownOfTotal(visibleProfiles.length, accountProfiles.length)}
              actions={
                <FilterSelect<RoleFilter>
                  label={i18n.t('app.admin.filters.role')}
                  value={roleFilter}
                  onChange={(value) =>
                    url.update({ rol: value === 'all' ? null : value, pagina: null })
                  }
                  options={(
                    [
                      ['all', i18n.t('app.admin.filters.all')],
                      ['organizer', i18n.t('app.admin.filters.organizers')],
                      ['player', i18n.t('app.admin.filters.players')],
                      ['admin', i18n.t('app.admin.filters.admins')],
                      ['suspended', i18n.t('app.admin.filters.suspended')],
                    ] as const
                  ).map(([value, label]) => ({
                    value,
                    label,
                    count: searchedProfiles.filter((profile) => matchesRole(profile, value)).length,
                  }))}
                />
              }
            />
            <AdminAccountsTable
              profiles={accountPage.rows}
              managedUsersById={managedUsersById}
              isSuperAdmin={isSuperAdmin}
              currentUserId={user?.id}
              sort={accountSort}
              onSort={(key) =>
                url.update({
                  orden: sortParam(
                    nextSort(accountSort, key, ['registro', 'acceso']),
                    DEFAULT_ACCOUNT_SORT,
                  ),
                  pagina: null,
                })
              }
              onOpen={(profile) => openAccount(profile.id)}
              onEdit={openEditor}
              onDelete={(profile) => {
                const managed = managedUsersById.get(profile.id);
                if (managed) void removeProfile(managed);
              }}
            />
            <AdminPagination
              {...accountPage}
              total={visibleProfiles.length}
              onPage={(next) => url.update({ pagina: next > 1 ? next : null })}
            />
          </section>
        )}
        {overview && section === 'tournaments' && (
          <section className={`${panel} admin-panel`}>
            <AdminToolbar
              search={search}
              onSearch={(value) => url.update({ q: value, pagina: null })}
              searchLabel={i18n.t('app.admin.tournaments.search')}
              total={shownOfTotal(visibleTournaments.length, overview.tournaments.length)}
              actions={
                <>
                  <AdminSegmented<TournamentView>
                    label={i18n.t('app.admin.view.label')}
                    value={tournamentView}
                    onChange={(value) => url.update({ vista: value === 'table' ? null : value })}
                    options={[
                      { value: 'table', label: i18n.t('app.admin.view.table'), icon: Table },
                      { value: 'cards', label: i18n.t('app.admin.view.cards'), icon: LayoutGrid },
                    ]}
                  />
                  <FilterSelect<StatusFilter>
                    label={i18n.t('app.admin.filters.status')}
                    value={statusFilter}
                    onChange={(value) =>
                      url.update({ estado: value === 'all' ? null : value, pagina: null })
                    }
                    options={(
                      [
                        ['all', i18n.t('app.admin.filters.all')],
                        ['activo', i18n.t('app.admin.filters.active')],
                        ['finalizado', i18n.t('app.admin.filters.finished')],
                      ] as const
                    ).map(([value, label]) => ({
                      value,
                      label,
                      count: searchedTournaments.filter(
                        (tournament) => value === 'all' || tournament.status === value,
                      ).length,
                    }))}
                  />
                </>
              }
            />
            <AdminTournamentsTable
              tournaments={tournamentPage.rows}
              profilesById={profilesById}
              isSuperAdmin={isSuperAdmin}
              deletingId={deletingTournament}
              onDelete={(tournament) => void removeAdminTournament(tournament)}
              view={tournamentView}
              sort={tournamentSort}
              onSort={(key) =>
                url.update({
                  orden: sortParam(
                    nextSort(tournamentSort, key, ['participantes', 'rondas', 'fecha']),
                    DEFAULT_TOURNAMENT_SORT,
                  ),
                  pagina: null,
                })
              }
              maxPlayers={maxPlayers}
              onOpenOrganizer={openAccount}
            />
            <AdminPagination
              {...tournamentPage}
              total={visibleTournaments.length}
              onPage={(next) => url.update({ pagina: next > 1 ? next : null })}
            />
          </section>
        )}
        {/* Solo se montan al abrirlas: son las únicas que descargan los torneos completos. */}
        {overview && section === 'players' && (
          <SuperAdminPlayerManagement
            search={search}
            tournamentFilter={url.get('torneo')}
            sortValue={url.get('orden')}
            page={page}
            onChange={url.update}
          />
        )}
        {overview && section === 'details' && <AdminDataInspector />}
        {section === 'activity' && (
          <AdminActivity
            refreshToken={refreshToken}
            knownAccounts={new Set(profilesById.keys())}
            search={search}
            action={url.get('accion')}
            sortValue={url.get('orden')}
            page={page}
            onChange={url.update}
            onOpenAccount={openAccount}
          />
        )}
        {section === 'access' && (
          <AdminAccess
            refreshToken={refreshToken}
            days={Number(url.get('dias')) || 30}
            inactiveDays={Number(url.get('inactivos')) || 30}
            managedUsers={managedUsers}
            profilesById={profilesById}
            onChange={url.update}
            onOpenAccount={openAccount}
          />
        )}
        {detailProfile && overview && (
          <AdminAccountDetail
            key={detailProfile.id}
            profile={detailProfile}
            managed={managedUsersById.get(detailProfile.id)}
            tournaments={overview.tournaments.filter(
              (tournament) => tournament.ownerId === detailProfile.id,
            )}
            isSuperAdmin={isSuperAdmin}
            isSelf={detailProfile.id === user?.id}
            refreshToken={refreshToken}
            onClose={closeAccount}
            onEdit={() => openEditor(detailProfile)}
            onDelete={() => {
              const managed = managedUsersById.get(detailProfile.id);
              if (managed) void removeProfile(managed);
            }}
            onChanged={() => void refreshAll()}
          />
        )}
        {editingUser && (
          <UserProfileModal
            user={editingUser}
            onClose={() => setEditingUser(undefined)}
            onSaved={() => {
              void refreshAll();
              setEditingUser(undefined);
            }}
          />
        )}
      </div>
    </Layout>
  );
}
