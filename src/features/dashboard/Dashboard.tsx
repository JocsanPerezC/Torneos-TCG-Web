import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { useTournaments } from '@/state/TournamentContext';
import { useAuth } from '@/state/AuthContext';
import { PlayerDashboard } from '@/features/player/PlayerDashboard';
import type { Tournament } from '@/domain/types';
import { MIN_ROUND_PLAYERS, nextStep, type NextStep } from '@/domain/nextStep';
import { standings } from '@/domain/scoring';
import { finishedAt } from '@/domain/tournamentDates';
import {
  Archive,
  BadgeCheck,
  CalendarDays,
  CircleHelp,
  Crown,
  Inbox,
  LayoutDashboard,
  Play,
  Plus,
  Repeat,
  Table,
  Trophy,
  Users,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { Badge } from '@/components/ui/Badge';
import { Notice } from '@/components/feedback/Notice';
import { FocusCardSkeleton, TicketGridSkeleton } from '@/components/feedback/Skeleton';
import { ConfirmModal } from '@/components/feedback/ConfirmModal';
import { FilterMenu, SearchField } from '@/components/ui/FilterControls';
import i18n from '@/i18n';

import { Layout } from '@/components/layout/Layout';
import { primary } from '@/components/ui/classes';

export function Dashboard({ view = 'home' }: { view?: 'home' | 'tournaments' }) {
  const { configured, isAdmin, isPlayer, user, loading } = useAuth();
  if (configured && !loading && !user) return <Navigate to="/login" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  if (isPlayer)
    return (
      <Layout>
        <PlayerDashboard />
      </Layout>
    );
  return (
    <Layout>
      <OrganizerDashboard view={view} />
    </Layout>
  );
}

/** Fecha de creación del torneo, con el día de la semana (p. ej. "sáb, 24 oct 2026"). */
const createdOn = (tournament: Tournament) =>
  i18n.t('app.dashboard.createdOn', {
    date: new Intl.DateTimeFormat(i18n.language.startsWith('en') ? 'en-US' : 'es-CR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(tournament.createdAt)),
  });

function TournamentDate({ tournament }: { tournament: Tournament }) {
  return (
    <span className="tournament-date">
      <CalendarDays aria-hidden="true" />
      {createdOn(tournament)}
    </span>
  );
}

/** Sección del torneo donde se hace el siguiente paso. */
const stepTarget = (step: NextStep) =>
  step.kind === 'players' ? 'players?invitar' : step.kind === 'close' ? 'settings' : 'rounds';

function stepDescription(step: NextStep) {
  switch (step.kind) {
    case 'players':
      return i18n.t('app.organizerDashboard.steps.players', {
        count: step.activePlayers,
        min: MIN_ROUND_PLAYERS,
      });
    case 'generate':
      return i18n.t('app.organizerDashboard.steps.generate', { round: step.round });
    case 'start':
      return i18n.t('app.organizerDashboard.steps.start', { round: step.round });
    case 'results':
      return i18n.t('app.organizerDashboard.steps.results', {
        round: step.round,
        done: step.tablesWithResults,
        total: step.tables,
      });
    case 'close':
      return i18n.t('app.organizerDashboard.steps.close');
  }
}

function stepAction(step: NextStep) {
  switch (step.kind) {
    case 'players':
      return i18n.t('app.organizerDashboard.actions.players');
    case 'generate':
      return i18n.t('app.organizerDashboard.actions.generate', { round: step.round });
    case 'start':
      return i18n.t('app.organizerDashboard.actions.start', { round: step.round });
    case 'results':
      return i18n.t('app.organizerDashboard.actions.results');
    case 'close':
      return i18n.t('app.organizerDashboard.actions.close');
  }
}

function OrganizerDashboard({ view }: { view: 'home' | 'tournaments' }) {
  const { tournaments, ready, remoteError, removeTournament } = useTournaments();
  const { user } = useAuth();
  const [tournamentToDelete, setTournamentToDelete] = useState<Tournament>();
  const [showTournamentGuide, setShowTournamentGuide] = useState(false);
  const ownTournaments = tournaments.filter((tournament) => tournament.ownerId === user?.id);
  const activeTournaments = ownTournaments.filter((tournament) => tournament.status === 'activo');
  // El torneo activo más reciente; los demás siguen en "Mis torneos".
  const featuredTournament = [...activeTournaments].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )[0];
  const step = featuredTournament ? nextStep(featuredTournament) : undefined;
  // Sin torneo en curso, el Inicio ofrece el último finalizado para repetirlo.
  const lastFinished = ownTournaments
    .filter((tournament) => tournament.status === 'finalizado')
    .sort((a, b) => finishedAt(b).localeCompare(finishedAt(a)))[0];
  const lastChampions = lastFinished
    ? standings(lastFinished).filter((row) => row.rank === 1 && row.roundsPlayed > 0)
    : [];

  // Búsqueda y filtros de "Mis torneos", en la URL para que sobrevivan a recargar.
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const statusParam = params.get('estado');
  const status = statusParam === 'activo' || statusParam === 'finalizado' ? statusParam : '';
  const formatKey = (format: string) => format.trim().toLocaleLowerCase();
  const setFilter = (name: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  const searched = ownTournaments.filter((tournament) =>
    `${tournament.name} ${tournament.format}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  // Formatos de sus torneos, sin distinguir mayúsculas; se muestra la primera escritura.
  const formats = [
    ...new Map(
      ownTournaments.map((tournament) => [formatKey(tournament.format), tournament.format.trim()]),
    ),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const formatParam = params.get('formato') ?? '';
  const format = formats.some(([key]) => key === formatParam) ? formatParam : '';
  const oldestFirst = params.get('orden') === 'antiguos';
  const visibleTournaments = searched
    .filter(
      (tournament) =>
        (!status || tournament.status === status) &&
        (!format || formatKey(tournament.format) === format),
    )
    .sort((a, b) =>
      oldestFirst ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt),
    );
  const filtering = Boolean(search || status || format);
  return (
    <div className="dashboard-board organizer-dashboard">
      <header className="dashboard-board__header">
        <div>
          <h1 className="flex items-center gap-3">
            {view === 'home' ? (
              <LayoutDashboard className="size-7 shrink-0 text-accent" aria-hidden="true" />
            ) : (
              <Trophy className="size-7 shrink-0 text-accent" aria-hidden="true" />
            )}
            {i18n.t(view === 'home' ? 'app.shell.home' : 'app.dashboard.title')}
          </h1>
        </div>
        {/* En el Inicio, crear un torneo está en la tarjeta "No hay torneos en curso". */}
        {view === 'tournaments' && (
          <Button asChild className={primary}>
            <Link to="/tournaments/new">
              <Plus aria-hidden />
              {i18n.t('app.dashboard.newTournament')}
            </Link>
          </Button>
        )}
      </header>
      {!ready && view === 'home' && <FocusCardSkeleton label={i18n.t('app.dashboard.loading')} />}
      {remoteError && (
        <div className="mb-4">
          <Notice error>{remoteError}</Notice>
        </div>
      )}
      {view === 'home' && featuredTournament && (
        <section
          className="dashboard-focus organizer-dashboard__focus"
          aria-labelledby="active-tournament-title"
        >
          <div>
            <span className="dashboard-focus__icon">
              <Play aria-hidden />
            </span>
            <p>{i18n.t('app.organizerDashboard.activeFocus')}</p>
            <h2 id="active-tournament-title">{featuredTournament.name}</h2>
            <span className="dashboard-focus__meta">
              {i18n.t('app.dashboard.playersAndRounds', {
                players: featuredTournament.players.filter((player) => player.active).length,
                rounds: `${featuredTournament.rounds.length}/${featuredTournament.plannedRounds}`,
              })}
            </span>
            <TournamentDate tournament={featuredTournament} />
            {step && (
              <span className="organizer-dashboard__step">
                <b>{i18n.t('app.organizerDashboard.nextStep')}</b> {stepDescription(step)}
              </span>
            )}
          </div>
          {step && (
            <div className="organizer-dashboard__focus-actions">
              {/* "Invitaciones y QR" sobra cuando el paso ya lleva a Jugadores, donde están. */}
              {step.kind !== 'players' && (
                <Button asChild variant="outline" className="app-button app-button--secondary">
                  <Link to={`/tournaments/${featuredTournament.id}/players?invitar`}>
                    {i18n.t('app.organizerDashboard.invitations')}
                  </Link>
                </Button>
              )}
              <Button asChild className={primary}>
                <Link to={`/tournaments/${featuredTournament.id}/${stepTarget(step)}`}>
                  {stepAction(step)}
                </Link>
              </Button>
            </div>
          )}
        </section>
      )}
      {view === 'home' && ready && !featuredTournament && (
        <section
          className="dashboard-focus organizer-dashboard__focus"
          aria-labelledby="no-active-title"
        >
          <div>
            <span className="dashboard-focus__icon">
              <Trophy aria-hidden />
            </span>
            <h2 id="no-active-title">{i18n.t('app.organizerDashboard.noActiveTitle')}</h2>
            <span className="dashboard-focus__meta">
              {i18n.t('app.organizerDashboard.noActiveDescription')}
            </span>
          </div>
          <div className="organizer-dashboard__focus-actions">
            <Button asChild variant="outline" className="app-button app-button--secondary">
              <Link to="/tournaments/new">
                <Plus aria-hidden />
                {i18n.t('app.organizerDashboard.createTournament')}
              </Link>
            </Button>
          </div>
        </section>
      )}
      {view === 'home' && ready && !featuredTournament && lastFinished && (
        <section
          className="dashboard-focus organizer-dashboard__last"
          aria-labelledby="last-tournament-title"
        >
          <div>
            <span className="dashboard-focus__icon">
              <Archive aria-hidden />
            </span>
            <p>{i18n.t('app.organizerDashboard.lastTournament')}</p>
            <h2 id="last-tournament-title">{lastFinished.name}</h2>
            <span className="dashboard-focus__meta">
              {lastFinished.format} ·{' '}
              {i18n.t('app.dashboard.playersAndRounds', {
                players: lastFinished.players.filter((player) => player.active).length,
                rounds: `${lastFinished.rounds.length}/${lastFinished.plannedRounds}`,
              })}
            </span>
            <TournamentDate tournament={lastFinished} />
            {lastChampions.length > 0 && (
              <span className="organizer-dashboard__champion">
                <Crown aria-hidden="true" />
                {i18n.t('app.organizerDashboard.champion', {
                  name: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
                    lastChampions.map((row) => row.player.name),
                  ),
                })}
              </span>
            )}
          </div>
          <div className="organizer-dashboard__focus-actions">
            <Button asChild variant="outline" className="app-button app-button--secondary">
              <Link to={`/tournaments/new?repetir=${lastFinished.id}`}>
                <Repeat aria-hidden />
                {i18n.t('app.organizerDashboard.repeat')}
              </Link>
            </Button>
          </div>
        </section>
      )}
      {view === 'tournaments' && (
        <section className="dashboard-shelf organizer-dashboard__catalog">
          {/* El título visible ya es el h1; el h2 queda para la estructura de encabezados. */}
          <h2 className="sr-only">{i18n.t('app.dashboard.title')}</h2>
          {ownTournaments.length > 0 && (
            <div className="dashboard-filters">
              <SearchField
                value={search}
                onChange={(value) => setFilter('q', value)}
                label={i18n.t('app.dashboard.filters.search')}
              />
              <div className="dashboard-filters__end">
                <span className="dashboard-filters__total" aria-live="polite">
                  {filtering
                    ? i18n.t('app.dashboard.filters.shown', {
                        shown: visibleTournaments.length,
                        total: ownTournaments.length,
                      })
                    : i18n.t('app.dashboard.filters.total', { count: ownTournaments.length })}
                </span>
                <FilterMenu
                  label={i18n.t('app.dashboard.filters.menu')}
                  active={Boolean(status || format || oldestFirst)}
                  clearLabel={i18n.t('app.dashboard.filters.clear')}
                  onClear={() => setParams(search ? { q: search } : {}, { replace: true })}
                  groups={[
                    {
                      name: 'estado',
                      label: i18n.t('app.dashboard.filters.status'),
                      value: status,
                      onChange: (value) => setFilter('estado', value),
                      options: [
                        {
                          value: '',
                          label: i18n.t('app.dashboard.filters.allStatuses'),
                          count: searched.filter(
                            (tournament) => !format || formatKey(tournament.format) === format,
                          ).length,
                        },
                        ...(['activo', 'finalizado'] as const).map((value) => ({
                          value,
                          label: i18n.t(
                            value === 'activo' ? 'app.dashboard.active' : 'app.dashboard.finished',
                          ),
                          count: searched.filter(
                            (tournament) =>
                              tournament.status === value &&
                              (!format || formatKey(tournament.format) === format),
                          ).length,
                        })),
                      ],
                    },
                    // El formato solo aparece si hay torneos de más de un formato.
                    ...(formats.length > 1
                      ? [
                          {
                            name: 'formato',
                            label: i18n.t('app.dashboard.filters.format'),
                            value: format,
                            onChange: (value: string) => setFilter('formato', value),
                            options: [
                              {
                                value: '',
                                label: i18n.t('app.dashboard.filters.allFormats'),
                                count: searched.filter(
                                  (tournament) => !status || tournament.status === status,
                                ).length,
                              },
                              ...formats.map(([key, label]) => ({
                                value: key,
                                label,
                                count: searched.filter(
                                  (tournament) =>
                                    formatKey(tournament.format) === key &&
                                    (!status || tournament.status === status),
                                ).length,
                              })),
                            ],
                          },
                        ]
                      : []),
                    {
                      name: 'orden',
                      label: i18n.t('app.dashboard.filters.sort'),
                      value: oldestFirst ? 'antiguos' : '',
                      onChange: (value) => setFilter('orden', value),
                      options: [
                        { value: '', label: i18n.t('app.dashboard.filters.newest') },
                        { value: 'antiguos', label: i18n.t('app.dashboard.filters.oldest') },
                      ],
                    },
                  ]}
                />
              </div>
            </div>
          )}
          {!ready ? (
            <TicketGridSkeleton label={i18n.t('app.dashboard.loading')} />
          ) : ownTournaments.length === 0 ? (
            <div className="app-empty-state">
              <span>
                <Inbox aria-hidden />
              </span>
              <p>{i18n.t('app.dashboard.noTournaments')}</p>
            </div>
          ) : filtering && visibleTournaments.length === 0 ? (
            <div className="app-empty-state">
              <span>
                <Inbox aria-hidden />
              </span>
              <p>{i18n.t('app.dashboard.filters.noMatches')}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="app-button app-button--secondary"
                onClick={() => setParams({}, { replace: true })}
              >
                {i18n.t('app.dashboard.filters.clear')}
              </Button>
            </div>
          ) : (
            (['activo', 'finalizado'] as const).map((shelfStatus) => {
              const sectionTournaments = visibleTournaments.filter(
                (tournament) => tournament.status === shelfStatus,
              );
              if (!sectionTournaments.length) return null;
              const SectionIcon = shelfStatus === 'activo' ? Play : Archive;
              return (
                <section key={shelfStatus} className="dashboard-shelf">
                  <header>
                    <span>
                      <SectionIcon size={14} aria-hidden />
                    </span>
                    <h3>
                      {shelfStatus === 'activo'
                        ? i18n.t('app.dashboard.active')
                        : i18n.t('app.dashboard.finished')}
                    </h3>
                  </header>
                  <div className="dashboard-shelf__grid">
                    {sectionTournaments.map((tournament) => (
                      <article key={tournament.id} className="tournament-ticket">
                        <Link
                          to={`/tournaments/${tournament.id}`}
                          className="tournament-ticket__link"
                        >
                          <div className="tournament-ticket__top">
                            <span>{tournament.format}</span>
                            <Badge>{tournament.status}</Badge>
                          </div>
                          <strong>{tournament.name}</strong>
                          <p>
                            {i18n.t('app.dashboard.playersAndRounds', {
                              players: tournament.players.filter((player) => player.active).length,
                              rounds: `${tournament.rounds.length}/${tournament.plannedRounds}`,
                            })}
                          </p>
                          <TournamentDate tournament={tournament} />
                        </Link>
                        <div className="tournament-ticket__bottom">
                          <div
                            className="round-pips"
                            aria-label={i18n.t('app.dashboard.playersAndRounds', {
                              players: tournament.players.filter((player) => player.active).length,
                              rounds: `${tournament.rounds.length}/${tournament.plannedRounds}`,
                            })}
                          >
                            {Array.from({ length: tournament.plannedRounds }, (_, round) => (
                              <i
                                className={round < tournament.rounds.length ? 'is-done' : ''}
                                key={round}
                              />
                            ))}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="app-action-delete"
                            onClick={(event) => {
                              event.stopPropagation();
                              setTournamentToDelete(tournament);
                            }}
                          >
                            {i18n.t('app.common.delete')}
                          </Button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </section>
      )}
      {tournamentToDelete && (
        <ConfirmModal
          title={i18n.t('app.dashboard.deleteTitle')}
          description={i18n.t('app.dashboard.deleteDescription', {
            name: tournamentToDelete.name,
          })}
          confirmLabel={i18n.t('app.dashboard.deleteTitle')}
          destructive
          onClose={() => setTournamentToDelete(undefined)}
          onConfirm={() => {
            const target = tournamentToDelete;
            setTournamentToDelete(undefined);
            // El aviso de éxito sale solo si la base confirmó el borrado; si falla, se ve el motivo.
            void removeTournament(target.id).then((deleted) => {
              if (deleted) showToast(i18n.t('app.tournament.tournamentDeleted'));
            });
          }}
        />
      )}
      <Button
        type="button"
        variant="outline"
        className="tournament-guide-button"
        aria-label={i18n.t('app.tournamentGuide.open')}
        onClick={() => setShowTournamentGuide(true)}
      >
        <CircleHelp size={20} aria-hidden />
        <span>{i18n.t('app.tournamentGuide.open')}</span>
      </Button>
      {showTournamentGuide && (
        <Modal
          title={i18n.t('app.tournamentGuide.title')}
          description={i18n.t('app.tournamentGuide.description')}
          dialogClassName="tournament-guide-dialog"
          onClose={() => setShowTournamentGuide(false)}
        >
          <ul className="tournament-guide__list">
            <li className="tournament-guide__item">
              <span className="tournament-guide__icon">
                <Users size={18} aria-hidden />
              </span>
              <div>
                <h3>{i18n.t('app.tournamentGuide.manualPlayers.title')}</h3>
                <p>{i18n.t('app.tournamentGuide.manualPlayers.description')}</p>
              </div>
            </li>
            <li className="tournament-guide__item">
              <span className="tournament-guide__icon">
                <BadgeCheck size={18} aria-hidden />
              </span>
              <div>
                <h3>{i18n.t('app.tournamentGuide.accountPlayers.title')}</h3>
                <p>{i18n.t('app.tournamentGuide.accountPlayers.description')}</p>
              </div>
            </li>
            <li className="tournament-guide__item">
              <span className="tournament-guide__icon">
                <Table size={18} aria-hidden />
              </span>
              <div>
                <h3>{i18n.t('app.tournamentGuide.rounds.title')}</h3>
                <p>{i18n.t('app.tournamentGuide.rounds.description')}</p>
              </div>
            </li>
            <li className="tournament-guide__item">
              <span className="tournament-guide__icon">
                <Trophy size={18} aria-hidden />
              </span>
              <div>
                <h3>{i18n.t('app.tournamentGuide.standings.title')}</h3>
                <p>{i18n.t('app.tournamentGuide.standings.description')}</p>
              </div>
            </li>
          </ul>
          <div className="mt-5 flex justify-end">
            <Button type="button" className={primary} onClick={() => setShowTournamentGuide(false)}>
              {i18n.t('app.tournamentGuide.close')}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
