import type { OutReason, SeatState } from '@/domain/lifeCounter';

/** Datos de cada asiento del contador que comparten el tablero, el panel y las herramientas. */

export const SEAT_COLORS = ['blue', 'red', 'green', 'violet', 'orange', 'teal'] as const;

export const seatName = (
  seat: SeatState | undefined,
  index: number,
  t: (key: string, options?: Record<string, unknown>) => string,
) => seat?.name ?? t('app.counter.player', { number: index + 1 });

export const OUT_LABEL: Record<OutReason, string> = {
  life: 'app.counter.outLife',
  poison: 'app.counter.outPoison',
  commander: 'app.counter.outCommander',
};

/**
 * Giro de cada asiento para que mire a su jugador con el teléfono en el centro de la mesa.
 * Con 2 jugadores quedan enfrentados; con más, en dos columnas laterales y, si sobra uno,
 * en la cabecera inferior.
 */
export function seatRotation(index: number, players: number) {
  if (players === 2) return index === 0 ? 180 : 0;
  if (players % 2 === 1 && index === players - 1) return 0;
  return index % 2 === 0 ? 90 : 270;
}
