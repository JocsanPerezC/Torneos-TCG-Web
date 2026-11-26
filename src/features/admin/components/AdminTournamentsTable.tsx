import { Link } from 'react-router-dom';
import type { AdminProfile, AdminTournament } from '@/data/adminRepository';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { displayDate } from '@/features/admin/adminFormat';
import i18n from '@/i18n';

export type TournamentView = 'table' | 'cards';

type Props = {
  tournaments: AdminTournament[];
  profilesById: Map<string, AdminProfile>;
  isSuperAdmin: boolean;
  deletingId?: string;
  onDelete: (tournament: AdminTournament) => void;
  view: TournamentView;
};

function Organizer({ profile }: { profile?: AdminProfile }) {
  return (
    <span className="admin-account">
      <Avatar
        name={profile ? profile.nickname || profile.displayName : '?'}
        src={profile?.avatarUrl}
        className="admin-account__avatar"
      />
      <span className={profile ? undefined : 'admin-muted'}>
        {profile?.displayName ?? i18n.t('app.admin.organizerRemoved')}
      </span>
    </span>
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
}: Omit<Props, 'tournaments' | 'profilesById' | 'view'> & { tournament: AdminTournament }) {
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

export function AdminTournamentsTable({ tournaments, profilesById, view, ...actions }: Props) {
  const maxPlayers = Math.max(1, ...tournaments.map((tournament) => tournament.playerCount));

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
              <Organizer profile={profilesById.get(tournament.ownerId)} />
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
      <table className="admin-table min-w-[860px]">
        <thead>
          <tr>
            <th scope="col">{i18n.t('app.admin.tournaments.tournament')}</th>
            <th scope="col">{i18n.t('app.admin.tournaments.organizer')}</th>
            <th scope="col">{i18n.t('app.common.status')}</th>
            <th scope="col">{i18n.t('app.admin.tournaments.participants')}</th>
            <th scope="col">{i18n.t('app.admin.tournaments.rounds')}</th>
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
                <span className="admin-table__secondary">
                  {tournament.format} · {displayDate(tournament.createdAt)}
                </span>
              </td>
              <td>
                <Organizer profile={profilesById.get(tournament.ownerId)} />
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
