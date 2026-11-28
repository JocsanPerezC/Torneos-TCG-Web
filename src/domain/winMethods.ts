/**
 * Formas de victoria de Commander (regla de la casa "Forma de victoria"). El orden es el que
 * se muestra en la mesa; los valores coinciden con la restricción de `pod_results.win_method`.
 */
export const WIN_METHODS = [
  'combat',
  'commanderDamage',
  'noncombat',
  'combo',
  'poison',
  'alternate',
  'concession',
] as const;

export type WinMethod = (typeof WIN_METHODS)[number];

export function isWinMethod(value: unknown): value is WinMethod {
  return typeof value === 'string' && (WIN_METHODS as readonly string[]).includes(value);
}

/** Formas habilitadas en el torneo, en el orden canónico; sin lista guardada, todas. */
export function enabledWinMethods(winMethods?: readonly string[]): WinMethod[] {
  if (!winMethods?.length) return [...WIN_METHODS];
  const enabled = WIN_METHODS.filter((method) => winMethods.includes(method));
  return enabled.length ? enabled : [...WIN_METHODS];
}

/** Victorias de una forma; `averageSeconds`, solo si alguna de ellas tiene tiempo de mesa. */
export interface WinMethodCount {
  method: WinMethod;
  wins: number;
  averageSeconds?: number;
}

/** Agrupa victorias por forma: la más usada primero; si empatan, en el orden canónico. */
export function countWinMethods(
  entries: ReadonlyArray<{ method: WinMethod; seconds?: number }>,
): WinMethodCount[] {
  return WIN_METHODS.map((method) => {
    const matching = entries.filter((entry) => entry.method === method);
    const timed = matching.flatMap((entry) => (entry.seconds === undefined ? [] : [entry.seconds]));
    return {
      method,
      wins: matching.length,
      averageSeconds: timed.length
        ? Math.round(timed.reduce((total, seconds) => total + seconds, 0) / timed.length)
        : undefined,
    };
  })
    .filter((count) => count.wins > 0)
    .sort((a, b) => b.wins - a.wins);
}
