import type { PlayerDeck } from '@/domain/types';

/** Visibilidad del perfil de una cuenta; coincide con `profiles.profile_visibility`. */
export type ProfileVisibility = 'private' | 'public';

/** Un torneo del historial del perfil público, con el mazo con el que se inscribió. */
export type ProfileTournament = {
  id: string;
  name: string;
  format: string;
  publicSlug: string;
  createdAt: string;
  playerCount: number;
  position: number;
  /** Falso mientras el torneo sigue en juego: la posición es provisional. */
  isFinal: boolean;
  roundsPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  points: number;
  kills: number;
  deck?: PlayerDeck;
};

/**
 * Totales del perfil a partir del historial, igual que `get_my_player_statistics`: los podios
 * solo cuentan en torneos terminados (finalizados o con todas sus rondas completadas).
 */
export function profileStatistics(history: ProfileTournament[]) {
  const sum = (key: 'roundsPlayed' | 'wins' | 'losses' | 'draws' | 'points' | 'kills') =>
    history.reduce((total, entry) => total + entry[key], 0);
  return {
    tournamentsPlayed: history.length,
    roundsPlayed: sum('roundsPlayed'),
    wins: sum('wins'),
    losses: sum('losses'),
    draws: sum('draws'),
    points: sum('points'),
    kills: sum('kills'),
    podiums: history.filter((entry) => entry.isFinal && entry.position <= 3).length,
  };
}

export type ProfileCommander = {
  name: string;
  image?: string;
  colors: string;
  tournaments: number;
  wins: number;
  draws: number;
  losses: number;
  roundsPlayed: number;
  /** Como en la clasificación: el empate vale media victoria. Sin mesas decididas, no hay. */
  winRate?: number;
};

/**
 * Comandantes con los que jugó, a partir del mazo de cada inscripción: el más jugado primero y,
 * si empatan, el que más ganó. Las inscripciones sin comandante no cuentan.
 */
export function profileCommanders(history: ProfileTournament[]): ProfileCommander[] {
  const byName = new Map<string, ProfileCommander>();
  // El historial llega del más reciente al más antiguo: la imagen y colores son los últimos usados.
  for (const entry of history) {
    const name = entry.deck?.commander?.trim();
    if (!name) continue;
    const key = name.toLocaleLowerCase();
    const current = byName.get(key) ?? {
      name,
      image: entry.deck?.commanderImage,
      colors: entry.deck?.colors ?? '',
      tournaments: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      roundsPlayed: 0,
    };
    current.tournaments += 1;
    current.wins += entry.wins;
    current.draws += entry.draws;
    current.losses += entry.losses;
    current.roundsPlayed += entry.roundsPlayed;
    byName.set(key, current);
  }
  for (const commander of byName.values()) {
    const decided = commander.wins + commander.draws + commander.losses;
    commander.winRate = decided
      ? Math.round(((commander.wins + commander.draws * 0.5) / decided) * 100)
      : undefined;
  }
  return [...byName.values()].sort(
    (a, b) => b.tournaments - a.tournaments || b.wins - a.wins || a.name.localeCompare(b.name),
  );
}
