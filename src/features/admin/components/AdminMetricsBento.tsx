import type { CSSProperties } from 'react';
import { Database, ShieldCheck, Trophy, Users, type LucideIcon } from 'lucide-react';
import type { AdminOverview, AdminProfile } from '@/data/adminRepository';
import { Avatar } from '@/components/ui/Avatar';
import i18n from '@/i18n';

const MAX_ORGANIZERS = 5;

function Label({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <p className="admin-bento__label">
      <span className="admin-bento__icon">
        <Icon size={16} aria-hidden="true" />
      </span>
      {children}
    </p>
  );
}

/** Métricas de la consola en bento; todo sale del overview ya cargado. */
export function AdminMetricsBento({
  overview,
  accountCount,
  adminCount,
}: {
  overview?: AdminOverview;
  accountCount: number;
  adminCount: number;
}) {
  const tournaments = overview?.tournaments ?? [];
  const playerCount = tournaments.reduce((total, tournament) => total + tournament.playerCount, 0);
  const statuses = [
    {
      id: 'activo',
      label: i18n.t('app.admin.filters.active'),
      count: tournaments.filter((tournament) => tournament.status === 'activo').length,
    },
    {
      id: 'finalizado',
      label: i18n.t('app.admin.filters.finished'),
      count: tournaments.filter((tournament) => tournament.status === 'finalizado').length,
    },
  ];
  const largest = Math.max(1, ...statuses.map((status) => status.count));
  const profilesById = new Map(overview?.profiles.map((profile) => [profile.id, profile]));
  // Los torneos llegan del más reciente al más antiguo: se toma cada organizador una vez.
  const organizers = [...new Set(tournaments.map((tournament) => tournament.ownerId))]
    .map((id) => profilesById.get(id))
    .filter((profile): profile is AdminProfile => Boolean(profile));
  const recentOrganizers = organizers.slice(0, MAX_ORGANIZERS);
  const hiddenOrganizers = organizers.length - recentOrganizers.length;
  const value = (count: number) => (overview ? count : '—');

  return (
    <section className="admin-bento" aria-label={i18n.t('app.admin.bento.label')}>
      <article className="admin-bento__card admin-bento__card--featured">
        <Label icon={Database}>{i18n.t('app.admin.metrics.registeredPlayers')}</Label>
        <strong className="admin-bento__value">{value(playerCount)}</strong>
        {overview && (
          <p className="admin-bento__hint">
            {i18n.t('app.admin.bento.inTournaments', { count: tournaments.length })}
          </p>
        )}
        <div className="admin-bento__organizers">
          <span className="admin-bento__hint">{i18n.t('app.admin.bento.recentOrganizers')}</span>
          {recentOrganizers.length > 0 ? (
            <ul className="admin-avatars">
              {recentOrganizers.map((profile) => (
                <li key={profile.id} title={profile.displayName}>
                  <Avatar
                    name={profile.nickname || profile.displayName}
                    src={profile.avatarUrl}
                    className="admin-account__avatar"
                  />
                  <span className="sr-only">{profile.displayName}</span>
                </li>
              ))}
              {hiddenOrganizers > 0 && (
                <li className="admin-avatars__more">
                  <span aria-hidden="true">+{hiddenOrganizers}</span>
                  <span className="sr-only">
                    {i18n.t('app.admin.bento.moreOrganizers', { count: hiddenOrganizers })}
                  </span>
                </li>
              )}
            </ul>
          ) : (
            overview && (
              <span className="admin-bento__hint">{i18n.t('app.admin.bento.noOrganizers')}</span>
            )
          )}
        </div>
      </article>
      <article className="admin-bento__card admin-bento__card--status">
        <Label icon={Trophy}>{i18n.t('app.admin.bento.byStatus')}</Label>
        <ul className="admin-bubbles">
          {statuses.map((status) => (
            <li key={status.id} className={`admin-bubbles__item is-${status.id}`}>
              <span
                className="admin-bubbles__bubble"
                style={
                  {
                    // El área de cada burbuja es proporcional a su cantidad.
                    '--bubble-size': `${2.75 + 3.5 * Math.sqrt(status.count / largest)}rem`,
                  } as CSSProperties
                }
              >
                {value(status.count)}
              </span>
              <span className="admin-bubbles__label">{status.label}</span>
            </li>
          ))}
        </ul>
      </article>
      <div className="admin-bento__stack">
        <article className="admin-bento__card admin-bento__card--mint">
          <Label icon={Users}>{i18n.t('app.admin.metrics.accounts')}</Label>
          <strong className="admin-bento__value admin-bento__value--small">
            {value(accountCount)}
          </strong>
        </article>
        <article className="admin-bento__card admin-bento__card--butter">
          <Label icon={ShieldCheck}>{i18n.t('app.admin.metrics.adminAccess')}</Label>
          <strong className="admin-bento__value admin-bento__value--small">
            {value(adminCount)}
          </strong>
        </article>
      </div>
    </section>
  );
}
