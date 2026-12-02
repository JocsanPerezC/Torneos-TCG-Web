import { Link } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { useTournaments } from '@/state/TournamentContext';
import { Crown, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { stepAction, stepDescription, stepTarget } from '@/components/tournament/nextStepCopy';
import { nextStep } from '@/domain/nextStep';
import { tournamentWinners } from '@/domain/playerSpot';
import { finishedAt } from '@/domain/tournamentDates';
import type { Tournament } from '@/domain/types';
import i18n from '@/i18n';

import { Current } from '@/features/tournaments/currentTournament';
import { PublicLinkPanel } from '@/features/tournaments/components/PublicLinkPanel';
import { field, primary } from '@/components/ui/classes';

export function Overview() {
  return <OverviewBoard tournament={Current()} />;
}

/**
 * Resumen del torneo: arriba qué toca hacer (o el campeón, si terminó) y unas cifras; debajo la
 * información del torneo y el enlace de la vista pública. Exportado para el muestrario.
 */
export function OverviewBoard({ tournament }: { tournament: Tournament }) {
  const finished = tournament.status === 'finalizado';
  const step = finished ? undefined : nextStep(tournament);
  const stats = [
    {
      key: 'players',
      value: tournament.players.filter((player) => player.active).length,
      label: i18n.t('app.tournament.activePlayers'),
    },
    {
      key: 'rounds',
      value: `${tournament.rounds.length}/${tournament.plannedRounds}`,
      label: i18n.t('app.tournament.rounds'),
    },
    ...(step?.kind === 'results'
      ? [
          {
            key: 'tables',
            value: `${step.tablesWithResults}/${step.tables}`,
            label: i18n.t('app.tournament.tablesWithResults'),
          },
        ]
      : []),
  ];
  return (
    <div className="overview">
      <section className="overview-board" aria-labelledby="overview-title">
        <h2 id="overview-title" className="sr-only">
          {i18n.t('app.tournament.overview')}
        </h2>
        {finished ? (
          <FinishedStrip tournament={tournament} />
        ) : (
          step && (
            <div className="overview-next">
              <div>
                <p>
                  <b>{i18n.t('app.organizerDashboard.nextStep')}</b> {stepDescription(step)}
                </p>
                <RoundsProgress tournament={tournament} />
              </div>
              <Button asChild className={primary}>
                <Link to={`/tournaments/${tournament.id}/${stepTarget(step)}`}>
                  {stepAction(step)}
                </Link>
              </Button>
            </div>
          )
        )}
        <ul className="overview-stats">
          {stats.map((stat) => (
            <li key={stat.key}>
              <b>{stat.value}</b>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="overview-columns">
        <TournamentInformation tournament={tournament} />
        <PublicLinkPanel
          name={tournament.name}
          publicSlug={tournament.publicSlug}
          className="overview-card"
        />
      </div>
    </div>
  );
}

/** Una barra por ronda planificada: completada, en curso o pendiente. */
function RoundsProgress({ tournament }: { tournament: Tournament }) {
  const done = tournament.rounds.filter((round) => round.status === 'completada').length;
  return (
    <ol
      className="overview-rounds"
      aria-label={i18n.t('app.tournament.roundsProgress', {
        done,
        total: tournament.plannedRounds,
      })}
    >
      {Array.from({ length: tournament.plannedRounds }, (_, index) => {
        const round = tournament.rounds.find((item) => item.number === index + 1);
        const state =
          round?.status === 'completada' ? 'is-done' : round ? 'is-current' : 'is-pending';
        return <li key={index} className={state} />;
      })}
    </ol>
  );
}

/** Torneo terminado: campeón (o campeones empatados), fecha y enlace a la clasificación. */
function FinishedStrip({ tournament }: { tournament: Tournament }) {
  const winners = tournamentWinners(tournament);
  const date = new Intl.DateTimeFormat(i18n.language.startsWith('en') ? 'en-US' : 'es-CR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(finishedAt(tournament)));
  return (
    <div className="overview-next overview-next--finished">
      <div className="overview-next__champion">
        <Crown aria-hidden="true" />
        <div>
          <strong>
            {winners.length
              ? i18n.t('app.organizerDashboard.champion', {
                  name: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(winners),
                })
              : i18n.t('app.tournament.finishedTitle')}
          </strong>
          <span>{i18n.t('app.tournament.finishedOn', { date })}</span>
        </div>
      </div>
      <Button asChild className={primary}>
        <Link to={`/tournaments/${tournament.id}/standings`}>
          {i18n.t('app.tournament.viewStandings')}
        </Link>
      </Button>
    </div>
  );
}

function TournamentInformation({ tournament }: { tournament: Tournament }) {
  const { updateTournament } = useTournaments();
  const [information, setInformation] = useState(tournament.information);
  const [saved, setSaved] = useState(false);
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateTournament(tournament.id, { information: information.trim() });
    setSaved(true);
    showToast(i18n.t('app.tournament.informationSaved'));
  }
  return (
    <section className="notice-board overview-card">
      <header>
        <span>
          <Info size={16} aria-hidden />
        </span>
        <div>
          <h2 id="tournament-information-title">{i18n.t('app.tournament.information')}</h2>
          <p>{i18n.t('app.tournament.informationHelp')}</p>
        </div>
      </header>
      <form onSubmit={save}>
        <textarea
          aria-labelledby="tournament-information-title"
          value={information}
          onChange={(event) => {
            setInformation(event.target.value);
            setSaved(false);
          }}
          disabled={tournament.status === 'finalizado'}
          maxLength={2000}
          rows={4}
          className={`${field} resize-y`}
          placeholder={i18n.t('app.tournament.informationPlaceholder')}
        />
        <div className="notice-board__actions">
          <span>{information.length}/2000</span>
          <Button
            disabled={tournament.status === 'finalizado'}
            variant="outline"
            className="app-button app-button--secondary"
          >
            {i18n.t('app.tournament.saveInformation')}
          </Button>
        </div>
        {saved && (
          <p className="notice-board__saved">{i18n.t('app.tournament.informationSaved')}</p>
        )}
      </form>
    </section>
  );
}
