import { formatDuration } from '@/domain/timing';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/state/AuthContext';
import { getUserProfile } from '@/lib/account/userProfile';
import { PublicProfileShare } from '@/features/player/components/PublicProfileShare';
import {
  loadPlayerStatistics,
  loadPlayerTournamentResults,
  loadRecentResults,
  type PlayerStatistics,
  loadPlayerWinMethods,
  loadPlayerWinTimes,
  type PlayerTournamentResult,
  type PlayerWinTimes,
  type RecentResult,
} from '@/data/playerRepository';
import { StatisticsSkeleton } from '@/components/feedback/Skeleton';
import type { WinMethodCount } from '@/domain/winMethods';
import { WinMethodBreakdown } from '@/components/tournament/WinMethodBreakdown';
import { CountUp, EmptyMark, KillTally, RoundPips } from '@/components/tournament/BattleGlyphs';

export type PlayerStatisticsData = {
  statistics: PlayerStatistics;
  history: PlayerTournamentResult[];
  recent: RecentResult[];
  /** Puede faltar si la función de Supabase aún no está aplicada. */
  winTimes?: PlayerWinTimes;
  /** Victorias por forma; puede faltar si la migración aún no está aplicada. */
  winMethods?: WinMethodCount[];
};

/** "own": "Mis estadísticas" (tú); "public": el perfil público de otra persona (tercera persona). */
export type LedgerVoice = 'own' | 'public';

export function PlayerStatisticsPage() {
  const { t } = useTranslation();
  const { user, configured } = useAuth();
  const [loaded, setLoaded] = useState<PlayerStatisticsData>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    // El historial y la forma reciente son extras: si fallan, el resumen se muestra igual.
    void Promise.all([
      loadPlayerStatistics(),
      loadPlayerTournamentResults().catch(() => []),
      loadRecentResults().catch(() => []),
      loadPlayerWinTimes().catch(() => undefined),
      loadPlayerWinMethods().catch(() => undefined),
    ])
      .then(([statistics, history, recent, winTimes, winMethods]) => {
        if (active) setLoaded({ statistics, history, recent, winTimes, winMethods });
      })
      .catch((reason) => {
        if (active)
          setError(reason instanceof Error ? reason.message : t('app.playerStatistics.loadFailed'));
      });
    return () => {
      active = false;
    };
  }, [t]);

  return (
    <div className="dashboard-board player-statistics">
      <header className="dashboard-board__header">
        <div>
          <h1 className="flex items-center gap-3">
            <BarChart3 className="size-7 shrink-0 text-accent" aria-hidden="true" />
            {t('app.playerStatistics.title')}
          </h1>
        </div>
        {/* Compartir el perfil público vive aquí: es lo mismo que muestra a otros. */}
        {user && configured && (
          <PublicProfileShare profileId={user.id} nickname={getUserProfile(user).nickname} />
        )}
      </header>
      {!loaded && !error && <StatisticsSkeleton label={t('app.common.loading')} count={7} />}
      {error && (
        <p role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      )}
      {loaded && <StatisticsLedger {...loaded} />}
    </div>
  );
}

/** Resumen visual de un jugador; exportado también para el muestrario. */
export function StatisticsLedger({
  statistics,
  history,
  recent,
  winTimes,
  winMethods = [],
  voice = 'own',
}: PlayerStatisticsData & { voice?: LedgerVoice }) {
  const { t, i18n } = useTranslation();
  // Los textos que hablan de la persona cambian según de quién son las estadísticas.
  const said = (key: string, options?: Record<string, unknown>) =>
    t(
      voice === 'public' ? `app.publicProfile.ledger.${key}` : `app.playerStatistics.${key}`,
      options,
    );
  const decimal = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const formatDecimal = (value: number) => decimal.format(value);
  const formatDate = (value: string) => date.format(new Date(value));

  if (statistics.tournamentsPlayed === 0) return <LedgerEmpty message={said('empty')} />;

  const decided = statistics.wins + statistics.losses + statistics.draws;
  if (decided === 0 && statistics.roundsPlayed === 0)
    return <LedgerEmpty message={said('noRounds')} />;

  const winRate = decided
    ? Math.round(((statistics.wins + statistics.draws * 0.5) / decided) * 100)
    : 0;
  const perRound = (value: number) =>
    t('app.playerStatistics.perRound', {
      value: formatDecimal(statistics.roundsPlayed ? value / statistics.roundsPlayed : 0),
    });
  const finished = history.filter((entry) => entry.isFinal && entry.roundsPlayed > 0);
  const bestPosition = finished.length
    ? Math.min(...finished.map((entry) => entry.position))
    : undefined;
  const tournamentWins = finished.filter((entry) => entry.position === 1).length;
  const results = [
    { key: 'win', value: statistics.wins, label: t('app.common.wins') },
    { key: 'draw', value: statistics.draws, label: t('app.common.draws') },
    { key: 'loss', value: statistics.losses, label: t('app.common.losses') },
  ] as const;

  return (
    <section className="battle-ledger player-ledger" aria-label={said('title')}>
      <div className="battle-ledger__grid">
        <article className="battle-note player-note--winrate">
          <div className="battle-note__stamp">01 / {t('app.common.winRate')}</div>
          <div className="battle-note__hero-number" title={t('app.common.winRateHelp')}>
            <CountUp value={winRate} />
            <small>%</small>
          </div>
          {decided > 0 ? (
            <>
              <div className="player-results-bar" aria-hidden="true">
                {results.map(
                  (result) =>
                    result.value > 0 && (
                      <span
                        key={result.key}
                        className={`is-${result.key}`}
                        style={{ flexGrow: result.value }}
                      />
                    ),
                )}
              </div>
              <ul className="player-results-legend">
                {results.map((result) => (
                  <li key={result.key} className={`is-${result.key}`}>
                    {result.label} <strong>{result.value}</strong>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyMark message={said('noRecent')} />
          )}
        </article>

        <article className="battle-note player-note--form">
          <div className="battle-note__stamp">02 / {t('app.playerStatistics.recentForm')}</div>
          {recent.length ? (
            <>
              <ol className="player-form">
                {recent.map((result, index) => (
                  <li
                    key={index}
                    className={`is-${result.outcome}`}
                    title={`${result.tournamentName} · ${t('app.common.round', { number: result.roundNumber })}`}
                  >
                    <span aria-hidden="true">
                      {t(`app.playerStatistics.outcome.${result.outcome}`)}
                    </span>
                    <span className="sr-only">
                      {t(`app.common.${result.outcome}`)}, {result.tournamentName},{' '}
                      {t('app.common.round', { number: result.roundNumber })}
                    </span>
                  </li>
                ))}
              </ol>
              <p>
                {t('app.playerStatistics.lastResult', {
                  tournament: recent[0].tournamentName,
                  round: recent[0].roundNumber,
                })}
              </p>
            </>
          ) : (
            <EmptyMark message={said('noRecent')} />
          )}
        </article>

        <article className="battle-note player-note--tournaments">
          <div className="battle-note__stamp">
            03 / {t('app.playerStatistics.tournamentsPlayed')}
          </div>
          <strong className="battle-score">
            <CountUp value={statistics.tournamentsPlayed} />
          </strong>
          <RoundPips count={statistics.roundsPlayed} />
          <p>{t('app.playerStatistics.roundsPlayedValue', { count: statistics.roundsPlayed })}</p>
        </article>

        <article className="battle-note player-note--points">
          <div className="battle-note__stamp">04 / {t('app.playerStatistics.points')}</div>
          <strong className="battle-score">
            <CountUp value={statistics.points} />
          </strong>
          <p>{perRound(statistics.points)}</p>
        </article>

        <article className="battle-note player-note--kills">
          <div className="battle-note__stamp">05 / {t('app.playerStatistics.kills')}</div>
          <strong className="battle-score">
            <CountUp value={statistics.kills} />
          </strong>
          <KillTally count={statistics.kills} />
          <p>{perRound(statistics.kills)}</p>
        </article>

        <article className="battle-note player-note--best">
          <div className="battle-note__stamp">06 / {t('app.playerStatistics.bestResult')}</div>
          {bestPosition ? (
            <div className="player-best">
              <svg className="battle-crown" viewBox="0 0 72 42" aria-hidden="true">
                <path d="M8 8 22 22 36 5l14 17L64 8l-5 27H13L8 8Z" />
                <path d="M14 39h44" />
              </svg>
              <strong className="battle-score">#{bestPosition}</strong>
              <div>
                <p>
                  {t('app.playerStatistics.bestResultCopy', {
                    wins: tournamentWins,
                    podiums: statistics.podiums,
                  })}
                </p>
                <small>{t('app.playerStatistics.podiumsHelp')}</small>
              </div>
            </div>
          ) : (
            <EmptyMark message={said('noBestResult')} />
          )}
        </article>

        <article className="battle-note player-note--time">
          <div className="battle-note__stamp">07 / {t('app.playerStatistics.winTime')}</div>
          {winTimes?.timedWins && winTimes.averageSeconds !== undefined ? (
            <>
              <strong className="battle-score">
                {formatDuration(winTimes.averageSeconds * 1000)}
              </strong>
              <p>
                {said('winTimeCopy', {
                  fastest: formatDuration((winTimes.fastestSeconds ?? 0) * 1000),
                  count: winTimes.timedWins,
                })}
              </p>
            </>
          ) : (
            <EmptyMark message={said('noWinTime')} />
          )}
        </article>

        {/* Solo si algún organizador registró la forma de victoria en sus torneos. */}
        {winMethods.length > 0 && (
          <article className="battle-note player-note--methods">
            <div className="battle-note__stamp">08 / {said('winMethods')}</div>
            <p>
              {said('winMethodsFavorite', {
                method: t(`app.winMethods.${winMethods[0].method}`).toLocaleLowerCase(),
                wins: winMethods[0].wins,
                count: winMethods.reduce((total, entry) => total + entry.wins, 0),
              })}
            </p>
            <WinMethodBreakdown methods={winMethods} />
          </article>
        )}
      </div>

      {history.length > 0 && (
        <section className="player-history" aria-labelledby="player-history-title">
          <h2 id="player-history-title">{t('app.playerStatistics.history')}</h2>
          <ol>
            {history.map((entry) => (
              <li key={entry.id}>
                <Link to={`/t/${entry.publicSlug}`} className="player-history__row">
                  <span
                    className={`player-history__position${entry.isFinal && entry.position <= 3 && entry.roundsPlayed > 0 ? ` is-podium-${entry.position}` : ''}`}
                  >
                    <strong>{entry.roundsPlayed ? `#${entry.position}` : '—'}</strong>
                    <small>
                      {t('app.playerStatistics.positionOf', { count: entry.playerCount })}
                    </small>
                  </span>
                  <span className="player-history__name">
                    <strong>{entry.name}</strong>
                    <small>
                      {entry.format} · {formatDate(entry.createdAt)}
                      {!entry.isFinal && (
                        <em className="player-history__live">
                          {t('app.playerStatistics.provisional')}
                        </em>
                      )}
                    </small>
                  </span>
                  <span className="player-history__record" aria-label={t('app.common.outcome')}>
                    <span className="is-win">
                      {entry.wins}
                      {t('app.playerStatistics.outcome.win')}
                    </span>
                    <span className="is-draw">
                      {entry.draws}
                      {t('app.playerStatistics.outcome.draw')}
                    </span>
                    <span className="is-loss">
                      {entry.losses}
                      {t('app.playerStatistics.outcome.loss')}
                    </span>
                  </span>
                  <span className="player-history__points">
                    <strong>{entry.points}</strong>
                    <small>{t('app.common.points')}</small>
                  </span>
                  <ChevronRight aria-hidden="true" className="player-history__arrow" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}

function LedgerEmpty({ message }: { message: string }) {
  return (
    <div className="battle-ledger__empty">
      <svg viewBox="0 0 90 58" aria-hidden="true">
        <path d="M15 46 45 10l30 36M24 46h42M36 34h18" />
      </svg>
      <p>{message}</p>
    </div>
  );
}
