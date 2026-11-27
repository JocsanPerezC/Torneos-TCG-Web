import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import type { AdminOverview, AdminProfile, AdminTournament } from '@/data/adminRepository';
import { Avatar } from '@/components/ui/Avatar';
import {
  attentionReport,
  countByPeriod,
  STALE_TOURNAMENT_DAYS,
  topOrganizers,
  type TrendPeriod,
} from '@/features/admin/adminStats';
import { AdminMetricsBento } from '@/features/admin/components/AdminMetricsBento';
import { AdminBarList, AdminColumnChart } from '@/features/admin/components/AdminCharts';
import { AdminSegmented } from '@/features/admin/components/AdminToolbar';
import i18n from '@/i18n';

const PERIODS = 12;
const ATTENTION_PREVIEW = 3;

const locale = () => (i18n.language.startsWith('en') ? 'en-US' : 'es-CR');

function trendData(dates: string[], period: TrendPeriod) {
  const short = new Intl.DateTimeFormat(
    locale(),
    period === 'month' ? { month: 'short' } : { day: 'numeric', month: 'short' },
  );
  const long = new Intl.DateTimeFormat(
    locale(),
    period === 'month' ? { month: 'long', year: 'numeric' } : { dateStyle: 'medium' },
  );
  return countByPeriod(dates, period, PERIODS).map((bucket) => ({
    key: bucket.start.toISOString(),
    label: short.format(bucket.start),
    detail:
      period === 'month'
        ? long.format(bucket.start)
        : i18n.t('app.admin.home.weekOf', { date: long.format(bucket.start) }),
    count: bucket.count,
  }));
}

const accountName = (profile: AdminProfile) => profile.nickname || profile.displayName;

export function AdminHome({
  overview,
  accountCount,
  adminCount,
  isSuperAdmin,
  period,
  onPeriod,
  onOpenAccount,
}: {
  overview?: AdminOverview;
  accountCount: number;
  adminCount: number;
  isSuperAdmin: boolean;
  period: TrendPeriod;
  onPeriod: (period: TrendPeriod) => void;
  onOpenAccount: (id: string) => void;
}) {
  const bento = (
    <AdminMetricsBento overview={overview} accountCount={accountCount} adminCount={adminCount} />
  );
  if (!overview) return bento;

  const accounts = trendData(
    overview.profiles.map((profile) => profile.createdAt),
    period,
  );
  const tournaments = trendData(
    overview.tournaments.map((tournament) => tournament.createdAt),
    period,
  );
  const total = (data: { count: number }[]) =>
    i18n.t('app.admin.home.periodTotal', {
      count: data.reduce((sum, datum) => sum + datum.count, 0),
    });
  const report = attentionReport(overview);
  const ranks = topOrganizers(overview);

  const tournamentLinks = (items: AdminTournament[]) =>
    items
      .slice(0, ATTENTION_PREVIEW)
      .map((tournament) => (
        <li key={tournament.id}>
          {isSuperAdmin ? (
            <Link to={`/tournaments/${tournament.id}`}>{tournament.name}</Link>
          ) : (
            tournament.name
          )}
        </li>
      ));
  const accountLinks = (items: AdminProfile[]) =>
    items.slice(0, ATTENTION_PREVIEW).map((profile) => (
      <li key={profile.id}>
        <button type="button" onClick={() => onOpenAccount(profile.id)}>
          {accountName(profile)}
        </button>
      </li>
    ));
  const groups = [
    {
      key: 'withoutPlayers',
      title: i18n.t('app.admin.home.withoutPlayers'),
      count: report.withoutPlayers.length,
      items: tournamentLinks(report.withoutPlayers),
    },
    {
      key: 'withoutRounds',
      title: i18n.t('app.admin.home.withoutRounds'),
      count: report.withoutRounds.length,
      items: tournamentLinks(report.withoutRounds),
    },
    {
      key: 'stale',
      title: i18n.t('app.admin.home.stale', { days: STALE_TOURNAMENT_DAYS }),
      count: report.stale.length,
      items: tournamentLinks(report.stale),
    },
    {
      key: 'consentPending',
      title: i18n.t('app.admin.home.consentPending'),
      count: report.consentPending.length,
      items: accountLinks(report.consentPending),
    },
    {
      key: 'suspended',
      title: i18n.t('app.admin.home.suspended'),
      count: report.suspended.length,
      items: accountLinks(report.suspended),
    },
  ].filter((group) => group.count > 0);

  return (
    <>
      {bento}
      <div className="admin-home">
        <section className="app-panel admin-home__trends" aria-labelledby="admin-trends-title">
          <header className="admin-home__header">
            <h2 id="admin-trends-title">{i18n.t('app.admin.home.trends')}</h2>
            <AdminSegmented<TrendPeriod>
              label={i18n.t('app.admin.home.trendsPeriod')}
              value={period}
              onChange={onPeriod}
              options={[
                { value: 'week', label: i18n.t('app.admin.home.weeks') },
                { value: 'month', label: i18n.t('app.admin.home.months') },
              ]}
            />
          </header>
          <p className="admin-home__hint">
            {i18n.t(period === 'week' ? 'app.admin.home.lastWeeks' : 'app.admin.home.lastMonths', {
              count: PERIODS,
            })}
          </p>
          <div className="admin-home__charts">
            <AdminColumnChart
              title={i18n.t('app.admin.home.newAccounts')}
              summary={total(accounts)}
              data={accounts}
              periodLabel={i18n.t('app.admin.home.periodColumn')}
            />
            <AdminColumnChart
              title={i18n.t('app.admin.home.newTournaments')}
              summary={total(tournaments)}
              data={tournaments}
              periodLabel={i18n.t('app.admin.home.periodColumn')}
            />
          </div>
        </section>
        <section className="app-panel" aria-labelledby="admin-top-title">
          <header className="admin-home__header">
            <h2 id="admin-top-title">{i18n.t('app.admin.home.topOrganizers')}</h2>
          </header>
          <AdminBarList
            empty={i18n.t('app.admin.home.topOrganizersEmpty')}
            data={ranks.map((rank) => ({
              key: rank.ownerId,
              count: rank.tournaments,
              hint: i18n.t('app.admin.home.playersCount', { count: rank.players }),
              label: rank.profile ? (
                <button
                  type="button"
                  className="admin-account admin-link"
                  onClick={() => onOpenAccount(rank.ownerId)}
                >
                  <Avatar
                    name={accountName(rank.profile)}
                    src={rank.profile.avatarUrl}
                    className="admin-account__avatar"
                  />
                  <span>{rank.profile.displayName}</span>
                </button>
              ) : (
                <span className="admin-muted">{i18n.t('app.admin.organizerRemoved')}</span>
              ),
            }))}
          />
        </section>
        <section className="app-panel" aria-labelledby="admin-attention-title">
          <header className="admin-home__header">
            <h2 id="admin-attention-title">{i18n.t('app.admin.home.attention')}</h2>
          </header>
          {groups.length === 0 ? (
            <p className="admin-attention__clear">
              <CheckCircle2 aria-hidden="true" />
              {i18n.t('app.admin.home.attentionClear')}
            </p>
          ) : (
            <ul className="admin-attention">
              {groups.map((group) => (
                <li key={group.key}>
                  <p className="admin-attention__title">
                    <span>{group.title}</span>
                    <span className="admin-sections__count">{group.count}</span>
                  </p>
                  <ul className="admin-attention__items">
                    {group.items}
                    {group.count > ATTENTION_PREVIEW && (
                      <li className="admin-muted">
                        {i18n.t('app.admin.home.andMore', {
                          count: group.count - ATTENTION_PREVIEW,
                        })}
                      </li>
                    )}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
