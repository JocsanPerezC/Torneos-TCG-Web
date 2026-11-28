import type { Bracket, RuleTag } from '@/domain/tournamentRules';
import type { WinMethod } from '@/domain/winMethods';

export type TournamentStatus = 'activo' | 'finalizado';
export type RoundStatus = 'borrador' | 'activa' | 'completada';
export type ResultOutcome = 'win' | 'loss' | 'draw';
/** "Foto" del mazo con el que un jugador se inscribió en un torneo. */
export interface PlayerDeck {
  name: string;
  url: string;
  commander?: string;
  commanderImage?: string;
  /** Identidad de color en orden WUBRG. */
  colors: string;
}
export interface Player {
  id: string;
  name: string;
  active: boolean;
  tieBreaker: number;
  profileId?: string;
  avatarUrl?: string;
  /** Mazo elegido por el jugador para este torneo (opcional). */
  deck?: PlayerDeck;
}
export interface Result {
  playerId: string;
  points: number;
  kills: number;
  firstBlood?: boolean;
  outcome?: ResultOutcome;
  /** Cómo ganó, solo en el resultado del ganador y si el torneo registra la forma de victoria. */
  winMethod?: WinMethod;
}
export interface Pod {
  id: string;
  number: number;
  playerIds: string[];
  results?: Result[];
  notes?: string;
  /** Momento en que la mesa quedó con todos sus resultados; lo puede corregir el organizador. */
  finishedAt?: string;
}
export interface Round {
  id: string;
  number: number;
  status: RoundStatus;
  seed: number;
  startedAt?: string;
  endedAt?: string;
  pods: Pod[];
}
export interface Tournament {
  id: string;
  ownerId: string;
  name: string;
  format: string;
  information: string;
  plannedRounds: number;
  status: TournamentStatus;
  isPublic: boolean;
  publicSlug: string;
  maxPlayers: number;
  maxTables: number;
  /** Registra kills y las usa como desempate. */
  tracksKills?: boolean;
  /** Permite marcar una sola primera sangre por mesa. */
  tracksFirstBlood?: boolean;
  /** Registra cómo ganó el ganador de cada mesa. Sin definir: la base aún no tiene la columna. */
  tracksWinMethod?: boolean;
  /** Formas de victoria que se ofrecen en la mesa (al menos una). */
  winMethods?: WinMethod[];
  /**
   * Bracket máximo permitido (informativo). `null`: sin límite; sin definir: la base aún no
   * tiene la columna.
   */
  maxBracket?: Bracket | null;
  /** Etiquetas informativas (proxies, banlist, mulligan) de la página del torneo. */
  ruleTags?: RuleTag[];
  players: Player[];
  rounds: Round[];
  createdAt: string;
}
export interface Standing {
  player: Player;
  rank: number;
  points: number;
  kills: number;
  firstBloods: number;
  roundsPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  opponentStrength: number;
  /** Duración promedio (ms) de las mesas que ganó con tiempo registrado. Solo informativo. */
  averageWinTime?: number;
}

export const uid = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    return crypto.randomUUID();

  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function')
    crypto.getRandomValues(bytes);
  else
    for (let index = 0; index < bytes.length; index += 1)
      bytes[index] = Math.floor(Math.random() * 256);

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  let value = '';
  for (const byte of bytes) value += byte.toString(16).padStart(2, '0');
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
};
export const normalizeName = (name: string) => name.trim().toLocaleLowerCase();
