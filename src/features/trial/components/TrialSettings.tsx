import { Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { field, panel, primary } from '@/components/ui/classes';
import type { Tournament } from '@/domain/types';

/** Pestaña Configuración: datos de solo lectura y finalizar el torneo. */
export function TrialSettings({
  tournament,
  onFinish,
}: {
  tournament: Tournament;
  onFinish: () => void;
}) {
  const { t } = useTranslation();
  const locked = tournament.status === 'finalizado';
  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <form className={panel}>
        <h2 className="text-xl font-bold">{t('landing.trial.settingsTitle')}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            {t('landing.trial.tournamentName')}
            <input disabled defaultValue={tournament.name} className={field} />
          </label>
          <label className="text-sm font-semibold">
            {t('landing.trial.format')}
            <input disabled defaultValue={tournament.format} className={field} />
          </label>
          <label className="text-sm font-semibold">
            {t('landing.trial.plannedRounds')}
            <input disabled defaultValue={tournament.plannedRounds} className={field} />
          </label>
          <label className="text-sm font-semibold">
            {t('landing.trial.maxPlayers')}
            <input disabled defaultValue={tournament.maxPlayers} className={field} />
          </label>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{t('landing.trial.settingsLocked')}</p>
      </form>
      <aside className={panel}>
        <Trophy className="text-violet" size={24} />
        <h2 className="mt-3 text-xl font-bold">{t('landing.trial.finishTitle')}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t('landing.trial.finishDescription')}
        </p>
        <button
          disabled={locked || tournament.rounds.some((round) => round.status !== 'completada')}
          onClick={onFinish}
          className={`${primary} mt-5 w-full`}
        >
          {t('landing.trial.finish')}
        </button>
      </aside>
    </section>
  );
}
