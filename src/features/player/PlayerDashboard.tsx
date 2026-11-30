import { useCallback, useEffect, useState } from 'react';
import { Archive, ArrowRight, Play, Swords, Table, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  loadPlayerTournamentResults,
  loadPlayerTournaments,
  type PlayerTournament,
  type PlayerTournamentResult,
} from '@/data/playerRepository';
import { loadPublicTournament } from '@/data/tournamentRepository';
import { playerSpot, type PlayerSpot } from '@/domain/playerSpot';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { FocusCardSkeleton, ListSkeleton } from '@/components/feedback/Skeleton';
import { showToast } from '@/components/ui/toast';
import { listDecks, type Deck } from '@/data/deckRepository';
import { ColorPips } from '@/components/decks/ColorPips';
import { outcomeLabel } from '@/components/tournament/outcomeLabel';
import { TournamentDeckChooser } from '@/features/decks/TournamentDeckChooser';

export function PlayerDashboard() {
  const { t, i18n } = useTranslation();
  const [tournaments, setTournaments] = useState<PlayerTournament[]>();
  const [results, setResults] = useState<Record<string, PlayerTournamentResult>>({});
  const [spots, setSpots] = useState<Record<string, PlayerSpot | undefined>>({});
  const [failed, setFailed] = useState(false);
  const [decks, setDecks] = useState<Deck[]>();
  const [choosingDeckFor, setChoosingDeckFor] = useState<PlayerTournament>();

  const load = useCallback(() => {
    let active = true;
    void loadPlayerTournaments()
      .then((items) => {
        if (!active) return;
        setTournaments(items);
        // Ronda, mesa y posición de cada torneo en curso, desde su vista pública.
        for (const item of items.filter((tournament) => tournament.status === 'activo'))
          void loadPublicTournament(item.publicSlug)
            .then((data) => {
              if (active && data)
                setSpots((current) => ({
                  ...current,
                  [item.id]: playerSpot(data, item.participantName),
                }));
            })
            .catch(() => undefined);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    // El puesto final de cada torneo es un extra: si falla, el historial se ve sin él.
    void loadPlayerTournamentResults()
      .then((items) => {
        if (active) setResults(Object.fromEntries(items.map((item) => [item.id, item])));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  const activeTournaments = tournaments?.filter((tournament) => tournament.status === 'activo');
  const history = tournaments?.filter((tournament) => tournament.status === 'finalizado') ?? [];
  const place = (rank: number) => t('app.playerDashboard.place', { rank });
  const names = (items: string[]) =>
    new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(items);

  return (
    <div className="dashboard-board player-dashboard">
      <header className="dashboard-board__header">
        <div>
          <h1 className="flex items-center gap-3">
            <Trophy className="size-7 shrink-0 text-accent" aria-hidden="true" />
            {t('app.playerDashboard.title')}
          </h1>
        </div>
      </header>
      {!tournaments && !failed && (
        <>
          <FocusCardSkeleton label={t('app.common.loading')} />
          <div className="dashboard-history">
            <ListSkeleton />
          </div>
        </>
      )}
      {failed && (
        <div className="app-inline-error player-dashboard__error" role="alert">
          <span>{t('app.playerDashboard.loadFailed')}</span>
          <Button
            type="button"
            variant="outline"
            className="app-button app-button--secondary"
            onClick={() => {
              setFailed(false);
              load();
            }}
          >
            {t('app.playerDashboard.retry')}
          </Button>
        </div>
      )}
      {tournaments && activeTournaments && (
        <>
          {activeTournaments.length ? (
            activeTournaments.map((tournament) => {
              // Ya se jugaron todas sus rondas: solo falta que el organizador lo cierre (o el
              // cierre automático, 24 horas después de la última ronda).
              const awaitingClose = tournament.completedRounds >= tournament.plannedRounds;
              const spot = spots[tournament.id];
              return (
                <section
                  key={tournament.id}
                  className="dashboard-focus"
                  aria-labelledby={`tournament-${tournament.id}-title`}
                >
                  <div>
                    <span className="dashboard-focus__icon">
                      <Play aria-hidden="true" />
                    </span>
                    <span
                      className={`dashboard-focus__status${awaitingClose ? ' is-awaiting-close' : ''}`}
                    >
                      {awaitingClose
                        ? t('app.playerDashboard.statusAwaitingClose')
                        : t('app.playerDashboard.statusActive')}
                    </span>
                    <h2 id={`tournament-${tournament.id}-title`}>{tournament.name}</h2>
                    <span className="dashboard-focus__meta">
                      {tournament.format} ·{' '}
                      {tournament.roundCount
                        ? t('app.playerDashboard.progress', {
                            current: tournament.roundCount,
                            total: tournament.plannedRounds,
                          })
                        : t('app.playerDashboard.notStarted')}
                    </span>
                    {spot && !awaitingClose && (
                      <div className="dashboard-focus__spot">
                        {spot.table ? (
                          <p>
                            <Table aria-hidden="true" />
                            <span>
                              <strong>
                                {t('app.common.table', { number: spot.table.number })}
                              </strong>{' '}
                              · {t('app.common.round', { number: spot.round?.number })}
                              <small>
                                {t('app.playerDashboard.withPlayers', {
                                  names: names(spot.table.opponents),
                                })}
                              </small>
                              {spot.table.outcome && (
                                <small>
                                  {t('app.playerDashboard.tableResult', {
                                    outcome: outcomeLabel(spot.table.outcome),
                                  })}
                                </small>
                              )}
                            </span>
                          </p>
                        ) : spot.round?.status === 'borrador' ? (
                          <p>
                            <Table aria-hidden="true" />
                            <span>
                              {t('app.playerDashboard.roundDraft', { round: spot.round.number })}
                            </span>
                          </p>
                        ) : spot.round ? (
                          <p>
                            <Table aria-hidden="true" />
                            <span>
                              {t('app.playerDashboard.waitingRound', {
                                round: spot.round.number + 1,
                              })}
                            </span>
                          </p>
                        ) : null}
                        {spot.rank !== undefined && (
                          <p>
                            <Trophy aria-hidden="true" />
                            <span>
                              {t('app.playerDashboard.standing', {
                                place: place(spot.rank),
                                count: spot.playerCount,
                                points: spot.points,
                              })}
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                    {/* Mazo del torneo: se elige o cambia hasta que empieza la primera ronda. */}
                    <span className="dashboard-focus__deck">
                      <span>{t('app.decks.deckLabel')}</span>
                      <strong>{tournament.deck?.name ?? t('app.decks.noDeck')}</strong>
                      {tournament.deck?.commander && <ColorPips colors={tournament.deck.colors} />}
                      {!tournament.deckLocked && (
                        <button
                          type="button"
                          className="dashboard-focus__deck-change"
                          onClick={() => {
                            setChoosingDeckFor(tournament);
                            if (!decks)
                              void listDecks()
                                .then(setDecks)
                                .catch(() => setDecks([]));
                          }}
                        >
                          {t(tournament.deck ? 'app.decks.change' : 'app.decks.choose')}
                        </button>
                      )}
                    </span>
                  </div>
                  <Button asChild className="app-button app-button--primary">
                    <Link to={`/t/${tournament.publicSlug}`}>
                      {t('app.playerDashboard.openTournament')}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </section>
              );
            })
          ) : (
            <section className="dashboard-join-prompt" aria-labelledby="join-prompt-title">
              <span>
                <Swords aria-hidden="true" />
              </span>
              <div>
                <h2 id="join-prompt-title">{t('app.playerDashboard.joinPrompt')}</h2>
                <p>{t('app.playerDashboard.joinPromptDescription')}</p>
              </div>
              <Button asChild className="app-button app-button--primary">
                <Link to="/unirse">{t('app.playerDashboard.join')}</Link>
              </Button>
            </section>
          )}

          <section className="dashboard-history" aria-labelledby="history-title">
            <header>
              <span>
                <Archive aria-hidden="true" />
              </span>
              <div>
                <h2 id="history-title">{t('app.playerDashboard.history')}</h2>
              </div>
            </header>
            {history.length ? (
              <div className="dashboard-history__list">
                {history.map((tournament) => {
                  const result = results[tournament.id];
                  return (
                    <Link
                      key={tournament.id}
                      to={`/t/${tournament.publicSlug}`}
                      className="dashboard-history__item"
                    >
                      <span>
                        <Trophy aria-hidden="true" />
                      </span>
                      <strong>{tournament.name}</strong>
                      <small>
                        {tournament.format}
                        {result?.position
                          ? ` · ${t('app.playerDashboard.finalStanding', {
                              place: place(result.position),
                              count: result.playerCount,
                              points: result.points,
                            })}`
                          : ''}
                      </small>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="dashboard-history__empty">{t('app.playerDashboard.emptyHistory')}</p>
            )}
          </section>
        </>
      )}
      {choosingDeckFor && (
        <Modal
          title={t('app.decks.pickTitle')}
          description={choosingDeckFor.name}
          onClose={() => setChoosingDeckFor(undefined)}
        >
          {decks ? (
            <TournamentDeckChooser
              tournamentId={choosingDeckFor.id}
              decks={decks}
              currentDeckId={choosingDeckFor.deckId}
              dismissLabel={t('app.common.cancel')}
              onDone={(changed) => {
                setChoosingDeckFor(undefined);
                if (!changed) return;
                showToast(t('app.decks.chosen'));
                void loadPlayerTournaments().then(setTournaments);
              }}
            />
          ) : (
            <div className="app-loading-note">
              <i />
              <span>{t('app.common.loading')}</span>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
