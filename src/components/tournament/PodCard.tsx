import { formatDuration, parseDuration, podDuration } from '@/domain/timing';
import { useContext, useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react';
import { Check, Droplets, LoaderCircle, Pencil, RotateCcw, Timer } from 'lucide-react';
import { TournamentContext } from '@/state/TournamentContext';
import type { Pod, ResultOutcome } from '@/domain/types';
import { isWinMethod, type WinMethod } from '@/domain/winMethods';
import {
  maxKills,
  podEntryErrors,
  quickOutcomes,
  quickWinner,
  type PodEntryDraft,
  type PodEntryErrors,
} from '@/domain/podEntry';
import { podSaveError } from '@/domain/podSave';
import { supabaseConfigured } from '@/lib/supabase/client';
import { WinMethodField, WinMethodTag } from '@/components/tournament/WinMethodField';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { OutcomeButtons } from '@/components/tournament/OutcomeButtons';
import { outcomeLabel } from '@/components/tournament/outcomeLabel';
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
  timeHelpId,
  onSave,
  onSaved,
  onDirtyChange,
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
   * Ayuda del tiempo de mesa que ya está en la pantalla (una sola para toda la ronda). Sin ella,
   * la mesa muestra la suya.
   */
  timeHelpId?: string;
  /**
   * Guarda la mesa sin pasar por el estado de torneos (p. ej. el modo prueba). Devuelve el
   * mensaje para el aviso, igual que `savePod`.
   */
  onSave?: (pod: Pod) => string | undefined;
  /** Avisa que la mesa se guardó (p. ej. para quitar un error viejo de la pantalla). */
  onSaved?: () => void;
  /** Avisa si la mesa tiene cambios sin guardar (p. ej. para confirmar antes de cambiar de ronda). */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const store = useContext(TournamentContext);
  const savePod = (next: Pod) =>
    onSave ? onSave(next) : store?.savePod(tournamentId, roundId, pod.id, next);
  // Con Supabase, "guardada" se dice cuando la base lo confirma, no al tocar Guardar.
  const tracksRemote = !onSave && supabaseConfigured;
  const remoteState = tracksRemote ? store?.podSaveState?.(pod.id) : undefined;
  const result = (playerId: string) => pod.results?.find((item) => item.playerId === playerId);
  const done = Boolean(pod.results?.length) && podSaveError({ tracksKills }, pod) === undefined;

  const [entries, setEntries] = useState<Record<string, PodEntryDraft>>(() =>
    Object.fromEntries(
      pod.playerIds.map((playerId) => {
        const saved = result(playerId);
        return [
          playerId,
          {
            outcome: saved?.outcome,
            points: String(saved?.points ?? 0),
            kills: String(saved?.kills ?? 0),
          },
        ];
      }),
    ),
  );
  const [errors, setErrors] = useState<Record<string, PodEntryErrors>>({});
  const [timeError, setTimeError] = useState(false);
  const [editingTime, setEditingTime] = useState(false);
  const [collapsed, setCollapsed] = useState(editable && done);
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  // Se tocó algo de la mesa desde la última vez que se guardó.
  const [dirty, setDirty] = useState(false);
  const dirtyListener = useRef(onDirtyChange);
  dirtyListener.current = onDirtyChange;
  const successMessage = useRef('');
  const formRef = useRef<HTMLFormElement>(null);
  const savedFeedbackTimer = useRef<number | undefined>(undefined);
  const duration = podDuration({ startedAt: roundStartedAt }, pod);
  const savedTime = duration !== undefined ? formatDuration(duration) : '';
  const winnersWithoutPoints = pod.playerIds
    .filter(
      (playerId) => entries[playerId]?.outcome === 'win' && !Number(entries[playerId]?.points || 0),
    )
    .map((playerId) => names[playerId]);
  const outcomes = Object.fromEntries(
    pod.playerIds.map((playerId) => [playerId, entries[playerId]?.outcome]),
  );
  const winners = pod.playerIds.filter((playerId) => outcomes[playerId] === 'win');
  const quick = quickWinner(pod.playerIds, outcomes);
  const savedWinMethod = pod.results?.find((item) => item.outcome === 'win')?.winMethod;
  const killsMax = maxKills(pod.playerIds.length);
  const fieldId = (playerId: string, part: string) => `pod-${pod.id}-${playerId}-${part}`;
  const hasErrors = Object.keys(errors).length > 0;

  useEffect(
    () => () => {
      if (savedFeedbackTimer.current) window.clearTimeout(savedFeedbackTimer.current);
    },
    [],
  );

  useEffect(() => dirtyListener.current?.(dirty), [dirty]);
  useEffect(() => () => dirtyListener.current?.(false), []);

  const confirmSaved = () => {
    setDirty(false);
    showToast(successMessage.current);
    onSaved?.();
    setCollapsed(true);
    setSavedFeedback(true);
    if (savedFeedbackTimer.current) window.clearTimeout(savedFeedbackTimer.current);
    savedFeedbackTimer.current = window.setTimeout(() => setSavedFeedback(false), 280);
  };

  // Espera la confirmación de Supabase: si falla, la mesa queda abierta con "Reintentar".
  const onConfirmed = useEffectEvent(confirmSaved);
  useEffect(() => {
    if (!awaitingConfirm || remoteState === 'saving') return;
    setAwaitingConfirm(false);
    if (remoteState === undefined) onConfirmed();
  }, [awaitingConfirm, remoteState]);

  const setEntry = (playerId: string, patch: Partial<PodEntryDraft>) => {
    setDirty(true);
    setEntries((current) => ({ ...current, [playerId]: { ...current[playerId], ...patch } }));
    setErrors(({ [playerId]: playerErrors, ...rest }) => {
      if (!playerErrors) return rest;
      const next = { ...playerErrors };
      for (const key of Object.keys(patch)) delete next[key as keyof PodEntryErrors];
      return Object.keys(next).length ? { ...rest, [playerId]: next } : rest;
    });
  };
  const chooseOutcome = (playerId: string, outcome: ResultOutcome | undefined) =>
    setEntry(playerId, { outcome });
  const chooseQuick = (winner: string | 'draw') => {
    const next = quickOutcomes(pod.playerIds, winner);
    for (const playerId of pod.playerIds) setEntry(playerId, { outcome: next[playerId] });
  };

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const nextErrors = podEntryErrors(entries, pod.playerIds, tracksKills);
    // Tiempo escrito por el organizador; vacío = se anota solo al guardar la mesa completa.
    const typedTime = String(form.get('tableTime') ?? '').trim();
    const typedDuration = typedTime ? parseDuration(typedTime) : undefined;
    const badTime = Boolean(typedTime) && typedDuration === undefined;
    setErrors(nextErrors);
    setTimeError(badTime);
    if (Object.keys(nextErrors).length || badTime) {
      // Después de pintar los errores: el foco va al primer campo marcado.
      window.setTimeout(() =>
        formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setEditingTime(false);
    const winMethod = form.get('winMethod');
    const next: Pod = {
      ...pod,
      finishedAt:
        roundStartedAt && typedDuration !== undefined
          ? new Date(Date.parse(roundStartedAt) + typedDuration).toISOString()
          : typedTime
            ? pod.finishedAt
            : undefined,
      results: pod.playerIds.map((playerId) => {
        const entry = entries[playerId];
        return {
          playerId,
          points: Number(entry.points),
          kills: tracksKills ? Number(entry.kills) : 0,
          firstBlood: tracksFirstBlood && form.get('firstBlood') === playerId,
          outcome: entry.outcome,
          winMethod:
            entry.outcome === 'win' && isWinMethod(winMethod)
              ? (winMethod as WinMethod)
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
    if (validationMessages.includes(message)) {
      showToast(message, true);
      return;
    }
    successMessage.current = message;
    if (tracksRemote) setAwaitingConfirm(true);
    else confirmSaved();
  }

  const statusChip =
    remoteState === 'saving' ? (
      <span className="pod-status pod-status--saving" role="status">
        <LoaderCircle aria-hidden className="action-feedback-button__loader" />
        {i18n.t('app.tournament.saveStatus.saving')}
      </span>
    ) : editable && done && remoteState !== 'failed' ? (
      <span className="pod-status pod-status--done">
        <Check aria-hidden />
        {i18n.t('app.tournament.saveStatus.saved')}
      </span>
    ) : null;

  return (
    <div
      id={`pod-${pod.id}`}
      className={`game-table${editable && done ? ' game-table--done' : ''}${
        savedFeedback ? ' game-table--saved' : ''
      }`}
    >
      <div className="game-table__head">
        <h4>{i18n.t('app.common.table', { number: pod.number })}</h4>
        {statusChip}
      </div>
      {!editable && duration !== undefined && (
        <p className="pod-time">
          {i18n.t('app.tournament.finishedIn', { time: formatDuration(duration) })}
        </p>
      )}
      {(!editable || collapsed) && (
        <>
          <ul className="pod-summary">
            {pod.playerIds.map((playerId) => {
              const saved = result(playerId);
              return (
                <li
                  key={playerId}
                  className={`pod-summary__row${saved?.outcome ? ` pod-summary__row--${saved.outcome}` : ''}`}
                >
                  <span className="pod-summary__name">
                    {names[playerId]}
                    {tracksFirstBlood && saved?.firstBlood && (
                      <Droplets
                        className="pod-summary__first-blood"
                        aria-label={i18n.t('app.common.firstBlood')}
                      />
                    )}
                    {winMethods.length > 0 && saved?.outcome === 'win' && saved.winMethod && (
                      <WinMethodTag method={saved.winMethod} />
                    )}
                  </span>
                  {saved ? (
                    <>
                      <span className="pod-summary__outcome">{outcomeLabel(saved.outcome)}</span>
                      <span className="pod-summary__stat">
                        {i18n.t('app.common.points')} <strong>{saved.points}</strong>
                      </span>
                      {tracksKills && (
                        <span className="pod-summary__stat">
                          {i18n.t('app.common.kills')} <strong>{saved.kills}</strong>
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="pod-summary__pending">{i18n.t('app.common.noResults')}</span>
                  )}
                </li>
              );
            })}
          </ul>
          {editable && collapsed && (
            <Button
              type="button"
              variant="outline"
              disabled={readOnly}
              className="app-button app-button--secondary pod-summary__edit"
              onClick={() => setCollapsed(false)}
            >
              <Pencil size={15} aria-hidden />
              {i18n.t('app.tournament.editPod')}
            </Button>
          )}
        </>
      )}
      {editable && !collapsed && (
        <form
          ref={formRef}
          onSubmit={save}
          onChange={() => setDirty(true)}
          noValidate
          className="pod-form"
        >
          <fieldset className="pod-quick">
            <legend>{i18n.t('app.tournament.quickWinner')}</legend>
            <div className="pod-quick__options">
              {[...pod.playerIds, 'draw' as const].map((option) => (
                <label
                  key={option}
                  className={`pod-quick__option${option === 'draw' ? ' pod-quick__option--draw' : ''}${
                    quick === option ? ' is-selected' : ''
                  }`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name={`quick-${pod.id}`}
                    checked={quick === option}
                    onChange={() => chooseQuick(option)}
                  />
                  {option === 'draw' ? i18n.t('app.tournament.quickDraw') : names[option]}
                </label>
              ))}
            </div>
            <p>{i18n.t('app.tournament.quickWinnerHelp')}</p>
          </fieldset>
          <div className="pod-form__players">
            {pod.playerIds.map((playerId) => {
              const entry = entries[playerId];
              const playerErrors = errors[playerId] ?? {};
              const name = names[playerId];
              return (
                <section
                  className="pod-entry pod-entry--editable"
                  key={playerId}
                  aria-labelledby={fieldId(playerId, 'name')}
                >
                  <div className="pod-entry__header">
                    <h5 id={fieldId(playerId, 'name')}>{name}</h5>
                    <OutcomeButtons
                      playerId={`${pod.id}-${playerId}`}
                      playerName={name}
                      value={entry.outcome ?? null}
                      invalid={Boolean(playerErrors.outcome)}
                      describedBy={
                        playerErrors.outcome ? fieldId(playerId, 'outcome-error') : undefined
                      }
                      onChange={(next) => chooseOutcome(playerId, next)}
                    />
                  </div>
                  {playerErrors.outcome && (
                    <p
                      id={fieldId(playerId, 'outcome-error')}
                      className="app-field-error pod-entry__error"
                    >
                      {i18n.t('app.tournament.entryErrors.outcomeRequired')}
                    </p>
                  )}
                  <div
                    className={`pod-entry__fields ${
                      tracksFirstBlood ? 'pod-entry__fields--with-first-blood' : ''
                    }`}
                  >
                    <label>
                      {i18n.t('app.common.points')}
                      <input
                        name={`points-${playerId}`}
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={entry.points}
                        aria-label={i18n.t('app.tournament.pointsFor', { player: name })}
                        aria-invalid={Boolean(playerErrors.points)}
                        aria-describedby={
                          playerErrors.points ? fieldId(playerId, 'points-error') : undefined
                        }
                        onChange={(event) => setEntry(playerId, { points: event.target.value })}
                        className={`${field} mt-2 py-2`}
                      />
                      {playerErrors.points && (
                        <span id={fieldId(playerId, 'points-error')} className="app-field-error">
                          {i18n.t('app.tournament.entryErrors.pointsInvalid')}
                        </span>
                      )}
                    </label>
                    {tracksKills && (
                      <label>
                        {i18n.t('app.common.kills')}
                        <input
                          name={`kills-${playerId}`}
                          type="number"
                          min="0"
                          max={killsMax}
                          inputMode="numeric"
                          value={entry.kills}
                          aria-label={i18n.t('app.tournament.killsFor', { player: name })}
                          aria-invalid={Boolean(playerErrors.kills)}
                          aria-describedby={
                            playerErrors.kills ? fieldId(playerId, 'kills-error') : undefined
                          }
                          onChange={(event) => setEntry(playerId, { kills: event.target.value })}
                          className={`${field} mt-2 py-2`}
                        />
                        {playerErrors.kills && (
                          <span id={fieldId(playerId, 'kills-error')} className="app-field-error">
                            {i18n.t('app.tournament.entryErrors.killsInvalid', { max: killsMax })}
                          </span>
                        )}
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
                            defaultChecked={Boolean(result(playerId)?.firstBlood)}
                            aria-label={i18n.t('app.tournament.firstBloodFor', { player: name })}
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
              );
            })}
          </div>
          {winMethods.length > 0 && winners.length === 1 && (
            <WinMethodField
              key={winners[0]}
              winnerName={names[winners[0]]}
              methods={winMethods}
              defaultValue={savedWinMethod}
            />
          )}
          {winMethods.length > 0 && winners.length > 1 && (
            <p className="pod-form__note">{i18n.t('app.winMethods.oneWinnerOnly')}</p>
          )}
          {/* Los puntos se escriben a mano: un aviso, sin bloquear, si alguien ganó con 0. */}
          {winnersWithoutPoints.length > 0 && (
            <p className="pod-form__note" role="status">
              {i18n.t('app.tournament.winWithoutPoints', {
                names: winnersWithoutPoints.join(', '),
              })}
            </p>
          )}
          {remoteState === 'failed' && (
            <div className="app-inline-error pod-form__failed" role="alert">
              <span>{i18n.t('app.tournament.saveStatus.failed')}</span>
              <Button
                type="button"
                variant="outline"
                className="app-button app-button--secondary"
                onClick={() => formRef.current?.requestSubmit()}
              >
                <RotateCcw size={15} aria-hidden />
                {i18n.t('app.tournament.saveStatus.retry')}
              </Button>
            </div>
          )}
          {hasErrors && (
            <p className="app-field-error" role="alert">
              {i18n.t('app.tournament.entryErrorsSummary')}
            </p>
          )}
          <div className="pod-form__footer">
            {/* El tiempo casi siempre se anota solo: es una línea a la izquierda de Guardar mesa y
                el campo aparece solo si el organizador quiere escribirlo. */}
            {roundStartedAt &&
              (editingTime || timeError ? (
                <div className="pod-clock">
                  <label htmlFor={`table-time-${pod.id}`}>
                    <Timer size={15} aria-hidden />
                    {i18n.t('app.tournament.tableTime')}
                  </label>
                  <input
                    id={`table-time-${pod.id}`}
                    name="tableTime"
                    inputMode="numeric"
                    autoComplete="off"
                    autoFocus={editingTime}
                    defaultValue={savedTime}
                    placeholder={i18n.t('app.tournament.tableTimeFormat')}
                    aria-invalid={timeError}
                    aria-describedby={[
                      timeHelpId ?? `table-time-help-${pod.id}`,
                      timeError ? `table-time-error-${pod.id}` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onInput={() => setTimeError(false)}
                    className={`${field} pod-clock__input`}
                  />
                  {!timeHelpId && (
                    <p id={`table-time-help-${pod.id}`} className="pod-clock__help">
                      {i18n.t('app.tournament.tableTimeHelp')}
                    </p>
                  )}
                  {timeError && (
                    <p
                      id={`table-time-error-${pod.id}`}
                      className="app-field-error pod-clock__help"
                    >
                      {i18n.t('app.tournament.tableTimeInvalid')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="pod-clock">
                  <input type="hidden" name="tableTime" value={savedTime} />
                  <Timer size={15} aria-hidden />
                  <span>
                    {i18n.t('app.tournament.tableTime')}:{' '}
                    <strong>{savedTime || i18n.t('app.tournament.tableTimeAuto')}</strong>
                  </span>
                  <button
                    type="button"
                    className="app-action-edit"
                    disabled={readOnly}
                    aria-label={i18n.t('app.tournament.tableTimeEdit')}
                    onClick={() => setEditingTime(true)}
                  >
                    {i18n.t('app.common.edit')}
                  </button>
                </p>
              ))}
            <Button
              disabled={readOnly || remoteState === 'saving'}
              className={`${primary} pod-form__save`}
            >
              {remoteState === 'saving' ? (
                <>
                  <LoaderCircle size={16} className="action-feedback-button__loader" aria-hidden />
                  {i18n.t('app.tournament.saveStatus.saving')}
                </>
              ) : (
                i18n.t('app.tournament.saveTable')
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
