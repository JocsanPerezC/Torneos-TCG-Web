import { Link } from 'react-router-dom';
import { WinMethodBreakdown } from '@/features/tournaments/components/WinMethodBreakdown';
import { WinMethodTag } from '@/features/tournaments/components/WinMethodField';
import { BarChart3, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/state/AuthContext';
import { useTournaments } from '@/state/TournamentContext';
import type { Tournament } from '@/domain/types';
import { organizerStatistics } from '@/domain/organizerStatistics';
import { Notice } from '@/components/feedback/Notice';
import { CountUp, RoundPips } from '@/features/tournaments/components/BattleGlyphs';
import { ColorPips } from '@/features/decks/ColorPips';
import { StatisticsSkeleton } from '@/components/feedback/Skeleton';

/** Estadísticas del organizador: se calculan con sus torneos, ya cargados en la app. */
export function OrganizerStatisticsPage() {
  const { t } = useTranslation();
  const { tournaments, ready, remoteError } = useTournaments();
  const { user } = useAuth();
  const own = tournaments.filter((tournament) => tournament.ownerId === user?.id);
  return (
    <div className="dashboard-board player-statistics organizer-statistics">
      <header className="dashboard-board__header">
        <div>
          <h1 className="flex items-center gap-3">
            <BarChart3 className="size-7 shrink-0 text-accent" aria-hidden="true" />
            {t('app.organizerStatistics.title')}
          </h1>
        </div>
      </header>
      {!ready && <StatisticsSkeleton label={t('app.common.loading')} count={4} />}
      {remoteError && (
        <div className="mb-4">
          <Notice error>{remoteError}</Notice>
        </div>
      )}
      {ready && <OrganizerStatisticsLedger tournaments={own} />}
    </div>
  );
}

/** Resumen visual de los torneos de un organizador; exportado también para el muestrario. */
export function OrganizerStatisticsLedger({ tournaments }: { tournaments: Tournament[] }) {
  const { t, i18n } = useTranslation();
  const decimal = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (tournaments.length === 0)
    return (
      <div className="battle-ledger__empty">
        <svg viewBox="0 0 90 58" aria-hidden="true">
          <path d="M15 46 45 10l30 36M24 46h42M36 34h18" />
        </svg>
        <p>{t('app.organizerStatistics.empty')}</p>
      </div>
    );

  const stats = organizerStatistics(tournaments);
  const record = (wins: number, draws: number, losses: number) => (
    <span className="player-history__record" aria-label={t('app.common.outcome')}>
      <span className="is-win">
        {wins}
        {t('app.playerStatistics.outcome.win')}
      </span>
      <span className="is-draw">
        {draws}
        {t('app.playerStatistics.outcome.draw')}
      </span>
      <span className="is-loss">
        {losses}
        {t('app.playerStatistics.outcome.loss')}
      </span>
    </span>
  );

  return (
    <section
      className="battle-ledger player-ledger"
      aria-label={t('app.organizerStatistics.title')}
    >
      <div className="battle-ledger__grid">
        <article className="battle-note organizer-note--tournaments">
          <div className="battle-note__stamp">01 / {t('app.organizerStatistics.tournaments')}</div>
          <strong className="battle-score">
            <CountUp value={stats.tournaments} />
          </strong>
          <p>
            {t('app.organizerStatistics.tournamentsCopy', {
              active: stats.active,
              finished: stats.finished,
            })}
          </p>
        </article>
        <article className="battle-note organizer-note--players">
          <div className="battle-note__stamp">02 / {t('app.organizerStatistics.players')}</div>
          <strong className="battle-score">
            <CountUp value={stats.players} />
          </strong>
          <p>{t('app.organizerStatistics.playersCopy')}</p>
        </article>
        <article className="battle-note organizer-note--rounds">
          <div className="battle-note__stamp">03 / {t('app.organizerStatistics.rounds')}</div>
          <strong className="battle-score">
            <CountUp value={stats.rounds} />
          </strong>
          <RoundPips count={stats.rounds} />
        </article>
        <article className="battle-note organizer-note--tables">
          <div className="battle-note__stamp">04 / {t('app.organizerStatistics.tables')}</div>
          <strong className="battle-score">
            <CountUp value={stats.tables} />
          </strong>
          <p>
            {t('app.organizerStatistics.tablesCopy', {
              value: decimal.format(stats.rounds ? stats.tables / stats.rounds : 0),
            })}
          </p>
        </article>
      </div>

      <section className="player-history" aria-labelledby="organizer-champions-title">
        <h2 id="organizer-champions-title">{t('app.organizerStatistics.champions')}</h2>
        {stats.champions.length === 0 ? (
          <p className="organizer-statistics__empty">
            {t('app.organizerStatistics.championsEmpty')}
          </p>
        ) : (
          <ol>
            {stats.champions.map(({ tournament, winners, finishedAt }) => {
              const winner = winners[0];
              return (
                <li key={tournament.id}>
                  <Link to={`/t/${tournament.publicSlug}`} className="player-history__row">
                    <span className="player-history__position is-podium-1">
                      <strong>#1</strong>
                      <small>
                        {t('app.playerStatistics.positionOf', {
                          count: tournament.players.length,
                        })}
                      </small>
                    </span>
                    <span className="player-history__name">
                      <strong>
                        {new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
                          winners.map((row) => row.player.name),
                        )}
                      </strong>
                      <small>
                        {tournament.name} · {date.format(new Date(finishedAt))}
                      </small>
                    </span>
                    {record(winner.wins, winner.draws, winner.losses)}
                    <span className="player-history__points">
                      <strong>{winner.points}</strong>
                      <small>{t('app.common.points')}</small>
                    </span>
                    <ChevronRight aria-hidden="true" className="player-history__arrow" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="player-history" aria-labelledby="organizer-regulars-title">
        <h2 id="organizer-regulars-title">{t('app.organizerStatistics.regulars')}</h2>
        <ol>
          {stats.regulars.map((regular, index) => (
            <li key={regular.key}>
              <div className="player-history__row">
                <span className="player-history__position">
                  <strong>#{index + 1}</strong>
                </span>
                <span className="player-history__name">
                  <strong>{regular.player.name}</strong>
                  <small>
                    {regular.titles
                      ? t('app.organizerStatistics.titles', { count: regular.titles })
                      : t('app.organizerStatistics.noTitles')}
                  </small>
                </span>
                {record(regular.wins, regular.draws, regular.losses)}
                <span className="player-history__points">
                  <strong>{regular.tournaments}</strong>
                  <small>
                    {t('app.organizerStatistics.tournamentsUnit', { count: regular.tournaments })}
                  </small>
                </span>
                <span aria-hidden="true" />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="player-history" aria-labelledby="organizer-commanders-title">
        <h2 id="organizer-commanders-title">{t('app.organizerStatistics.commanders')}</h2>
        <p className="organizer-statistics__help">{t('app.organizerStatistics.commandersHelp')}</p>
        {stats.commanders.length === 0 ? (
          <p className="organizer-statistics__empty">
            {t('app.organizerStatistics.commandersEmpty')}
          </p>
        ) : (
          <ol>
            {stats.commanders.map((commander) => (
              <li key={commander.name}>
                <div className="player-history__row">
                  <span className="player-history__position organizer-statistics__art">
                    {commander.image ? (
                      <img src={commander.image} alt="" loading="lazy" />
                    ) : (
                      <ColorPips colors={commander.colors} />
                    )}
                  </span>
                  <span className="player-history__name">
                    <strong>{commander.name}</strong>
                    <small>
                      {commander.image && <ColorPips colors={commander.colors} />}
                      {t('app.organizerStatistics.registrations', {
                        count: commander.registrations,
                      })}{' '}
                      · {t('app.organizerStatistics.tablesUnit', { count: commander.tables })}
                    </small>
                  </span>
                  {record(commander.wins, commander.draws, commander.losses)}
                  <span className="player-history__points">
                    <strong>
                      {commander.winRate === undefined ? '—' : `${commander.winRate}%`}
                    </strong>
                    <small>{t('app.common.winRate')}</small>
                  </span>
                  <span aria-hidden="true" />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="player-history" aria-labelledby="organizer-win-methods-title">
        <h2 id="organizer-win-methods-title">{t('app.organizerStatistics.winMethods')}</h2>
        <p className="organizer-statistics__help">{t('app.organizerStatistics.winMethodsHelp')}</p>
        {stats.winMethods.length === 0 ? (
          <p className="organizer-statistics__empty">
            {t('app.organizerStatistics.winMethodsEmpty')}
          </p>
        ) : (
          <div className="organizer-statistics__methods">
            <WinMethodBreakdown methods={stats.winMethods} />
          </div>
        )}
        {stats.commanderWinMethods.length > 0 && (
          <>
            <h3 className="organizer-statistics__subtitle">
              {t('app.organizerStatistics.commanderMethods')}
            </h3>
            <ol>
              {stats.commanderWinMethods.map((commander) => (
                <li key={commander.name}>
                  <div className="player-history__row">
                    <span className="player-history__position organizer-statistics__art">
                      {commander.image ? (
                        <img src={commander.image} alt="" loading="lazy" />
                      ) : (
                        <ColorPips colors={commander.colors} />
                      )}
                    </span>
                    <span className="player-history__name">
                      <strong>{commander.name}</strong>
                      <small>
                        {t('app.organizerStatistics.commanderMethodValue', {
                          wins: commander.wins,
                          count: commander.total,
                          by: t(`app.winMethods.by.${commander.method}`),
                        })}
                      </small>
                    </span>
                    <WinMethodTag method={commander.method} />
                    <span className="player-history__points">
                      <strong>
                        {commander.wins}/{commander.total}
                      </strong>
                      <small>{t('app.winMethods.winsUnit', { count: commander.total })}</small>
                    </span>
                    <span aria-hidden="true" />
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </section>
  );
}
