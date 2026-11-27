import { Link } from 'react-router-dom';
import type { AdminProfile, AdminTournament } from '@/data/adminRepository';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { displayDate } from '@/features/admin/adminFormat';
import type { SortState, TournamentSortKey } from '@/features/admin/adminStats';
import { SortHeader } from '@/features/admin/components/AdminTable';
import i18n from '@/i18n';

export type TournamentView = 'table' | 'cards';

type Props = {
  tournaments: AdminTournament[];
  profilesById: Map<string, AdminProfile>;
  isSuperAdmin: boolean;
  deletingId?: string;
  onDelete: (tournament: AdminTournament) => void;
  view: TournamentView;
  sort: SortState<TournamentSortKey>;
  onSort: (key: TournamentSortKey) => void;
  /** Mayor cantidad de participantes de toda la lista filtrada (no solo de esta página). */
  maxPlayers: number;
  onOpenOrganizer: (id: string) => void;
};

function Organizer({ profile, onOpen }: { profile?: AdminProfile; onOpen: (id: string) => void }) {
  const content = (
    <>
      <Avatar
        name={profile ? profile.nickname || profile.displayName : '?'}
        src={profile?.avatarUrl}
        className="admin-account__avatar"
      />
      <span className={profile ? undefined : 'admin-muted'}>
        {profile?.displayName ?? i18n.t('app.admin.organizerRemoved')}
      </span>
    </>
  );
  return profile ? (
    <button
      type="button"
      className="admin-account admin-link"
      aria-label={i18n.t('app.admin.accounts.openDetail', { name: profile.displayName })}
      onClick={() => onOpen(profile.id)}
    >
      {content}
    </button>
  ) : (
    <span className="admin-account">{content}</span>
  );
}

/** Número de participantes con una barra proporcional al torneo más grande de la lista. */
function Participants({ count, max }: { count: number; max: number }) {
  return (
    <span className="admin-meter">
      <span className="admin-meter__track" aria-hidden="true">
        <span style={{ width: `${(count / max) * 100}%` }} />
      </span>
      <span>{count}</span>
    </span>
  );
}

function Visibility({ isPublic }: { isPublic: boolean }) {
  return (
    <span className={`admin-pill${isPublic ? ' is-public' : ''}`}>
      {isPublic ? i18n.t('app.admin.public') : i18n.t('app.admin.private')}
    </span>
  );
}

function Actions({
  tournament,
  isSuperAdmin,
  deletingId,
  onDelete,
}: Pick<Props, 'isSuperAdmin' | 'deletingId' | 'onDelete'> & { tournament: AdminTournament }) {
  if (!isSuperAdmin) return <span className="admin-muted">—</span>;
  return (
    <div className="admin-actions">
      <Button asChild variant="outline" size="sm" className="app-button app-button--secondary">
        <Link to={`/tournaments/${tournament.id}`}>{i18n.t('app.admin.manage')}</Link>
      </Button>
      <Button
        type="button"
        disabled={deletingId === tournament.id}
        variant="outline"
        size="sm"
        className="app-button app-button--danger"
        onClick={() => onDelete(tournament)}
      >
        {deletingId === tournament.id ? i18n.t('app.admin.deleting') : i18n.t('app.common.delete')}
      </Button>
    </div>
  );
}

export function AdminTournamentsTable({
  tournaments,
  profilesById,
  view,
  sort,
  onSort,
  maxPlayers,
  onOpenOrganizer,
  ...actions
}: Props) {
  const header = (key: TournamentSortKey, label: string) => (
    <SortHeader label={label} sortKey={key} sort={sort} onSort={onSort} />
  );

  if (tournaments.length === 0)
    return <p className="admin-empty">{i18n.t('app.admin.tournaments.empty')}</p>;

  if (view === 'cards')
    return (
      <ul className="admin-cards">
        {tournaments.map((tournament) => (
          <li key={tournament.id}>
            <article className="admin-card">
              <header>
                <span>
                  <strong className="admin-table__primary">{tournament.name}</strong>
                  <span className="admin-table__secondary">
                    {tournament.format} · {displayDate(tournament.createdAt)}
                  </span>
                </span>
                <span className="admin-status">
                  <Badge>{tournament.status}</Badge>
                </span>
              </header>
              <Organizer profile={profilesById.get(tournament.ownerId)} onOpen={onOpenOrganizer} />
              <dl className="admin-card__stats">
                <div>
                  <dt>{i18n.t('app.admin.tournaments.participants')}</dt>
                  <dd>
                    <Participants count={tournament.playerCount} max={maxPlayers} />
                  </dd>
                </div>
                <div>
                  <dt>{i18n.t('app.admin.tournaments.rounds')}</dt>
                  <dd className="tabular-nums">{tournament.roundCount}</dd>
                </div>
                <div>
                  <dt>{i18n.t('app.admin.tournaments.visibility')}</dt>
                  <dd>
                    <Visibility isPublic={tournament.isPublic} />
                  </dd>
                </div>
              </dl>
              <footer>
                <Actions tournament={tournament} {...actions} />
              </footer>
            </article>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="admin-table-wrap">
      <table className="admin-table min-w-[960px]">
        <thead>
          <tr>
            {header('nombre', i18n.t('app.admin.tournaments.tournament'))}
            {header('organizador', i18n.t('app.admin.tournaments.organizer'))}
            {header('estado', i18n.t('app.common.status'))}
            {header('participantes', i18n.t('app.admin.tournaments.participants'))}
            {header('rondas', i18n.t('app.admin.tournaments.rounds'))}
            {header('fecha', i18n.t('app.admin.tournaments.createdAt'))}
            <th scope="col">{i18n.t('app.admin.tournaments.visibility')}</th>
            <th scope="col" className="is-end">
              {i18n.t('app.common.actions')}
            </th>
          </tr>
        </thead>
        <tbody>
          {tournaments.map((tournament) => (
            <tr key={tournament.id}>
              <td>
                <strong className="admin-table__primary">{tournament.name}</strong>
                <span className="admin-table__secondary">{tournament.format}</span>
              </td>
              <td>
                <Organizer
                  profile={profilesById.get(tournament.ownerId)}
                  onOpen={onOpenOrganizer}
                />
              </td>
              <td>
                <span className="admin-status">
                  <Badge>{tournament.status}</Badge>
                </span>
              </td>
              <td>
                <Participants count={tournament.playerCount} max={maxPlayers} />
              </td>
              <td className="tabular-nums">{tournament.roundCount}</td>
              <td className="admin-muted whitespace-nowrap">{displayDate(tournament.createdAt)}</td>
              <td>
                <Visibility isPublic={tournament.isPublic} />
              </td>
              <td className="is-end">
                <Actions tournament={tournament} {...actions} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
