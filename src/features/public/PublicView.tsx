import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/state/AuthContext';
import { loadPublicTournament } from '@/data/tournamentRepository';
import { loadPlayerTournaments } from '@/data/playerRepository';
import { findParticipant, tournamentWinners } from '@/domain/playerSpot';
import type { Tournament } from '@/domain/types';
import { ArrowLeft, Droplets, Hourglass, Info, RefreshCw, SearchX } from 'lucide-react';
import { tournamentStatistics, winMethodStatistics } from '@/domain/statistics';
import { standings } from '@/domain/scoring';
import { formatDuration, podDuration } from '@/domain/timing';
import { BattleLedger } from '@/components/tournament/BattleLedger';
import { Badge } from '@/components/ui/Badge';
import { RoundTimer } from '@/components/tournament/RoundTimer';
import { outcomeLabel } from '@/components/tournament/outcomeLabel';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton, SkeletonRegion } from '@/components/feedback/Skeleton';
import { StandingsPodium } from '@/components/tournament/StandingsPodium';
import { StandingsTable } from '@/components/tournament/StandingsTable';
import { WinMethodTag } from '@/components/tournament/WinMethodField';
import { TournamentRuleTags } from '@/components/tournament/TournamentRuleTags';
import { ShareButton } from '@/components/ui/ShareButton';
import { primary } from '@/components/ui/classes';
import { publicAppUrl } from '@/lib/publicUrl';
import i18n from '@/i18n';

export function PublicView() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { user, isPlayer } = useAuth();
  const [tournament, setTournament] = useState<Tournament>();
  const [loading, setLoading] = useState(true);
  // Nombre con el que el jugador con sesión está inscrito, para marcar su fila y su mesa.
  const [youName, setYouName] = useState<string>();
  // Hora de la última carga. La vista no se actualiza sola: el botón «Actualizar» la recarga.
  const [loadedAt, setLoadedAt] = useState<Date>();
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    let active = true;
    void loadPublicTournament(slug ?? '')
      .then((data) => {
        if (!active) return;
        setTournament(data);
        setLoadedAt(new Date());
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setTournament(await loadPublicTournament(slug ?? ''));
      setLoadedAt(new Date());
    } catch {
      // Sin conexión: se queda lo que ya estaba en pantalla.
    } finally {
      setRefreshing(false);
    }
  }, [slug]);
  const tournamentId = tournament?.id;
  useEffect(() => {
    if (!user || !isPlayer || !tournamentId) return;
    let active = true;
    void loadPlayerTournaments()
      .then((items) => {
        if (active) setYouName(items.find((item) => item.id === tournamentId)?.participantName);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user, isPlayer, tournamentId]);
  if (loading) return <PublicViewSkeleton />;
  if (!tournament)
    return (
      <main className="public-scoreboard public-scoreboard--status">
        <div className="app-empty-state">
          <span aria-hidden>
            <SearchX />
          </span>
          <p>{i18n.t('app.public.unavailable')}</p>
          <Link to={user ? '/dashboard' : '/'} className="app-button app-button--secondary">
            {i18n.t(user ? 'app.public.back' : 'app.public.goHome')}
          </Link>
        </div>
      </main>
    );
  const round =
    tournament.rounds.find((item) => item.id === searchParams.get('round')) ??
    tournament.rounds.at(-1);
  const viewParam = searchParams.get('view');
  // `podium` es el nombre anterior de la clasificación: los enlaces viejos siguen funcionando.
  // Sin vista elegida, un torneo terminado abre en la clasificación.
  const view =
    viewParam === 'standings' || viewParam === 'podium'
      ? 'standings'
      : viewParam === 'statistics' || viewParam === 'round'
        ? viewParam
        : tournament.status === 'finalizado'
          ? 'standings'
          : 'round';
  const publicPath = (targetView: typeof view, roundId = round?.id) => {
    const params = new URLSearchParams({ view: targetView });
    if (roundId) params.set('round', roundId);
    return `/t/${tournament.publicSlug}?${params.toString()}`;
  };
  const names = Object.fromEntries(tournament.players.map((player) => [player.id, player.name]));
  const avatars = Object.fromEntries(
    tournament.players.map((player) => [player.id, player.avatarUrl]),
  );
  const rows = standings(tournament);
  const tracksKills = tournament.tracksKills !== false;
  const tracksFirstBlood = tournament.tracksFirstBlood === true;
  const youId = youName ? findParticipant(tournament, youName)?.id : undefined;
  const winners = tournamentWinners(tournament);
  const status =
    tournament.status === 'finalizado'
      ? winners.length
        ? i18n.t('app.public.finishedWinner', {
            count: winners.length,
            names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(winners),
          })
        : i18n.t('app.public.finished')
      : tournament.rounds.length
        ? i18n.t('app.public.inProgress', {
            round: tournament.rounds.length,
            total: tournament.plannedRounds,
          })
        : i18n.t('app.public.notStarted');
  return (
    <main className="public-scoreboard">
      <div className="public-scoreboard__wrap">
        {/* Navegación de la página, fuera de la tarjeta del torneo. */}
        <div className="public-scoreboard__toolbar">
          <Link to={user ? '/dashboard' : '/'} className="public-scoreboard__back">
            <ArrowLeft size={16} aria-hidden />
            {i18n.t(user ? 'app.public.back' : 'app.public.goHome')}
          </Link>
          <div className="public-scoreboard__refresh">
            {loadedAt && (
              <span aria-live="polite">
                {i18n.t('app.public.updatedAt', {
                  time: loadedAt.toLocaleTimeString(i18n.language, {
                    hour: 'numeric',
                    minute: '2-digit',
                  }),
                })}
              </span>
            )}
            <button
              type="button"
              className="app-button app-button--secondary"
              disabled={refreshing}
              onClick={() => void refresh()}
            >
              <RefreshCw size={16} aria-hidden className={refreshing ? 'animate-spin' : ''} />
              {i18n.t(refreshing ? 'app.public.refreshing' : 'app.public.refresh')}
            </button>
            <ShareButton
              url={publicAppUrl(`/t/${tournament.publicSlug}`)}
              title={tournament.name}
              className={primary}
            />
          </div>
        </div>
        <header className="public-scoreboard__masthead">
          <h1>{tournament.name}</h1>
          <span>
            {tournament.format} · <strong>{status}</strong>
          </span>
          <TournamentRuleTags tournament={tournament} />
        </header>
        {tournament.information && (
          <section className="public-scoreboard__notice">
            <Info aria-hidden />
            <div>
              <h2>{i18n.t('app.tournament.information')}</h2>
              <p>{tournament.information}</p>
            </div>
          </section>
        )}
        <nav className="public-scoreboard__view-nav" aria-label={i18n.t('app.public.sections')}>
          {(
            [
              ['round', i18n.t('app.public.currentRound')],
              ['standings', i18n.t('app.public.standings')],
              ['statistics', i18n.t('app.public.statistics')],
            ] as const
          ).map(([targetView, label]) => (
            <Link
              key={targetView}
              to={publicPath(targetView)}
              className={view === targetView ? 'is-current' : undefined}
              aria-current={view === targetView ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {view === 'round' && tournament.rounds.length > 1 && (
          <nav className="public-round-picker" aria-label={i18n.t('app.public.rounds')}>
            {tournament.rounds.map((item) => (
              <Link
                key={item.id}
                to={publicPath('round', item.id)}
                className={item.id === round?.id ? 'is-current' : undefined}
                aria-current={item.id === round?.id ? 'page' : undefined}
              >
                {i18n.t('app.common.round', { number: item.number })}
              </Link>
            ))}
          </nav>
        )}
        {view === 'round' &&
          (round ? (
            <section className="public-round">
              <header>
                <div className="public-round__heading">
                  <p>{i18n.t('app.common.round', { number: round.number })}</p>
                  <Badge>{round.status}</Badge>
                </div>
                <RoundTimer round={round} />
              </header>
              <div className="public-round__tables">
                {round.pods.map((pod) => (
                  <article
                    className={`public-table${tracksFirstBlood ? ' public-table--first-blood' : ''}`}
                    key={pod.id}
                  >
                    <h3>
                      {i18n.t('app.common.table', { number: pod.number })}
                      {podDuration(round, pod) !== undefined && (
                        <small className="public-table__time">
                          {i18n.t('app.tournament.finishedIn', {
                            time: formatDuration(podDuration(round, pod)!),
                          })}
                        </small>
                      )}
                    </h3>
                    <div>
                      {pod.playerIds.map((playerId) => {
                        const result = pod.results?.find((item) => item.playerId === playerId);
                        return (
                          <section key={playerId}>
                            <Avatar
                              name={names[playerId] ?? ''}
                              src={avatars[playerId]}
                              className="public-table__avatar"
                            />
                            <strong>
                              {names[playerId]}
                              {playerId === youId && (
                                <span className="you-tag">{i18n.t('app.tournament.you')}</span>
                              )}
                            </strong>
                            {result ? (
                              <>
                                <b>
                                  {result.points} <small>{i18n.t('app.common.points')}</small>
                                </b>
                                {tracksKills && <em>{result.kills} ☠</em>}
                                {/* Solo quien hizo la primera sangre lleva el ícono, junto a las kills. */}
                                {tracksFirstBlood && result.firstBlood && (
                                  <Droplets
                                    role="img"
                                    className="public-table__first-blood"
                                    aria-label={i18n.t('app.common.firstBlood')}
                                  >
                                    <title>{i18n.t('app.common.firstBlood')}</title>
                                  </Droplets>
                                )}
                                <i
                                  className={`public-outcome public-outcome--${result.outcome ?? 'pending'}`}
                                >
                                  {outcomeLabel(result.outcome)}
                                </i>
                                {tournament.tracksWinMethod &&
                                  result.outcome === 'win' &&
                                  result.winMethod && <WinMethodTag method={result.winMethod} />}
                              </>
                            ) : (
                              <i className="public-outcome public-outcome--pending">
                                {i18n.t('app.common.noResults')}
                              </i>
                            )}
                          </section>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <section className="app-empty-state">
              <span aria-hidden>
                <Hourglass />
              </span>
              <p>{i18n.t('app.public.firstRound')}</p>
            </section>
          ))}
        {view === 'standings' &&
          (rows.length > 0 ? (
            <section className="public-podium" aria-labelledby="public-standings-title">
              <h2 id="public-standings-title">{i18n.t('app.public.standings')}</h2>
              <StandingsPodium rows={rows} tracksKills={tracksKills} />
              <StandingsTable
                rows={rows}
                tracksKills={tracksKills}
                tracksFirstBlood={tracksFirstBlood}
                youId={youId}
                className="public-podium__standings"
              />
            </section>
          ) : (
            <section className="app-empty-state">
              <span aria-hidden>
                <Hourglass />
              </span>
              <p>{i18n.t('app.public.firstRound')}</p>
            </section>
          ))}
        {view === 'statistics' && (
          <section className="public-scoreboard__statistics">
            <BattleLedger
              statistics={tournamentStatistics(tournament)}
              winMethods={winMethodStatistics(tournament)}
              tracksKills={tracksKills}
              tracksFirstBlood={tracksFirstBlood}
            />
          </section>
        )}
      </div>
    </main>
  );
}

/** Encabezado, pestañas y mesas mientras llega el torneo. */
function PublicViewSkeleton() {
  return (
    <main className="public-scoreboard">
      <SkeletonRegion label={i18n.t('app.public.loading')} className="public-scoreboard__wrap">
        <div className="app-skeleton-card">
          <Skeleton width="5rem" />
          <Skeleton width="9rem" />
          <Skeleton variant="title" width="55%" />
          <Skeleton variant="pill" />
        </div>
        <div className="app-skeleton-card__row public-scoreboard__skeleton-nav">
          <Skeleton variant="pill" width="7rem" />
          <Skeleton variant="pill" width="6rem" />
          <Skeleton variant="pill" width="7rem" />
        </div>
        <div className="public-round__tables">
          {Array.from({ length: 4 }, (_, table) => (
            <div key={table} className="app-skeleton-card">
              <Skeleton variant="title" width="40%" />
              {Array.from({ length: 4 }, (_, seat) => (
                <Skeleton key={seat} width={seat % 2 ? '65%' : '80%'} />
              ))}
            </div>
          ))}
        </div>
      </SkeletonRegion>
    </main>
  );
}
