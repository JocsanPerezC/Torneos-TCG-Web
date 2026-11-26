import { useEffect, useState } from 'react';
import { useAuth } from '@/state/AuthContext';
import { deleteRemoteTournament } from '@/data/tournamentRepository';
import { loadAdminOverview, type AdminOverview, type AdminProfile } from '@/data/adminRepository';
import { deleteManagedUser, listManagedUsers, type ManagedUser } from '@/data/adminUsersRepository';
import type { Tournament } from '@/domain/types';
import {
  Database,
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
  adminCacheFor,
  rememberAdmin,
  subscribeAdminTournaments,
  type AdminTab,
} from '@/features/admin/adminCache';
import {
  AdminMobileSectionNav,
  AdminSectionNav,
  type AdminSection,
} from '@/features/admin/components/AdminSectionNav';
import { AdminMetricsBento } from '@/features/admin/components/AdminMetricsBento';
import {
  AdminFilterSelect,
  AdminSegmented,
  AdminToolbar,
} from '@/features/admin/components/AdminToolbar';
import { AdminAccountsTable } from '@/features/admin/components/AdminAccountsTable';
import {
  AdminTournamentsTable,
  type TournamentView,
} from '@/features/admin/components/AdminTournamentsTable';
import { panel } from '@/components/ui/classes';

type StatusFilter = 'all' | 'activo' | 'finalizado';
type RoleFilter = 'all' | 'organizer' | 'player' | 'admin';

const matchesRole = (profile: AdminProfile, filter: RoleFilter) =>
  filter === 'all' ||
  (filter === 'admin'
    ? profile.role === 'admin' || profile.role === 'super_admin'
    : profile.role === filter);

export function AdminDashboard() {
  const { user, isSuperAdmin } = useAuth();
  const cache = adminCacheFor(user?.id);
  // Arranca con lo último cargado (si lo hay) y se actualiza en segundo plano.
  const [overview, setOverviewState] = useState<AdminOverview | undefined>(cache.overview);
  const [error, setError] = useState<string>();
  const [refreshing, setRefreshing] = useState(false);
  const [deletingTournament, setDeletingTournament] = useState<string>();
  const [managedUsers, setManagedUsersState] = useState<ManagedUser[]>(cache.managedUsers ?? []);
  const [editingUser, setEditingUser] = useState<ManagedUser>();
  const [profileSearch, setProfileSearch] = useState('');
  const [tournamentSearch, setTournamentSearch] = useState('');
  const [adminTab, setAdminTabState] = useState<AdminTab>(cache.tab ?? 'overview');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [tournamentView, setTournamentView] = useState<TournamentView>('table');
  // Torneos completos que cargan las secciones de jugadores y datos; solo se leen para contarlos.
  const [fullTournaments, setFullTournaments] = useState<Tournament[] | undefined>(
    cache.tournaments,
  );
  const setOverview = (value: AdminOverview) => {
    rememberAdmin('overview', value);
    setOverviewState(value);
  };
  const setManagedUsers = (value: ManagedUser[]) => {
    rememberAdmin('managedUsers', value);
    setManagedUsersState(value);
  };
  const setAdminTab = (tab: AdminTab) => {
    rememberAdmin('tab', tab);
    setAdminTabState(tab);
  };

  const refresh = async () => {
    setRefreshing(true);
    try {
      setOverview(await loadAdminOverview());
      setError(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : i18n.t('app.admin.loadOverviewFailed'));
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => subscribeAdminTournaments(setFullTournaments), []);
  const refreshManagedUsers = async () => {
    try {
      setManagedUsers(await listManagedUsers());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : i18n.t('app.admin.loadProfilesFailed'));
    }
  };
  useEffect(() => {
    if (isSuperAdmin) void refreshManagedUsers();
  }, [isSuperAdmin]);
  const removeProfile = async (target: ManagedUser) => {
    if (!window.confirm(i18n.t('app.admin.deleteAccountConfirm', { name: target.displayName })))
      return;
    try {
      await deleteManagedUser(target.id);
      await Promise.all([refresh(), refreshManagedUsers()]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : i18n.t('app.admin.deleteAccountFailed'));
    }
  };
  const removeAdminTournament = async (target: AdminOverview['tournaments'][number]) => {
    if (!window.confirm(i18n.t('app.admin.deleteTournamentConfirm', { name: target.name }))) return;
    setDeletingTournament(target.id);
    try {
      await deleteRemoteTournament(target.id);
      await refresh();
      showToast(i18n.t('app.tournament.tournamentDeleted'));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : i18n.t('app.admin.deleteTournamentFailed'),
      );
    } finally {
      setDeletingTournament(undefined);
    }
  };

  const profilesById = new Map(overview?.profiles.map((profile) => [profile.id, profile]));
  const playerCount =
    overview?.tournaments.reduce((total, tournament) => total + tournament.playerCount, 0) ?? 0;
  const accountProfiles =
    overview?.profiles.filter((profile) => isSuperAdmin || profile.role !== 'super_admin') ?? [];
  const adminCount = overview?.profiles.filter((profile) => profile.role === 'admin').length ?? 0;
  const managedUsersById = new Map(managedUsers.map((managed) => [managed.id, managed]));
  const searchedProfiles = accountProfiles.filter((profile) =>
    `${profile.displayName} ${profile.nickname} ${profile.role} ${managedUsersById.get(profile.id)?.email ?? ''}`
      .toLocaleLowerCase()
      .includes(profileSearch.toLocaleLowerCase()),
  );
  const visibleProfiles = searchedProfiles.filter((profile) => matchesRole(profile, roleFilter));
  const searchedTournaments =
    overview?.tournaments.filter((tournament) =>
      `${tournament.name} ${tournament.format} ${profilesById.get(tournament.ownerId)?.displayName ?? ''}`
        .toLocaleLowerCase()
        .includes(tournamentSearch.toLocaleLowerCase()),
    ) ?? [];
  const visibleTournaments = searchedTournaments.filter(
    (tournament) => statusFilter === 'all' || tournament.status === statusFilter,
  );
  const activePlayerCount = fullTournaments?.reduce(
    (total, tournament) => total + tournament.players.filter((player) => player.active).length,
    0,
  );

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
      count: activePlayerCount,
    },
    {
      id: 'details',
      label: i18n.t('app.admin.tabs.details'),
      shortLabel: i18n.t('app.admin.tabsShort.details'),
      icon: Database,
      count: fullTournaments?.length,
    },
  ];
  const sectionLabel = sections.find((section) => section.id === adminTab)?.label;
  const shownOfTotal = (shown: number, total: number) =>
    shown === total
      ? i18n.t('app.admin.total', { count: total })
      : i18n.t('app.admin.shownOfTotal', { shown, total });

  return (
    <Layout
      wide
      sidebarSections={{
        title: i18n.t('app.admin.title'),
        render: (collapsed) => (
          <AdminSectionNav
            sections={sections}
            active={adminTab}
            onSelect={setAdminTab}
            note={i18n.t('app.admin.description')}
            collapsed={collapsed}
          />
        ),
        renderMobile: () => (
          <AdminMobileSectionNav sections={sections} active={adminTab} onSelect={setAdminTab} />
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
            onClick={() => void refresh()}
          >
            <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? i18n.t('app.admin.refreshing') : i18n.t('app.admin.refresh')}
          </Button>
        </header>
        {error && <section className="app-inline-error mb-5">{error}</section>}
        {adminTab === 'overview' && (
          <AdminMetricsBento
            overview={overview}
            accountCount={accountProfiles.length}
            adminCount={adminCount}
          />
        )}
        {overview && (
          <>
            <div className={adminTab === 'accounts' ? '' : 'hidden'}>
              <section className={`${panel} admin-panel`}>
                <AdminToolbar
                  actions={
                    <AdminFilterSelect<RoleFilter>
                      label={i18n.t('app.admin.filters.role')}
                      value={roleFilter}
                      onChange={setRoleFilter}
                      options={(
                        [
                          ['all', i18n.t('app.admin.filters.all')],
                          ['organizer', i18n.t('app.admin.filters.organizers')],
                          ['player', i18n.t('app.admin.filters.players')],
                          ['admin', i18n.t('app.admin.filters.admins')],
                        ] as const
                      ).map(([value, label]) => ({
                        value,
                        label,
                        count: searchedProfiles.filter((profile) => matchesRole(profile, value))
                          .length,
                      }))}
                    />
                  }
                  search={profileSearch}
                  onSearch={setProfileSearch}
                  searchLabel={i18n.t('app.admin.accounts.search')}
                  total={shownOfTotal(visibleProfiles.length, accountProfiles.length)}
                />
                <AdminAccountsTable
                  profiles={visibleProfiles}
                  managedUsersById={managedUsersById}
                  isSuperAdmin={isSuperAdmin}
                  currentUserId={user?.id}
                  onEdit={(profile) => {
                    const managed = managedUsersById.get(profile.id);
                    // El apodo y la foto salen del perfil, aunque la función del
                    // servidor publicada todavía no los envíe.
                    if (managed)
                      setEditingUser({
                        ...managed,
                        nickname: managed.nickname || profile.nickname,
                        avatarUrl: managed.avatarUrl ?? profile.avatarUrl ?? null,
                      });
                  }}
                  onDelete={(profile) => {
                    const managed = managedUsersById.get(profile.id);
                    if (managed) void removeProfile(managed);
                  }}
                />
              </section>
            </div>
            <div className={adminTab === 'tournaments' ? '' : 'hidden'}>
              <section className={`${panel} admin-panel`}>
                <AdminToolbar
                  search={tournamentSearch}
                  onSearch={setTournamentSearch}
                  searchLabel={i18n.t('app.admin.tournaments.search')}
                  total={shownOfTotal(visibleTournaments.length, overview.tournaments.length)}
                  actions={
                    <>
                      <AdminSegmented<TournamentView>
                        label={i18n.t('app.admin.view.label')}
                        value={tournamentView}
                        onChange={setTournamentView}
                        options={[
                          { value: 'table', label: i18n.t('app.admin.view.table'), icon: Table },
                          {
                            value: 'cards',
                            label: i18n.t('app.admin.view.cards'),
                            icon: LayoutGrid,
                          },
                        ]}
                      />
                      <AdminFilterSelect<StatusFilter>
                        label={i18n.t('app.admin.filters.status')}
                        value={statusFilter}
                        onChange={setStatusFilter}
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
                  tournaments={visibleTournaments}
                  profilesById={profilesById}
                  isSuperAdmin={isSuperAdmin}
                  deletingId={deletingTournament}
                  onDelete={(tournament) => void removeAdminTournament(tournament)}
                  view={tournamentView}
                />
              </section>
            </div>
            <div className={adminTab === 'players' ? '' : 'hidden'}>
              <SuperAdminPlayerManagement />
            </div>
            <div className={adminTab === 'details' ? '' : 'hidden'}>
              <AdminDataInspector />
            </div>
            {editingUser && (
              <UserProfileModal
                user={editingUser}
                onClose={() => setEditingUser(undefined)}
                onSaved={() => {
                  void refresh();
                  void refreshManagedUsers();
                  setEditingUser(undefined);
                }}
              />
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
