import { hasCompletePodOutcomes, isValidPodResult, standings } from '@/domain/scoring';
import { podDuration } from '@/domain/timing';
import type { Player, ResultOutcome, Tournament } from '@/domain/types';
import {
  countWinMethods,
  enabledWinMethods,
  type WinMethod,
  type WinMethodCount,
} from '@/domain/winMethods';

export interface PlayerHighlight {
  players: Player[];
  value: number;
}

export interface TableSeat {
  player: Player;
  points: number;
  kills: number;
}

export interface TableStatistic {
  roundNumber: number;
  tableNumber: number;
  players: Player[];
  /** Resultado de cada asiento, de mayor a menor puntaje. */
  seats: TableSeat[];
  pointDifference: number;
  kills: number;
}

export interface TableHighlight {
  tables: TableStatistic[];
  value: number;
}

export interface RivalryHighlight {
  pairs: Array<[Player, Player]>;
  value: number;
}

export interface ConsistencyHighlight extends PlayerHighlight {
  scores: number[];
}

export interface BestRoundHighlight extends PlayerHighlight {
  rounds: number[];
}

/** Ganadores de la mesa que terminó más rápido; `value` es la duración en segundos. */
export interface FastestWinHighlight extends PlayerHighlight {
  tables: Array<{ roundNumber: number; tableNumber: number }>;
}

export interface TournamentStatistics {
  completedRounds: number;
  hunter: PlayerHighlight;
  firstBlood: PlayerHighlight;
  unstoppable: PlayerHighlight;
  perfectAttendance: PlayerHighlight;
  rivals: RivalryHighlight;
  closestTable: TableHighlight;
  comeback: PlayerHighlight;
  drawRoyalty: PlayerHighlight;
  bestRound: BestRoundHighlight;
  bloodiestTable: TableHighlight;
  punchingBag: PlayerHighlight;
  losingStreak: PlayerHighlight;
  constant: ConsistencyHighlight;
  tableHead: PlayerHighlight;
  fastestWin: FastestWinHighlight;
  /** Quien más récords destacados acumula; desempata la clasificación. */
  figure?: { player: Player; titles: RecordKey[] };
}

export type RecordKey =
  | 'hunter'
  | 'firstBlood'
  | 'unstoppable'
  | 'perfectAttendance'
  | 'rivals'
  | 'closestTable'
  | 'comeback'
  | 'drawRoyalty'
  | 'bestRound'
  | 'bloodiestTable'
  | 'punchingBag'
  | 'losingStreak'
  | 'constant'
  | 'tableHead'
  | 'fastestWin';

/** Orden de lectura de los récords: primero los de mérito, al final los de mala suerte. */
export const RECORD_ORDER: RecordKey[] = [
  'hunter',
  'firstBlood',
  'tableHead',
  'unstoppable',
  'bestRound',
  'fastestWin',
  'comeback',
  'constant',
  'drawRoyalty',
  'perfectAttendance',
  'rivals',
  'punchingBag',
  'losingStreak',
  'closestTable',
  'bloodiestTable',
];

export const TABLE_RECORDS: RecordKey[] = ['closestTable', 'bloodiestTable'];

/** Con más dueños que esto, el récord no destaca a nadie y queda "sin dueño". */
export const MAX_RECORD_HOLDERS = 2;

// Valor mínimo para que un récord sea noticia (1 kill o 1 victoria no lo es).
const MIN_RECORD_VALUE: Partial<Record<RecordKey, number>> = {
  hunter: 2,
  unstoppable: 2,
  perfectAttendance: 2,
  drawRoyalty: 2,
  tableHead: 2,
  punchingBag: 2,
  losingStreak: 2,
};

const POSITIVE_RECORDS: RecordKey[] = [
  'hunter',
  'firstBlood',
  'tableHead',
  'unstoppable',
  'bestRound',
  'fastestWin',
  'comeback',
  'constant',
];

export type RecordStatus = 'notable' | 'empty' | 'crowded';

export function recordHolders(statistics: TournamentStatistics, key: RecordKey): number {
  const record = statistics[key];
  if ('tables' in record) return record.tables.length;
  if ('pairs' in record) return record.pairs.length;
  return record.players.length;
}

/** Dice si un récord tiene un dueño claro, si aún no tiene datos o si lo comparten demasiados. */
export function recordStatus(statistics: TournamentStatistics, key: RecordKey): RecordStatus {
  const holders = recordHolders(statistics, key);
  if (!holders || statistics[key].value < (MIN_RECORD_VALUE[key] ?? 0)) return 'empty';
  // La asistencia perfecta es un récord grupal: no importa cuántos la compartan.
  if (key !== 'perfectAttendance' && holders > MAX_RECORD_HOLDERS) return 'crowded';
  return 'notable';
}

function tournamentFigure(
  statistics: TournamentStatistics,
  ranks: Record<string, number>,
): TournamentStatistics['figure'] {
  const titles = new Map<string, { player: Player; titles: RecordKey[] }>();
  for (const key of POSITIVE_RECORDS) {
    if (recordStatus(statistics, key) !== 'notable') continue;
    for (const player of (statistics[key] as PlayerHighlight).players) {
      const entry = titles.get(player.id) ?? { player, titles: [] };
      entry.titles.push(key);
      titles.set(player.id, entry);
    }
  }
  return [...titles.values()].sort(
    (first, second) =>
      second.titles.length - first.titles.length ||
      (ranks[first.player.id] ?? Infinity) - (ranks[second.player.id] ?? Infinity),
  )[0];
}

function playerHighlight(players: Player[], values: Record<string, number>): PlayerHighlight {
  const value = Math.max(0, ...players.map((player) => values[player.id] ?? 0));
  return { value, players: value ? players.filter((player) => values[player.id] === value) : [] };
}

function tableHighlight(
  tables: TableStatistic[],
  value: number,
  predicate: (table: TableStatistic) => boolean,
): TableHighlight {
  return { value, tables: tables.filter(predicate) };
}

export function tournamentStatistics(tournament: Tournament): TournamentStatistics {
  const tracksKills = tournament.tracksKills !== false;
  const tracksFirstBlood = tournament.tracksFirstBlood === true;
  const completedRounds = tournament.rounds
    .filter((round) => round.status === 'completada')
    .sort((first, second) => first.number - second.number);
  const playersById = Object.fromEntries(tournament.players.map((player) => [player.id, player]));
  const kills = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const firstBloods = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const attendance = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const wins = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const losses = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const draws = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const bestScores = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const playerPoints = Object.fromEntries(
    tournament.players.map((player) => [player.id, [] as number[]]),
  );
  const winStreak = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const lossStreak = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const longestWinStreak = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const longestLossStreak = Object.fromEntries(tournament.players.map((player) => [player.id, 0]));
  const rivalries = new Map<string, number>();
  const tableStats: TableStatistic[] = [];

  for (const round of completedRounds) {
    const outcomes = new Map<string, ResultOutcome>();
    for (const pod of round.pods) {
      for (const playerId of pod.playerIds) attendance[playerId] = (attendance[playerId] ?? 0) + 1;
      for (let index = 0; index < pod.playerIds.length; index++)
        for (let next = index + 1; next < pod.playerIds.length; next++) {
          const key = [pod.playerIds[index], pod.playerIds[next]].sort().join('|');
          rivalries.set(key, (rivalries.get(key) ?? 0) + 1);
        }
      if (isValidPodResult(pod, tracksKills)) {
        const results = pod.results ?? [];
        const points = results.map((result) => result.points);
        tableStats.push({
          roundNumber: round.number,
          tableNumber: pod.number,
          players: pod.playerIds.flatMap((playerId) =>
            playersById[playerId] ? [playersById[playerId]] : [],
          ),
          seats: results
            .flatMap((result) =>
              playersById[result.playerId]
                ? [
                    {
                      player: playersById[result.playerId],
                      points: result.points,
                      kills: tracksKills ? result.kills : 0,
                    },
                  ]
                : [],
            )
            .sort((first, second) => second.points - first.points),
          pointDifference: Math.max(...points) - Math.min(...points),
          kills: tracksKills ? results.reduce((total, result) => total + result.kills, 0) : 0,
        });
        for (const result of results) {
          kills[result.playerId] = (kills[result.playerId] ?? 0) + (tracksKills ? result.kills : 0);
          firstBloods[result.playerId] =
            (firstBloods[result.playerId] ?? 0) + (tracksFirstBlood && result.firstBlood ? 1 : 0);
          bestScores[result.playerId] = Math.max(bestScores[result.playerId] ?? 0, result.points);
          playerPoints[result.playerId] = [...(playerPoints[result.playerId] ?? []), result.points];
        }
      }
      if (hasCompletePodOutcomes(pod, tracksKills))
        for (const result of pod.results ?? []) {
          outcomes.set(result.playerId, result.outcome!);
          if (result.outcome === 'win') wins[result.playerId] = (wins[result.playerId] ?? 0) + 1;
          else if (result.outcome === 'loss')
            losses[result.playerId] = (losses[result.playerId] ?? 0) + 1;
          else draws[result.playerId] = (draws[result.playerId] ?? 0) + 1;
        }
    }
    for (const player of tournament.players) {
      const outcome = outcomes.get(player.id);
      winStreak[player.id] = outcome === 'win' ? winStreak[player.id] + 1 : 0;
      lossStreak[player.id] = outcome === 'loss' ? lossStreak[player.id] + 1 : 0;
      longestWinStreak[player.id] = Math.max(longestWinStreak[player.id], winStreak[player.id]);
      longestLossStreak[player.id] = Math.max(longestLossStreak[player.id], lossStreak[player.id]);
    }
  }

  const rivalryValue = Math.max(0, ...rivalries.values());
  const rivalPairs =
    rivalryValue > 1
      ? [...rivalries.entries()]
          .filter(([, count]) => count === rivalryValue)
          .flatMap(([key]) => {
            const [firstId, secondId] = key.split('|');
            const first = playersById[firstId];
            const second = playersById[secondId];
            return first && second ? [[first, second] as [Player, Player]] : [];
          })
      : [];
  const closestValue = tableStats.length
    ? Math.min(...tableStats.map((table) => table.pointDifference))
    : 0;
  const bloodiestValue = Math.max(0, ...tableStats.map((table) => table.kills));
  const completedTournament = { ...tournament, rounds: completedRounds };
  const currentRanks = Object.fromEntries(
    standings(completedTournament).map((row) => [row.player.id, row.rank]),
  );
  const firstRanks = completedRounds.length
    ? Object.fromEntries(
        standings({ ...tournament, rounds: [completedRounds[0]] }).map((row) => [
          row.player.id,
          row.rank,
        ]),
      )
    : {};
  const rankGains = Object.fromEntries(
    tournament.players.map((player) => [
      player.id,
      Math.max(0, (firstRanks[player.id] ?? 0) - (currentRanks[player.id] ?? 0)),
    ]),
  );
  const consistencyCandidates = tournament.players.filter(
    (player) => (playerPoints[player.id] ?? []).length > 1,
  );
  const consistencyValue = consistencyCandidates.length
    ? Math.min(
        ...consistencyCandidates.map((player) => {
          const scores = playerPoints[player.id];
          return Math.max(...scores) - Math.min(...scores);
        }),
      )
    : 0;
  const consistencyPlayers = consistencyCandidates.filter((player) => {
    const scores = playerPoints[player.id];
    return Math.max(...scores) - Math.min(...scores) === consistencyValue;
  });
  const bestRoundValue = Math.max(0, ...Object.values(bestScores));

  // Victoria más rápida: la mesa con resultados completos y tiempo registrado que terminó antes.
  const timedWins = completedRounds.flatMap((round) =>
    round.pods.flatMap((pod) => {
      const duration = podDuration(round, pod);
      const winners = (pod.results ?? [])
        .filter((result) => result.outcome === 'win')
        .flatMap((result) => (playersById[result.playerId] ? [playersById[result.playerId]] : []));
      return duration !== undefined && winners.length && hasCompletePodOutcomes(pod)
        ? [
            {
              seconds: Math.round(duration / 1000),
              winners,
              round: round.number,
              table: pod.number,
            },
          ]
        : [];
    }),
  );
  const fastestSeconds = timedWins.length ? Math.min(...timedWins.map((win) => win.seconds)) : 0;
  const fastestTables = timedWins.filter((win) => win.seconds === fastestSeconds);

  const statistics: TournamentStatistics = {
    completedRounds: completedRounds.length,
    hunter: playerHighlight(tournament.players, kills),
    firstBlood: playerHighlight(tournament.players, firstBloods),
    unstoppable: playerHighlight(tournament.players, longestWinStreak),
    perfectAttendance: completedRounds.length
      ? {
          value: completedRounds.length,
          players: tournament.players.filter(
            (player) => attendance[player.id] === completedRounds.length,
          ),
        }
      : { value: 0, players: [] },
    rivals: { value: rivalPairs.length ? rivalryValue : 0, pairs: rivalPairs },
    closestTable: tableStats.length
      ? tableHighlight(tableStats, closestValue, (table) => table.pointDifference === closestValue)
      : { value: 0, tables: [] },
    comeback: playerHighlight(tournament.players, rankGains),
    drawRoyalty: playerHighlight(tournament.players, draws),
    bestRound: {
      ...playerHighlight(tournament.players, bestScores),
      rounds: bestRoundValue
        ? [
            ...new Set(
              completedRounds.flatMap((round) =>
                round.pods.flatMap((pod) =>
                  (pod.results ?? [])
                    .filter((result) => result.points === bestRoundValue)
                    .map(() => round.number),
                ),
              ),
            ),
          ]
        : [],
    },
    bloodiestTable: bloodiestValue
      ? tableHighlight(tableStats, bloodiestValue, (table) => table.kills === bloodiestValue)
      : { value: 0, tables: [] },
    punchingBag: playerHighlight(tournament.players, losses),
    losingStreak: playerHighlight(tournament.players, longestLossStreak),
    constant: {
      value: consistencyPlayers.length ? consistencyValue : 0,
      players: consistencyPlayers,
      scores: consistencyPlayers.length ? playerPoints[consistencyPlayers[0].id] : [],
    },
    tableHead: playerHighlight(tournament.players, wins),
    fastestWin: {
      value: fastestSeconds,
      players: [
        ...new Map(
          fastestTables.flatMap((win) => win.winners).map((player) => [player.id, player]),
        ).values(),
      ],
      tables: fastestTables.map((win) => ({ roundNumber: win.round, tableNumber: win.table })),
    },
  };
  statistics.figure = tournamentFigure(statistics, currentRanks);
  return statistics;
}

/** "Así se ganó el torneo": victorias por forma, especialistas, la vía más rápida y rarezas. */
export interface WinMethodStatistics {
  /** Victorias con forma anotada en rondas terminadas. */
  total: number;
  methods: WinMethodCount[];
  /** Quien más ganó con una misma forma (2 o más, y como mucho dos personas). */
  specialists: Array<{ player: Player; method: WinMethod }>;
  specialistValue: number;
  /** Forma con menor tiempo promedio; solo si hay al menos dos formas con tiempo. */
  fastest?: { method: WinMethod; averageSeconds: number };
  /** Formas que se vieron una sola vez (con al menos 3 victorias anotadas; como mucho 2). */
  rare: Array<{ method: WinMethod; player: Player; roundNumber: number; tableNumber: number }>;
}

const MIN_SPECIALIST_WINS = 2;
const MIN_WINS_FOR_RARITIES = 3;
/** Más rarezas que esto ya no son raras: se muestran las primeras. */
const MAX_RARITIES = 2;

export function winMethodStatistics(tournament: Tournament): WinMethodStatistics {
  const empty: WinMethodStatistics = {
    total: 0,
    methods: [],
    specialists: [],
    specialistValue: 0,
    rare: [],
  };
  if (!tournament.tracksWinMethod) return empty;
  const enabled = enabledWinMethods(tournament.winMethods);
  const playersById = new Map(tournament.players.map((player) => [player.id, player]));
  const wins = tournament.rounds
    .filter((round) => round.status === 'completada')
    .flatMap((round) =>
      round.pods.flatMap((pod) => {
        const duration = podDuration(round, pod);
        return (pod.results ?? []).flatMap((result) => {
          const player = playersById.get(result.playerId);
          return result.outcome === 'win' &&
            result.winMethod &&
            enabled.includes(result.winMethod) &&
            player
            ? [
                {
                  method: result.winMethod,
                  player,
                  seconds: duration === undefined ? undefined : Math.round(duration / 1000),
                  roundNumber: round.number,
                  tableNumber: pod.number,
                },
              ]
            : [];
        });
      }),
    );
  if (!wins.length) return empty;

  const methods = countWinMethods(wins);
  const byPlayerMethod = new Map<string, { player: Player; method: WinMethod; wins: number }>();
  for (const win of wins) {
    const key = `${win.player.id}|${win.method}`;
    const entry = byPlayerMethod.get(key) ?? { player: win.player, method: win.method, wins: 0 };
    entry.wins += 1;
    byPlayerMethod.set(key, entry);
  }
  const specialistValue = Math.max(...[...byPlayerMethod.values()].map((entry) => entry.wins));
  const specialists = [...byPlayerMethod.values()].filter(
    (entry) => entry.wins === specialistValue,
  );
  const timed = methods.filter((count) => count.averageSeconds !== undefined);
  const fastest =
    timed.length >= 2
      ? timed.reduce((best, count) => (count.averageSeconds! < best.averageSeconds! ? count : best))
      : undefined;

  return {
    total: wins.length,
    methods,
    ...(specialistValue >= MIN_SPECIALIST_WINS && specialists.length <= MAX_RECORD_HOLDERS
      ? {
          specialists: specialists.map(({ player, method }) => ({ player, method })),
          specialistValue,
        }
      : { specialists: [], specialistValue: 0 }),
    fastest: fastest && { method: fastest.method, averageSeconds: fastest.averageSeconds! },
    rare:
      wins.length >= MIN_WINS_FOR_RARITIES && methods.length > 1
        ? methods
            .filter((count) => count.wins === 1)
            .map((count) => {
              const win = wins.find((entry) => entry.method === count.method)!;
              return {
                method: win.method,
                player: win.player,
                roundNumber: win.roundNumber,
                tableNumber: win.tableNumber,
              };
            })
            .slice(0, MAX_RARITIES)
        : [],
  };
}
