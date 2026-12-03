import i18n from '@/i18n';
import { TableSizeError } from '@/domain/tableSizes';
import { maxTournamentsPerOrganizer } from '@/domain/tournamentLimits';

/** Avisos del torneo que salen de la lógica pura, en el idioma de la interfaz. */

export const tournamentLimitMessage = () =>
  i18n.t('app.tournament.errors.tournamentLimit', { count: maxTournamentsPerOrganizer });

/** Por qué no se pudo armar las mesas de una ronda. */
export function pairingErrorMessage(reason: unknown) {
  if (reason instanceof TableSizeError) return i18n.t(`app.tournament.errors.${reason.reason}`);
  return reason instanceof Error ? reason.message : i18n.t('app.tournament.errors.pairingFailed');
}
