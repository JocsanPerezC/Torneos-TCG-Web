import { useEffect, useState } from 'react';
import { FilterSelect } from '@/components/ui/FilterControls';
import { LogIn, ShieldAlert, Users } from 'lucide-react';
import {
  loadAccessStats,
  loadFailedLogins,
  type AccessStats,
  type AdminProfile,
  type DayCount,
  type FailedLogin,
} from '@/data/adminRepository';
import type { ManagedUser } from '@/data/adminUsersRepository';
import { Avatar } from '@/components/ui/Avatar';
import { displayDate, displayDateTime, storedLabel } from '@/features/admin/adminFormat';
import { AdminBarList, AdminColumnChart } from '@/features/admin/components/AdminCharts';

import i18n from '@/i18n';

const PERIODS = [7, 30, 90] as const;
const INACTIVE_PERIODS = [30, 60, 90] as const;
const INACTIVE_PREVIEW = 10;
const UNKNOWN_LOCATION = 'Ubicación no disponible';
const DAY = 24 * 60 * 60 * 1000;

const locale = () => (i18n.language.startsWith('en') ? 'en-US' : 'es-CR');

/** "CR" → "Costa Rica" en el idioma activo; lo que no sea un código de país queda igual. */
function countryName(code: string) {
  if (code === UNKNOWN_LOCATION) return i18n.t('app.admin.access.unknownLocation');
  if (!/^[A-Z]{2}$/.test(code)) return code;
  try {
    return new Intl.DisplayNames([locale()], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Todos los días del periodo, con 0 donde no hubo registros (la base solo devuelve días con datos). */
function fillDays(since: string, days: number, counts: DayCount[]) {
  const byDay = new Map(counts.map((count) => [count.day, count.count]));
  const start = new Date(since);
  const short = new Intl.DateTimeFormat(locale(), {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const long = new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' });
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start.getTime() + index * DAY);
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      label: short.format(date),
      detail: long.format(date),
      count: byDay.get(key) ?? 0,
    };
  });
}

function StatTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: number | string;
  tone: 'sky' | 'mint' | 'butter';
}) {
  return (
    <article className={`admin-bento__card admin-bento__card--${tone}`}>
      <p className="admin-bento__label">
        <span className="admin-bento__icon">
          <Icon size={16} aria-hidden="true" />
        </span>
        {label}
      </p>
      <strong className="admin-bento__value admin-bento__value--small">{value}</strong>
    </article>
  );
}

export function AdminAccess({
  refreshToken,
  days,
  inactiveDays,
  managedUsers,
  profilesById,
  onChange,
  onOpenAccount,
}: {
  refreshToken: number;
  days: number;
  inactiveDays: number;
  managedUsers: ManagedUser[];
  profilesById: Map<string, AdminProfile>;
  onChange: (changes: Record<string, string | number | null>) => void;
  onOpenAccount: (id: string) => void;
}) {
  const period = (PERIODS as readonly number[]).includes(days) ? days : 30;
  const inactivePeriod = (INACTIVE_PERIODS as readonly number[]).includes(inactiveDays)
    ? inactiveDays
    : 30;
  const [stats, setStats] = useState<AccessStats>();
  const [failed, setFailed] = useState<FailedLogin[]>();
  const [error, setError] = useState<string>();
  // Momento de la última carga: referencia para las cuentas inactivas desde hace N días.
  const [loadedAt, setLoadedAt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([loadAccessStats(period), loadFailedLogins(undefined, 20)])
      .then(([nextStats, nextFailed]) => {
        if (!active) return;
        setStats(nextStats);
        setLoadedAt(Date.now());
        setFailed(nextFailed);
        setError(undefined);
      })
      .catch(() => {
        if (active) setError(i18n.t('app.admin.access.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [period, refreshToken]);

  const inactiveSince = loadedAt - inactivePeriod * DAY;
  const inactive = managedUsers
    .filter(
      (user) => !user.lastAccess || new Date(user.lastAccess.accessedAt).getTime() < inactiveSince,
    )
    .sort(
      (a, b) =>
        (a.lastAccess ? new Date(a.lastAccess.accessedAt).getTime() : 0) -
        (b.lastAccess ? new Date(b.lastAccess.accessedAt).getTime() : 0),
    );
  const accessDays = stats ? fillDays(stats.since, period, stats.byDay) : [];
  const failedDays = stats ? fillDays(stats.since, period, stats.failedByDay) : [];
  const bars = (items: { label: string; count: number }[], format = (label: string) => label) =>
    items.map((item) => ({ key: item.label, label: format(item.label), count: item.count }));

  return (
    <>
      <div className="admin-access__toolbar">
        <FilterSelect<string>
          label={i18n.t('app.admin.access.period')}
          value={String(period)}
          onChange={(value) => onChange({ dias: value === '30' ? null : value })}
          options={PERIODS.map((value) => ({
            value: String(value),
            label: i18n.t('app.admin.access.lastDays', { count: value }),
          }))}
        />
      </div>
      {error && <p className="app-inline-error mb-5">{error}</p>}
      {!stats && !error && <p className="admin-muted">{i18n.t('app.admin.detail.loading')}</p>}
      {stats && (
        <div className="admin-access">
          <div className="admin-access__tiles">
            <StatTile
              icon={LogIn}
              tone="sky"
              label={i18n.t('app.admin.access.total')}
              value={stats.total}
            />
            <StatTile
              icon={Users}
              tone="mint"
              label={i18n.t('app.admin.access.accounts')}
              value={stats.accounts}
            />
            <StatTile
              icon={ShieldAlert}
              tone="butter"
              label={i18n.t('app.admin.access.failed')}
              value={stats.failed}
            />
          </div>
          <section
            className="app-panel admin-access__wide"
            aria-label={i18n.t('app.admin.access.perDay')}
          >
            <div className="admin-home__charts">
              <AdminColumnChart
                title={i18n.t('app.admin.access.perDay')}
                data={accessDays}
                periodLabel={i18n.t('app.admin.access.dayColumn')}
              />
              <AdminColumnChart
                title={i18n.t('app.admin.access.failedPerDay')}
                data={failedDays}
                periodLabel={i18n.t('app.admin.access.dayColumn')}
              />
            </div>
          </section>
          {(
            [
              ['byCountry', bars(stats.byCountry, countryName)],
              ['byBrowser', bars(stats.byBrowser, storedLabel)],
              ['byDevice', bars(stats.byDevice, storedLabel)],
            ] as const
          ).map(([key, data]) => (
            <section key={key} className="app-panel" aria-labelledby={`admin-access-${key}`}>
              <header className="admin-home__header">
                <h2 id={`admin-access-${key}`}>{i18n.t(`app.admin.access.${key}`)}</h2>
              </header>
              <AdminBarList data={data} empty={i18n.t('app.admin.access.noData')} />
            </section>
          ))}
          <section className="app-panel admin-access__wide" aria-labelledby="admin-access-inactive">
            <header className="admin-home__header">
              <h2 id="admin-access-inactive">
                {i18n.t('app.admin.access.inactive')}
                <span className="admin-sections__count">{inactive.length}</span>
              </h2>
              <FilterSelect<string>
                label={i18n.t('app.admin.access.inactiveFilter')}
                value={String(inactivePeriod)}
                onChange={(value) => onChange({ inactivos: value === '30' ? null : value })}
                options={INACTIVE_PERIODS.map((value) => ({
                  value: String(value),
                  label: i18n.t('app.admin.access.inactiveDays', { count: value }),
                }))}
              />
            </header>
            {inactive.length === 0 ? (
              <p className="admin-muted text-sm">{i18n.t('app.admin.access.inactiveEmpty')}</p>
            ) : (
              <ul className="admin-detail__list">
                {inactive.slice(0, INACTIVE_PREVIEW).map((user) => {
                  const profile = profilesById.get(user.id);
                  const name = profile?.nickname || user.nickname || user.displayName;
                  return (
                    <li key={user.id}>
                      <button
                        type="button"
                        className="admin-account admin-link"
                        onClick={() => onOpenAccount(user.id)}
                      >
                        <Avatar
                          name={name}
                          src={profile?.avatarUrl ?? user.avatarUrl ?? undefined}
                          className="admin-account__avatar"
                        />
                        <span>{user.displayName || name}</span>
                      </button>
                      <span className="admin-muted">
                        {user.lastAccess
                          ? displayDate(user.lastAccess.accessedAt)
                          : i18n.t('app.admin.access.never')}
                      </span>
                    </li>
                  );
                })}
                {inactive.length > INACTIVE_PREVIEW && (
                  <li className="admin-muted">
                    {i18n.t('app.admin.home.andMore', {
                      count: inactive.length - INACTIVE_PREVIEW,
                    })}
                  </li>
                )}
              </ul>
            )}
          </section>
          <section
            className="app-panel admin-panel admin-access__wide"
            aria-labelledby="admin-access-failed"
          >
            <header className="admin-home__header px-5 pt-5">
              <h2 id="admin-access-failed">{i18n.t('app.admin.access.recentFailed')}</h2>
            </header>
            {!failed || failed.length === 0 ? (
              <p className="admin-empty">{i18n.t('app.admin.access.failedEmpty')}</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table min-w-[720px]">
                  <thead>
                    <tr>
                      <th scope="col">{i18n.t('app.admin.activity.date')}</th>
                      <th scope="col">{i18n.t('app.admin.access.email')}</th>
                      <th scope="col">{i18n.t('app.admin.access.location')}</th>
                      <th scope="col">{i18n.t('app.admin.access.device')}</th>
                      <th scope="col">IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {failed.map((attempt, index) => (
                      <tr key={`${attempt.attemptedAt}-${index}`}>
                        <td className="admin-muted whitespace-nowrap">
                          {displayDateTime(attempt.attemptedAt)}
                        </td>
                        <td>
                          {attempt.accountId && profilesById.has(attempt.accountId) ? (
                            <button
                              type="button"
                              className="admin-link"
                              onClick={() => onOpenAccount(attempt.accountId!)}
                            >
                              {attempt.emailMasked}
                            </button>
                          ) : (
                            attempt.emailMasked
                          )}
                        </td>
                        <td className="admin-muted">
                          {attempt.city === UNKNOWN_LOCATION
                            ? i18n.t('app.admin.access.unknownLocation')
                            : `${attempt.city}, ${countryName(attempt.country)}`}
                        </td>
                        <td className="admin-muted">
                          {storedLabel(attempt.browser)} / {storedLabel(attempt.operatingSystem)} ·{' '}
                          {storedLabel(attempt.deviceType)}
                        </td>
                        <td className="admin-muted font-mono text-xs">
                          {attempt.ipMasked ? storedLabel(attempt.ipMasked) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
