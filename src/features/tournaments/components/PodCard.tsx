import { formatDuration, parseDuration, podDuration } from '@/domain/timing';
import { useContext, useEffect, useRef, useState, type FormEvent } from 'react';
import { Droplets } from 'lucide-react';
import { TournamentContext } from '@/state/TournamentContext';
import type { Pod, ResultOutcome } from '@/domain/types';
import { isWinMethod, type WinMethod } from '@/domain/winMethods';
import { WinMethodField, WinMethodTag } from '@/features/tournaments/components/WinMethodField';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { OutcomeButtons } from '@/features/tournaments/components/OutcomeButtons';
import { outcomeLabel } from '@/features/tournaments/components/outcomeLabel';
import i18n from '@/i18n';
import { field, primary } from '@/components/ui/classes';

export function PodCard({
  tournamentId,
  roundId,
  pod,
  names,
  readOnly,
  editable,
  roundStartedAt,
  tracksKills = true,
  tracksFirstBlood = false,
  winMethods = [],
  onSave,
}: {
  tournamentId: string;
  roundId: string;
  pod: Pod;
  names: Record<string, string>;
  readOnly: boolean;
  editable: boolean;
  /** Inicio de la ronda: sin él no se puede medir ni editar el tiempo de la mesa. */
  roundStartedAt?: string;
  tracksKills?: boolean;
  tracksFirstBlood?: boolean;
  /** Formas de victoria habilitadas; vacío si el torneo no registra la forma de victoria. */
  winMethods?: WinMethod[];
  /**
   * Guarda la mesa sin pasar por el estado de torneos (p. ej. el modo prueba). Devuelve el
   * mensaje para el aviso, igual que `savePod`.
   */
  onSave?: (pod: Pod) => string | undefined;
}) {
  const store = useContext(TournamentContext);
  const savePod = (next: Pod) =>
    onSave ? onSave(next) : store?.savePod(tournamentId, roundId, pod.id, next);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [timeError, setTimeError] = useState(false);
  const duration = podDuration({ startedAt: roundStartedAt }, pod);
  // Resultados elegidos en la mesa: deciden a quién se le pregunta cómo ganó.
  const [outcomes, setOutcomes] = useState<Record<string, ResultOutcome | undefined>>(() =>
    Object.fromEntries((pod.results ?? []).map((result) => [result.playerId, result.outcome])),
  );
  const winners = pod.playerIds.filter((playerId) => outcomes[playerId] === 'win');
  const savedWinMethod = pod.results?.find((result) => result.outcome === 'win')?.winMethod;
  const savedFeedbackTimer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      if (savedFeedbackTimer.current) window.clearTimeout(savedFeedbackTimer.current);
    },
    [],
  );
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // Tiempo escrito por el organizador; vacío = se anota solo al guardar la mesa completa.
    const typedTime = String(form.get('tableTime') ?? '').trim();
    const typedDuration = typedTime ? parseDuration(typedTime) : undefined;
    if (typedTime && typedDuration === undefined) {
      setTimeError(true);
      event.currentTarget.querySelector<HTMLElement>('[name="tableTime"]')?.focus();
      return;
    }
    setTimeError(false);
    const next: Pod = {
      ...pod,
      finishedAt:
        roundStartedAt && typedDuration !== undefined
          ? new Date(Date.parse(roundStartedAt) + typedDuration).toISOString()
          : typedTime
            ? pod.finishedAt
            : undefined,
      results: pod.playerIds.map((playerId) => {
        const outcome = form.get(`outcome-${playerId}`);
        return {
          playerId,
          points: Number(form.get(`points-${playerId}`)),
          kills: tracksKills ? Number(form.get(`kills-${playerId}`)) : 0,
          firstBlood: tracksFirstBlood && form.get('firstBlood') === playerId,
          outcome:
            outcome === 'win' || outcome === 'loss' || outcome === 'draw' ? outcome : undefined,
          winMethod:
            outcome === 'win' && isWinMethod(form.get('winMethod'))
              ? (form.get('winMethod') as WinMethod)
              : undefined,
        };
      }),
    };
    const message = savePod(next) ?? i18n.t('app.tournament.results');
    const validationMessages = [
      i18n.t('app.messages.completeResults'),
      i18n.t('app.messages.completeResultsWithoutKills'),
      i18n.t('app.messages.outcomeRequired'),
    ];
    const isValidationError = validationMessages.includes(message);
    showToast(message, isValidationError);
    if (!isValidationError) {
      setSavedFeedback(true);
      if (savedFeedbackTimer.current) window.clearTimeout(savedFeedbackTimer.current);
      savedFeedbackTimer.current = window.setTimeout(() => setSavedFeedback(false), 280);
    }
  }
  return (
    <div className={`game-table ${savedFeedback ? 'game-table--saved' : ''}`}>
      <h4>{i18n.t('app.common.table', { number: pod.number })}</h4>
      {!editable && duration !== undefined && (
        <p className="pod-time">
          {i18n.t('app.tournament.finishedIn', { time: formatDuration(duration) })}
        </p>
      )}
      {!editable && (
        <div className="mt-3 grid gap-2">
          {pod.playerIds.map((playerId) => {
            const result = pod.results?.find((item) => item.playerId === playerId);
            return (
              <section className="pod-entry" key={playerId}>
                <h5>
                  {names[playerId]}
                  {winMethods.length > 0 && result?.outcome === 'win' && result.winMethod && (
                    <WinMethodTag method={result.winMethod} />
                  )}
                </h5>
                {result ? (
                  <div
                    className={`pod-entry__metrics ${
                      tracksFirstBlood ? 'pod-entry__metrics--with-first-blood' : ''
                    }`}
                  >
                    <p>
                      {i18n.t('app.common.points')} <strong>{result.points}</strong>
                    </p>
                    {tracksKills && (
                      <p>
                        {i18n.t('app.common.kills')} <strong>{result.kills}</strong>
                      </p>
                    )}
                    {tracksFirstBlood && (
                      <p>
                        {i18n.t('app.common.firstBlood')}{' '}
                        <strong>
                          {result.firstBlood ? i18n.t('app.common.yes') : i18n.t('app.common.no')}
                        </strong>
                      </p>
                    )}
                    <p>
                      {i18n.t('app.common.outcome')} <strong>{outcomeLabel(result.outcome)}</strong>
                    </p>
                  </div>
                ) : (
                  <p className="pod-entry__pending">{i18n.t('app.common.noResults')}</p>
                )}
              </section>
            );
          })}
        </div>
      )}
      {editable && (
        <form onSubmit={save} className="mt-5 space-y-4">
          <p className="pod-results-help">{i18n.t('app.tournament.registerResults')}</p>
          <div className="grid gap-3">
            {pod.playerIds.map((playerId) => (
              <section className="pod-entry pod-entry--editable" key={playerId}>
                <div className="pod-entry__header">
                  <h5>{names[playerId]}</h5>
                  <OutcomeButtons
                    playerId={playerId}
                    outcome={pod.results?.find((result) => result.playerId === playerId)?.outcome}
                    onChange={(next) =>
                      setOutcomes((current) => ({ ...current, [playerId]: next }))
                    }
                  />
                </div>
                <div
                  className={`pod-entry__fields ${
                    tracksFirstBlood ? 'pod-entry__fields--with-first-blood' : ''
                  }`}
                >
                  <label>
                    {i18n.t('app.common.points')}
                    <input
                      required
                      min="0"
                      name={`points-${playerId}`}
                      defaultValue={
                        pod.results?.find((result) => result.playerId === playerId)?.points ?? ''
                      }
                      type="number"
                      className={`${field} mt-2 py-2 text-sm`}
                    />
                  </label>
                  {tracksKills && (
                    <label>
                      {i18n.t('app.common.kills')}
                      <input
                        required
                        min="0"
                        max="5"
                        name={`kills-${playerId}`}
                        defaultValue={
                          pod.results?.find((result) => result.playerId === playerId)?.kills ?? 0
                        }
                        type="number"
                        className={`${field} mt-2 py-2 text-sm`}
                      />
                    </label>
                  )}
                  {tracksFirstBlood && (
                    <label className="pod-first-blood">
                      {i18n.t('app.common.firstBlood')}
                      <span className="pod-first-blood__control">
                        <input
                          type="radio"
                          name="firstBlood"
                          value={playerId}
                          defaultChecked={Boolean(
                            pod.results?.find((result) => result.playerId === playerId)?.firstBlood,
                          )}
                          aria-label={i18n.t('app.tournament.firstBloodFor', {
                            player: names[playerId],
                          })}
                          className="pod-first-blood__input"
                        />
                        <Droplets aria-hidden />
                        {/* El texto sigue al radio por CSS: solo una persona por mesa dice "Sí". */}
                        <span className="pod-first-blood__no">{i18n.t('app.common.no')}</span>
                        <span className="pod-first-blood__yes">{i18n.t('app.common.yes')}</span>
                      </span>
                    </label>
                  )}
                </div>
              </section>
            ))}
          </div>
          {winMethods.length > 0 && winners.length === 1 && (
            <WinMethodField
              key={winners[0]}
              winnerName={names[winners[0]]}
              methods={winMethods}
              defaultValue={savedWinMethod}
            />
          )}
          {roundStartedAt && (
            <div>
              <label className="block text-sm font-medium">
                {i18n.t('app.tournament.tableTime')}
                <input
                  name="tableTime"
                  inputMode="numeric"
                  autoComplete="off"
                  defaultValue={duration !== undefined ? formatDuration(duration) : ''}
                  placeholder={i18n.t('app.tournament.tableTimeAuto')}
                  aria-invalid={timeError}
                  aria-describedby={`table-time-help-${pod.id}${timeError ? ` table-time-error-${pod.id}` : ''}`}
                  onInput={() => setTimeError(false)}
                  className={`${field} mt-2 py-2 text-sm`}
                />
              </label>
              <p id={`table-time-help-${pod.id}`} className="mt-1 text-xs text-muted-foreground">
                {i18n.t('app.tournament.tableTimeHelp')}
              </p>
              {timeError && (
                <p id={`table-time-error-${pod.id}`} className="app-field-error">
                  {i18n.t('app.tournament.tableTimeInvalid')}
                </p>
              )}
            </div>
          )}
          <Button disabled={readOnly} className={primary}>
            {i18n.t('app.common.save')}
          </Button>
        </form>
      )}
    </div>
  );
}
