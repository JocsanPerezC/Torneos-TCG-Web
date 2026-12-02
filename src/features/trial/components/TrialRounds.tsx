import { Play, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PodCard } from '@/components/tournament/PodCard';
import { panel, primary } from '@/components/ui/classes';
import type { Pod, Tournament } from '@/domain/types';
import { enabledWinMethods } from '@/domain/winMethods';

/** Pestaña Rondas: generar, iniciar y cerrar la ronda actual y anotar sus mesas. */
export function TrialRounds({
  tournament,
  onGenerate,
  onStart,
  onComplete,
  onSavePod,
}: {
  tournament: Tournament;
  onGenerate: () => void;
  onStart: (roundId: string) => void;
  onComplete: (roundId: string) => void;
  /** Devuelve el aviso para la mesa: el error o la confirmación. */
  onSavePod: (roundId: string, pod: Pod) => string | undefined;
}) {
  const { t } = useTranslation();
  const currentRound = tournament.rounds.at(-1);
  const locked = tournament.status === 'finalizado';
  const tracksKills = tournament.tracksKills !== false;
  const names = Object.fromEntries(tournament.players.map((player) => [player.id, player.name]));
  const winMethods = tournament.tracksWinMethod ? enabledWinMethods(tournament.winMethods) : [];
  return (
    <section className="space-y-5">
      <div className={`${panel} flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <h2 className="text-xl font-bold">{t('landing.trial.tabs.rounds')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('landing.trial.roundsDescription')}
          </p>
        </div>
        <button
          disabled={
            locked ||
            Boolean(currentRound && currentRound.status !== 'completada') ||
            tournament.rounds.length >= tournament.plannedRounds
          }
          onClick={onGenerate}
          className={primary}
        >
          <Sparkles size={16} />
          {t('landing.trial.generateRound')}
        </button>
      </div>
      {!currentRound && (
        <p className={`${panel} text-sm text-muted-foreground`}>{t('landing.trial.noRounds')}</p>
      )}
      {currentRound && (
        <article className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                {t('app.common.round', { number: currentRound.number })}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(`landing.trial.roundStatus.${currentRound.status}`)}
              </p>
            </div>
            {currentRound.status === 'borrador' ? (
              <button
                disabled={locked}
                onClick={() => onStart(currentRound.id)}
                className={primary}
              >
                <Play size={16} />
                {t('landing.trial.startRound')}
              </button>
            ) : currentRound.status === 'activa' ? (
              <button
                disabled={locked}
                onClick={() => onComplete(currentRound.id)}
                className={primary}
              >
                {t('landing.trial.completeRound')}
              </button>
            ) : null}
          </div>
          {/* Las mismas mesas que en un torneo real, con sus reglas de la casa. */}
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {currentRound.pods.map((pod) => (
              <PodCard
                key={pod.id}
                tournamentId={tournament.id}
                roundId={currentRound.id}
                pod={pod}
                names={names}
                readOnly={locked}
                editable={!locked && currentRound.status === 'activa'}
                roundStartedAt={currentRound.startedAt}
                tracksKills={tracksKills}
                tracksFirstBlood={tournament.tracksFirstBlood === true}
                winMethods={winMethods}
                onSave={(next) => onSavePod(currentRound.id, next)}
              />
            ))}
          </div>
        </article>
      )}
    </section>
  );
}
