import { Link, useParams } from 'react-router-dom';
import { enabledWinMethods } from '@/domain/winMethods';
import { pendingPods } from '@/domain/podSave';
import { reopenRoundError } from '@/domain/roundReopen';
import { useEffect, useRef, useState } from 'react';
import { useTournaments } from '@/state/TournamentContext';
import type { Tournament } from '@/domain/types';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  ExternalLink,
  Info,
  LoaderCircle,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/Badge';
import { Notice } from '@/components/feedback/Notice';
import { ConfirmModal } from '@/components/feedback/ConfirmModal';
import { RoundTimer } from '@/components/tournament/RoundTimer';
import { DraftPodCard } from '@/features/tournaments/components/DraftPodCard';
import { PodCard } from '@/components/tournament/PodCard';
import i18n from '@/i18n';

import { Current } from '@/features/tournaments/currentTournament';
import { primary } from '@/components/ui/classes';

type ActionFeedbackState = 'idle' | 'loading' | 'success';
type Round = Tournament['rounds'][number];
/** Aviso de la pantalla: el error lo dice quien lo produce, no se adivina por el texto. */
type Message = { text: string; error: boolean };

export function Rounds() {
  const tournament = Current();
  const { id } = useParams();
  const { generateRound, deleteLastRound, startRound, completeRound, movePlayer, reopenRound } =
    useTournaments();
  const [message, setMessage] = useState<Message>();
  const [deletingLast, setDeletingLast] = useState(false);
  const [roundToComplete, setRoundToComplete] = useState<Round>();
  const [roundToReopen, setRoundToReopen] = useState<Round>();
  const [selectedRoundId, setSelectedRoundId] = useState<string>();
  // Al generarse o borrarse una ronda se vuelve a mostrar la última.
  const [roundCount, setRoundCount] = useState(tournament.rounds.length);
  if (roundCount !== tournament.rounds.length) {
    setRoundCount(tournament.rounds.length);
    setSelectedRoundId(undefined);
  }
  const [draggedPlayer, setDraggedPlayer] = useState<string>();
  const [dropTargetPod, setDropTargetPod] = useState<string>();
  const [movingPlayer, setMovingPlayer] = useState<string>();
  const [showRoundGenerationInfo, setShowRoundGenerationInfo] = useState(false);
  const [roundGenerationState, setRoundGenerationState] = useState<ActionFeedbackState>('idle');
  const roundGenerationTimer = useRef<number | undefined>(undefined);
  const [roundStatusFeedback, setRoundStatusFeedback] = useState<string>();
  const roundStatusFeedbackTimer = useRef<number | undefined>(undefined);
  const last = tournament.rounds.at(-1);
  const finished = tournament.status === 'finalizado';
  const hasOpenRound = tournament.rounds.some((round) => round.status !== 'completada');
  const canGenerate =
    !finished && !hasOpenRound && tournament.rounds.length < tournament.plannedRounds;
  const names = Object.fromEntries(tournament.players.map((player) => [player.id, player.name]));
  const selectedRound = tournament.rounds.find((round) => round.id === selectedRoundId) ?? last;
  const selectedIndex = selectedRound
    ? tournament.rounds.findIndex((round) => round.id === selectedRound.id)
    : -1;
  const pending = selectedRound ? pendingPods(tournament, selectedRound.pods) : [];
  const timeHelpId = selectedRound ? `round-time-help-${selectedRound.id}` : undefined;
  const canReopen =
    selectedRound !== undefined && reopenRoundError(tournament, selectedRound) === undefined;
  const say = (text: string, error = false) => setMessage({ text, error });
  // Mesas con cambios sin guardar: se confirma antes de cambiar de ronda, porque se pierden.
  const [dirtyPods, setDirtyPods] = useState<Record<string, boolean>>({});
  const [roundToOpen, setRoundToOpen] = useState<string>();
  const unsavedTables = (selectedRound?.pods ?? [])
    .filter((pod) => dirtyPods[pod.id])
    .map((pod) => pod.number);
  const markDirty = (podId: string, dirty: boolean) =>
    setDirtyPods((current) => {
      if (Boolean(current[podId]) === dirty) return current;
      const next = { ...current };
      if (dirty) next[podId] = true;
      else delete next[podId];
      return next;
    });
  const openRound = (roundId: string) => {
    if (unsavedTables.length) setRoundToOpen(roundId);
    else setSelectedRoundId(roundId);
  };

  // Recargar o cerrar la pestaña también los perdería: el navegador pregunta antes.
  useEffect(() => {
    if (!unsavedTables.length) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsavedTables.length]);

  useEffect(
    () => () => {
      if (roundGenerationTimer.current) window.clearTimeout(roundGenerationTimer.current);
      if (roundStatusFeedbackTimer.current) window.clearTimeout(roundStatusFeedbackTimer.current);
    },
    [],
  );

  const showRoundStatusFeedback = (roundId: string) => {
    setRoundStatusFeedback(roundId);
    if (roundStatusFeedbackTimer.current) window.clearTimeout(roundStatusFeedbackTimer.current);
    roundStatusFeedbackTimer.current = window.setTimeout(
      () => setRoundStatusFeedback(undefined),
      360,
    );
  };

  const generateNextRound = async () => {
    setRoundGenerationState('loading');
    const error = await generateRound(id!);
    if (error) {
      say(error, true);
      setRoundGenerationState('idle');
      return;
    }
    say(i18n.t('app.tournament.roundGenerated'));
    setRoundGenerationState('success');
    roundGenerationTimer.current = window.setTimeout(() => setRoundGenerationState('idle'), 460);
  };

  const goToPod = (podId: string) => {
    const element = document.getElementById(`pod-${podId}`);
    element?.scrollIntoView({ block: 'start' });
    element?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
  };

  const move = (round: Round, playerId: string, targetPodId: string) => {
    const error = movePlayer(id!, round.id, playerId, targetPodId);
    if (error) say(error, true);
    setMovingPlayer(undefined);
    setDraggedPlayer(undefined);
    setDropTargetPod(undefined);
  };

  return (
    <section className="rounds-deck">
      <div className="rounds-deck__header">
        <h2 className="text-xl font-bold">
          {i18n.t('app.tournament.roundsAndTables')}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="app-help"
            aria-label={i18n.t('app.tournament.roundGenerationInfo.button')}
            aria-haspopup="dialog"
            title={i18n.t('app.tournament.roundGenerationInfo.button')}
            onClick={() => setShowRoundGenerationInfo(true)}
          >
            <Info aria-hidden />
          </Button>
        </h2>
        <div>
          {selectedRound && (
            <div className="round-switcher">
              <Button
                disabled={selectedIndex <= 0}
                variant="outline"
                className="app-button app-button--secondary"
                aria-label={i18n.t('app.common.previous')}
                title={i18n.t('app.common.previous')}
                onClick={() => openRound(tournament.rounds[selectedIndex - 1].id)}
              >
                <ChevronLeft size={18} aria-hidden />
              </Button>
              <span aria-live="polite">
                {i18n.t('app.tournament.roundOf', {
                  number: selectedRound.number,
                  total: tournament.plannedRounds,
                })}
              </span>
              <Button
                disabled={selectedIndex >= tournament.rounds.length - 1}
                variant="outline"
                className="app-button app-button--secondary"
                aria-label={i18n.t('app.common.next')}
                title={i18n.t('app.common.next')}
                onClick={() => openRound(tournament.rounds[selectedIndex + 1].id)}
              >
                <ChevronRight size={18} aria-hidden />
              </Button>
            </div>
          )}
          {(canGenerate || roundGenerationState !== 'idle') && (
            <Button
              disabled={roundGenerationState !== 'idle'}
              className={primary}
              onClick={() => void generateNextRound()}
              aria-busy={roundGenerationState === 'loading'}
              aria-label={
                roundGenerationState === 'loading'
                  ? i18n.t('app.tournament.generatingRound')
                  : undefined
              }
            >
              {roundGenerationState === 'loading' ? (
                <LoaderCircle size={16} className="action-feedback-button__loader" aria-hidden />
              ) : (
                <>
                  <RefreshCw size={16} aria-hidden />
                  {i18n.t('app.tournament.generateRound')}
                </>
              )}
            </Button>
          )}
        </div>
      </div>
      {message && <Notice error={message.error}>{message.text}</Notice>}
      {selectedRound ? (
        <article
          className={`round-sheet ${
            roundGenerationState === 'success' && selectedRound.id === last?.id
              ? 'round-sheet--generated'
              : ''
          } ${roundStatusFeedback === selectedRound.id ? 'round-sheet--status-feedback' : ''}`}
        >
          <div className="round-sheet__head">
            <div className="round-sheet__title">
              <h3 className="font-bold">
                {i18n.t('app.common.round', { number: selectedRound.number })}{' '}
                <span className="ml-2">
                  <Badge>{selectedRound.status}</Badge>
                </span>
              </h3>
              <RoundTimer round={selectedRound} />
              {selectedRound.status === 'activa' && (
                <span
                  className={`round-progress${pending.length ? '' : ' is-complete'}`}
                  aria-label={i18n.t('app.tournament.progressLabel', {
                    done: selectedRound.pods.length - pending.length,
                    total: selectedRound.pods.length,
                  })}
                >
                  {!pending.length && <Check size={14} aria-hidden />}
                  {i18n.t('app.tournament.progress', {
                    done: selectedRound.pods.length - pending.length,
                    total: selectedRound.pods.length,
                  })}
                </span>
              )}
            </div>
            <div className="round-sheet__actions">
              <Link
                className="app-button app-button--secondary"
                to={`/t/${tournament.publicSlug}?round=${selectedRound.id}`}
                target="_blank"
                rel="noreferrer"
              >
                <Eye size={16} aria-hidden />
                {i18n.t('app.tournament.publicView')}
                <ExternalLink size={14} aria-hidden />
              </Link>
              {selectedRound.status === 'borrador' && !finished && (
                <Button
                  className={`${primary} inline-flex items-center gap-2`}
                  onClick={() => {
                    const error = startRound(id!, selectedRound.id);
                    say(error ?? i18n.t('app.tournament.roundStarted'), Boolean(error));
                    if (!error) showRoundStatusFeedback(selectedRound.id);
                  }}
                >
                  <Play size={16} fill="currentColor" aria-hidden />
                  {i18n.t('app.tournament.startRound')}
                </Button>
              )}
              {selectedRound.status === 'activa' && !finished && (
                <Button
                  className={`${primary} inline-flex items-center gap-2`}
                  onClick={() => setRoundToComplete(selectedRound)}
                >
                  <Square size={15} fill="currentColor" aria-hidden />
                  {i18n.t('app.tournament.endRound')}
                </Button>
              )}
              {canReopen && (
                <Button
                  variant="outline"
                  className="app-button app-button--secondary"
                  onClick={() => setRoundToReopen(selectedRound)}
                >
                  <RotateCcw size={15} aria-hidden />
                  {i18n.t('app.tournament.reopenRound')}
                </Button>
              )}
              {roundStatusFeedback === selectedRound.id && (
                <Check className="round-status-feedback__check" size={18} aria-hidden />
              )}
            </div>
          </div>
          {selectedRound.status === 'borrador' && (
            <p className="round-sheet__help">{i18n.t('app.tournament.dragHelp')}</p>
          )}
          {selectedRound.status === 'activa' && (
            <div className="round-sheet__help">
              <p>{i18n.t('app.tournament.registerResults')}</p>
              {selectedRound.startedAt && (
                <p id={timeHelpId}>{i18n.t('app.tournament.tableTimeHelp')}</p>
              )}
            </div>
          )}
          <div className="rounds-deck__tables">
            {selectedRound.pods.map((pod) =>
              selectedRound.status === 'borrador' ? (
                <DraftPodCard
                  key={pod.id}
                  pod={pod}
                  pods={selectedRound.pods}
                  names={names}
                  draggedPlayer={draggedPlayer}
                  movingPlayer={movingPlayer}
                  isDropTarget={dropTargetPod === pod.id}
                  onDragStart={(playerId) => {
                    setDraggedPlayer(playerId);
                    setMovingPlayer(undefined);
                    setDropTargetPod(undefined);
                  }}
                  onDragEnter={() => {
                    if (draggedPlayer && !pod.playerIds.includes(draggedPlayer))
                      setDropTargetPod(pod.id);
                  }}
                  onDragEnd={() => {
                    setDraggedPlayer(undefined);
                    setDropTargetPod(undefined);
                  }}
                  onDrop={(playerId) => move(selectedRound, playerId, pod.id)}
                  onSelect={setMovingPlayer}
                  onMove={(playerId, targetPodId) => move(selectedRound, playerId, targetPodId)}
                />
              ) : (
                <PodCard
                  key={pod.id}
                  tournamentId={id!}
                  roundId={selectedRound.id}
                  pod={pod}
                  readOnly={finished || selectedRound.status !== 'activa'}
                  names={names}
                  editable={selectedRound.status === 'activa'}
                  roundStartedAt={selectedRound.startedAt}
                  tracksKills={tournament.tracksKills !== false}
                  tracksFirstBlood={tournament.tracksFirstBlood === true}
                  winMethods={
                    tournament.tracksWinMethod ? enabledWinMethods(tournament.winMethods) : []
                  }
                  timeHelpId={selectedRound.startedAt ? timeHelpId : undefined}
                  onSaved={() => setMessage(undefined)}
                  onDirtyChange={(dirty) => markDirty(pod.id, dirty)}
                />
              ),
            )}
          </div>
          {selectedRound.id === last?.id && !finished && (
            <div className="round-sheet__footer">
              <Button
                type="button"
                variant="ghost"
                className="app-button app-button--danger-quiet"
                onClick={() => setDeletingLast(true)}
              >
                <Trash2 size={15} aria-hidden />
                {i18n.t('app.tournament.deleteRoundNumber', { number: selectedRound.number })}
              </Button>
            </div>
          )}
        </article>
      ) : (
        <div className="app-empty-state">{i18n.t('app.tournament.noRounds')}</div>
      )}
      {showRoundGenerationInfo && (
        <Modal
          title={i18n.t('app.tournament.roundGenerationInfo.title')}
          description={i18n.t('app.tournament.roundGenerationInfo.description')}
          onClose={() => setShowRoundGenerationInfo(false)}
        >
          <ul className="space-y-3 text-sm leading-6 text-muted-foreground">
            <li>{i18n.t('app.tournament.roundGenerationInfo.activePlayers')}</li>
            <li>{i18n.t('app.tournament.roundGenerationInfo.tableSizes')}</li>
            <li>{i18n.t('app.tournament.roundGenerationInfo.pairings')}</li>
            <li>{i18n.t('app.tournament.roundGenerationInfo.reorganize')}</li>
          </ul>
          <div className="mt-5 flex justify-end">
            <Button className={primary} onClick={() => setShowRoundGenerationInfo(false)}>
              {i18n.t('app.tournament.roundGenerationInfo.close')}
            </Button>
          </div>
        </Modal>
      )}
      {deletingLast && last && (
        <ConfirmModal
          title={i18n.t('app.tournament.deleteLastTitle')}
          description={
            last.pods.some((p) => p.results?.length)
              ? i18n.t('app.tournament.deleteLastWithResults')
              : i18n.t('app.tournament.deleteLastDescription')
          }
          confirmLabel={i18n.t('app.tournament.deleteRound')}
          destructive
          onClose={() => setDeletingLast(false)}
          onConfirm={() => {
            const error = deleteLastRound(id!);
            say(error ?? i18n.t('app.tournament.lastRoundDeleted'), Boolean(error));
            setDeletingLast(false);
          }}
        />
      )}
      {roundToComplete && (
        <ConfirmModal
          title={i18n.t('app.tournament.completeTitle', { number: roundToComplete.number })}
          description={i18n.t('app.tournament.completeDescription')}
          confirmLabel={i18n.t('app.tournament.endRound')}
          onClose={() => setRoundToComplete(undefined)}
          onConfirm={() => {
            const error = completeRound(id!, roundToComplete.id);
            say(error ?? i18n.t('app.tournament.roundCompleted'), Boolean(error));
            if (!error) showRoundStatusFeedback(roundToComplete.id);
            // Lleva a la primera mesa que falta para que se vea qué completar.
            const firstPending = pendingPods(tournament, roundToComplete.pods)[0];
            setRoundToComplete(undefined);
            if (error && firstPending) window.setTimeout(() => goToPod(firstPending.id));
          }}
        />
      )}
      {roundToOpen && (
        <ConfirmModal
          title={i18n.t('app.tournament.unsavedTitle')}
          description={i18n.t('app.tournament.unsavedDescription', {
            count: unsavedTables.length,
            tables: unsavedTables.join(', '),
          })}
          confirmLabel={i18n.t('app.tournament.unsavedLeave')}
          destructive
          onClose={() => setRoundToOpen(undefined)}
          onConfirm={() => {
            setSelectedRoundId(roundToOpen);
            setDirtyPods({});
            setRoundToOpen(undefined);
          }}
        />
      )}
      {roundToReopen && (
        <ConfirmModal
          title={i18n.t('app.tournament.reopenTitle', { number: roundToReopen.number })}
          description={i18n.t('app.tournament.reopenDescription')}
          confirmLabel={i18n.t('app.tournament.reopenRound')}
          onClose={() => setRoundToReopen(undefined)}
          onConfirm={() => {
            const error = reopenRound(id!, roundToReopen.id);
            say(error ?? i18n.t('app.tournament.roundReopened'), Boolean(error));
            if (!error) showRoundStatusFeedback(roundToReopen.id);
            setRoundToReopen(undefined);
          }}
        />
      )}
    </section>
  );
}
