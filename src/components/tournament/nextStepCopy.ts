// Textos y destino del «Siguiente paso» de un torneo (Inicio del organizador y Resumen del torneo).
import { MIN_ROUND_PLAYERS, type NextStep } from '@/domain/nextStep';
import i18n from '@/i18n';

/** Sección del torneo donde se hace el siguiente paso. */
export const stepTarget = (step: NextStep) =>
  step.kind === 'players' ? 'players?invitar' : step.kind === 'close' ? 'settings' : 'rounds';

export function stepDescription(step: NextStep) {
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

export function stepAction(step: NextStep) {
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
