/**
 * Estado del contador de vidas de Commander: vida, veneno, impuesto y daño de comandante de cada
 * asiento, y quién tiene el monarca y la iniciativa. Lógica pura: la pantalla solo la muestra.
 */

export const PLAYER_OPTIONS = [2, 3, 4, 5, 6] as const;
export const LIFE_OPTIONS = [20, 30, 40] as const;
/** Daño de un mismo comandante que elimina a un jugador. */
export const COMMANDER_DAMAGE_LIMIT = 21;
/** Contadores de veneno que eliminan a un jugador. */
export const POISON_LIMIT = 10;
/** Maná extra por cada vez que el comandante ya se lanzó desde la zona de mando. */
export const TAX_STEP = 2;
/** Largo máximo del nombre de un asiento: tiene que caber en la pastilla del asiento. */
export const SEAT_NAME_LIMIT = 20;

export interface SeatState {
  /** Nombre que eligió la mesa; sin definir, se muestra «Jugador N». */
  name?: string;
  life: number;
  poison: number;
  /** Dos comandantes (compañeros o trasfondo): daño e impuesto van por separado. */
  partner: boolean;
  /** Veces que se lanzó cada comandante desde la zona de mando: [principal, compañero]. */
  casts: [number, number];
  /** Daño recibido de cada rival: damage[asiento rival] = [principal, compañero]. */
  damage: [number, number][];
}

export interface CounterState {
  players: number;
  startingLife: number;
  seats: SeatState[];
  /** Asiento con el monarca, si alguien lo tiene. */
  monarch?: number;
  /** Asiento con la iniciativa, si alguien la tiene. */
  initiative?: number;
}

export type OutReason = 'life' | 'poison' | 'commander';

/**
 * Partida nueva. `names` conserva los nombres de la mesa al reiniciar o cambiar la cantidad de
 * jugadores (los asientos que siguen existiendo mantienen el suyo).
 */
export function freshCounter(
  players: number,
  startingLife: number,
  names: (string | undefined)[] = [],
): CounterState {
  return {
    players,
    startingLife,
    seats: Array.from({ length: players }, (_, index) => ({
      ...(names[index] ? { name: names[index] } : {}),
      life: startingLife,
      poison: 0,
      partner: false,
      casts: [0, 0],
      damage: Array.from({ length: players }, () => [0, 0] as [number, number]),
    })),
  };
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value);

/**
 * Lee una partida guardada. Acepta el formato anterior (solo `lives`) y descarta lo que no tenga
 * la forma esperada.
 */
export function restoreCounter(saved: unknown): CounterState | undefined {
  if (!saved || typeof saved !== 'object') return undefined;
  const value = saved as Record<string, unknown>;
  const players = value.players;
  const startingLife = value.startingLife;
  if (!PLAYER_OPTIONS.includes(players as 2) || !isCount(startingLife)) return undefined;
  const count = players as number;
  const base = freshCounter(count, startingLife);
  // Formato anterior: { players, startingLife, lives: number[] }.
  if (Array.isArray(value.lives)) {
    const lives = value.lives;
    if (lives.length !== count || !lives.every(isCount)) return undefined;
    return { ...base, seats: base.seats.map((seat, index) => ({ ...seat, life: lives[index] })) };
  }
  if (!Array.isArray(value.seats) || value.seats.length !== count) return undefined;
  const seats = value.seats.map((raw, index) => {
    const seat = (raw ?? {}) as Partial<SeatState>;
    const fallback = base.seats[index];
    const pair = (item: unknown): [number, number] =>
      Array.isArray(item) && item.length === 2 && item.every(isCount)
        ? [Math.max(0, item[0]), Math.max(0, item[1])]
        : [0, 0];
    const name = typeof seat.name === 'string' ? cleanName(seat.name) : undefined;
    return {
      ...(name ? { name } : {}),
      life: isCount(seat.life) ? seat.life : fallback.life,
      poison: isCount(seat.poison) ? Math.max(0, seat.poison) : 0,
      partner: seat.partner === true,
      casts: pair(seat.casts),
      damage: Array.from({ length: count }, (_, from) =>
        Array.isArray(seat.damage) ? pair(seat.damage[from]) : ([0, 0] as [number, number]),
      ),
    };
  });
  const holder = (seat: unknown) => (isCount(seat) && seat >= 0 && seat < count ? seat : undefined);
  return { ...base, seats, monarch: holder(value.monarch), initiative: holder(value.initiative) };
}

function cleanName(name: string) {
  return name.trim().slice(0, SEAT_NAME_LIMIT) || undefined;
}

/** Cambia el nombre de un asiento; vacío vuelve a «Jugador N». */
export function renameSeat(state: CounterState, index: number, name: string): CounterState {
  return {
    ...state,
    seats: state.seats.map((seat, seatIndex) => {
      if (seatIndex !== index) return seat;
      const { name: _previous, ...rest } = seat;
      void _previous;
      const clean = cleanName(name);
      return clean ? { ...rest, name: clean } : rest;
    }),
  };
}

const updateSeat = (state: CounterState, index: number, next: (seat: SeatState) => SeatState) => ({
  ...state,
  seats: state.seats.map((seat, seatIndex) => (seatIndex === index ? next(seat) : seat)),
});

export function changeLife(state: CounterState, index: number, delta: number): CounterState {
  return updateSeat(state, index, (seat) => ({ ...seat, life: seat.life + delta }));
}

export function changePoison(state: CounterState, index: number, delta: number): CounterState {
  return updateSeat(state, index, (seat) => ({
    ...seat,
    poison: Math.max(0, seat.poison + delta),
  }));
}

export function changeCasts(
  state: CounterState,
  index: number,
  commander: 0 | 1,
  delta: number,
): CounterState {
  return updateSeat(state, index, (seat) => {
    const casts: [number, number] = [...seat.casts];
    casts[commander] = Math.max(0, casts[commander] + delta);
    return { ...seat, casts };
  });
}

/**
 * Daño de comandante que recibe `target` del comandante `commander` de `from`. Como en el juego,
 * ese daño también se pierde de vida; nunca baja de 0.
 */
export function changeCommanderDamage(
  state: CounterState,
  target: number,
  from: number,
  commander: 0 | 1,
  delta: number,
): CounterState {
  if (target === from) return state;
  return updateSeat(state, target, (seat) => {
    const current = seat.damage[from][commander];
    const next = Math.max(0, current + delta);
    const applied = next - current;
    if (!applied) return seat;
    const damage = seat.damage.map((pair, seatIndex) => {
      if (seatIndex !== from) return pair;
      const updated: [number, number] = [...pair];
      updated[commander] = next;
      return updated;
    });
    return { ...seat, damage, life: seat.life - applied };
  });
}

export function setPartner(state: CounterState, index: number, partner: boolean): CounterState {
  return updateSeat(state, index, (seat) => ({ ...seat, partner }));
}

/** Pasa el monarca o la iniciativa a un asiento; tocar al que ya lo tiene lo quita. */
export function toggleHolder(
  state: CounterState,
  token: 'monarch' | 'initiative',
  index: number,
): CounterState {
  return { ...state, [token]: state[token] === index ? undefined : index };
}

/** Por qué quedó fuera un asiento, o nada si sigue en juego. */
export function outReason(seat: SeatState): OutReason | undefined {
  if (seat.life <= 0) return 'life';
  if (seat.poison >= POISON_LIMIT) return 'poison';
  if (seat.damage.some((pair) => pair.some((value) => value >= COMMANDER_DAMAGE_LIMIT)))
    return 'commander';
  return undefined;
}

/** El daño de comandante más alto que recibió un asiento (para mostrarlo en la ficha). */
export function highestCommanderDamage(seat: SeatState): number {
  return Math.max(0, ...seat.damage.flat());
}
