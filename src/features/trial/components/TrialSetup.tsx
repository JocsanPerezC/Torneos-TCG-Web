import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { HouseRulesFields, type HouseRules } from '@/components/tournament/HouseRulesFields';
import { field, panel, primary } from '@/components/ui/classes';

/** Datos del torneo de prueba y sus reglas de la casa. */
export function TrialSetup({
  message,
  rules,
  onRulesChange,
  onCreate,
}: {
  message: string;
  rules: HouseRules;
  onRulesChange: (rules: HouseRules) => void;
  onCreate: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const { t } = useTranslation();
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-10 pt-28">
      <section className={panel}>
        <p className="text-xs font-bold tracking-[.15em] text-accent">
          {t('landing.trial.eyebrow')}
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{t('landing.trial.createTitle')}</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
          {t('landing.trial.createDescription')}
        </p>
        <p className="mt-5 rounded-xl border border-dashed border-border bg-secondary/50 px-4 py-3 text-sm font-semibold text-muted-foreground">
          {t('landing.trial.reloadWarning')}
        </p>
        {message && (
          <p role="alert" className="mt-4 text-sm font-semibold text-danger-text">
            {message}
          </p>
        )}
        <form className="mt-6 space-y-4" onSubmit={onCreate}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold sm:col-span-2">
              {t('landing.trial.tournamentName')}
              <input
                autoFocus
                required
                name="name"
                className={field}
                placeholder={t('landing.trial.namePlaceholder')}
              />
            </label>
            <label className="text-sm font-semibold">
              {t('landing.trial.format')}
              <input name="format" defaultValue="Commander" className={field} />
            </label>
            <label className="text-sm font-semibold">
              {t('landing.trial.plannedRounds')}
              <input
                required
                name="rounds"
                type="number"
                min="1"
                max="30"
                defaultValue="3"
                className={field}
              />
            </label>
            <label className="text-sm font-semibold">
              {t('landing.trial.maxPlayers')}
              <input
                required
                name="maxPlayers"
                type="number"
                min="3"
                max="50"
                defaultValue="16"
                className={field}
              />
            </label>
            <label className="text-sm font-semibold">
              {t('landing.trial.maxTables')}
              <input
                required
                name="maxTables"
                type="number"
                min="1"
                max="25"
                defaultValue="4"
                className={field}
              />
            </label>
          </div>
          <section className="new-tournament-form__section">
            <h2>{t('app.createTournament.gameRules')}</h2>
            <p>{t('app.createTournament.gameRulesHelp')}</p>
            <HouseRulesFields value={rules} onChange={onRulesChange} showTournamentRules={false} />
          </section>
          <div className="flex justify-end">
            <button className={primary}>{t('landing.trial.create')}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
