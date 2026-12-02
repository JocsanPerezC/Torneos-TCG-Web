import { GitBranch, Table, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Metric } from '@/components/ui/Metric';
import { panel } from '@/components/ui/classes';
import type { Tournament } from '@/domain/types';

/** Pestaña Resumen: jugadores activos, rondas y en qué va la ronda actual. */
export function TrialOverview({ tournament }: { tournament: Tournament }) {
  const { t } = useTranslation();
  const currentRound = tournament.rounds.at(-1);
  return (
    <section className={panel}>
      <h2 className="text-xl font-bold">{t('landing.trial.overviewTitle')}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Metric
          label={t('landing.trial.activePlayers')}
          value={tournament.players.filter((player) => player.active).length}
          icon={Users}
        />
        <Metric
          label={t('landing.trial.rounds')}
          value={`${tournament.rounds.length}/${tournament.plannedRounds}`}
          icon={GitBranch}
        />
        <Metric
          label={t('landing.trial.currentRound')}
          value={currentRound ? currentRound.number : '—'}
          icon={Table}
        />
      </div>
      <div className="mt-5 rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">
        <strong className="block text-foreground">
          {currentRound
            ? t('landing.trial.currentRoundLabel', { number: currentRound.number })
            : t('landing.trial.readyForPlayers')}
        </strong>
        <p className="mt-1">
          {currentRound
            ? t(`landing.trial.roundStatus.${currentRound.status}`)
            : t('landing.trial.readyForPlayersDescription')}
        </p>
      </div>
    </section>
  );
}
