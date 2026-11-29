import { hasCompletePodOutcomes, isValidPodResult } from '@/domain/scoring';
import type { Pod, Tournament } from '@/domain/types';
import { enabledWinMethods } from '@/domain/winMethods';

/** Por qué no se puede guardar una mesa; coincide con las claves de `app.messages`. */
export type PodSaveError = 'completeResults' | 'completeResultsWithoutKills' | 'outcomeRequired';

/** Valida los resultados de una mesa con las reglas del torneo. */
export function podSaveError(
  tournament: Pick<Tournament, 'tracksKills'>,
  pod: Pod,
): PodSaveError | undefined {
  const tracksKills = tournament.tracksKills !== false;
  if (!isValidPodResult(pod, tracksKills))
    return tracksKills ? 'completeResults' : 'completeResultsWithoutKills';
  if (!hasCompletePodOutcomes(pod, tracksKills)) return 'outcomeRequired';
  return undefined;
}

/** Mesas de la ronda a las que todavía les falta algún resultado válido. */
export function pendingPods(tournament: Pick<Tournament, 'tracksKills'>, pods: Pod[]): Pod[] {
  return pods.filter((pod) => podSaveError(tournament, pod) !== undefined);
}

/**
 * La mesa tal como se guarda: la primera vez que queda completa se anota la hora (si el
 * organizador ya la corrigió, se respeta) y la forma de victoria solo queda en el ganador y
 * si es una de las habilitadas. Lo usan el torneo real y el modo prueba.
 */
export function preparePodForSave(
  tournament: Pick<Tournament, 'tracksWinMethod' | 'winMethods'>,
  pod: Pod,
  now = new Date(),
): Pod {
  const winMethods = tournament.tracksWinMethod ? enabledWinMethods(tournament.winMethods) : [];
  return {
    ...pod,
    finishedAt: pod.finishedAt ?? now.toISOString(),
    results: pod.results?.map((result) => ({
      ...result,
      winMethod:
        result.outcome === 'win' && result.winMethod && winMethods.includes(result.winMethod)
          ? result.winMethod
          : undefined,
    })),
  };
}
