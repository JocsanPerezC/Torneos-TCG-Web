import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { AuthContext, type AuthStore } from '@/state/AuthContext';
import { TournamentProvider, useTournaments } from '@/state/TournamentContext';
import i18n from '@/i18n';

// Modo demo: sin Supabase, los torneos viven en localStorage.
vi.mock('@/lib/supabase/client', () => ({
  supabaseConfigured: false,
  loadSupabase: async () => null,
  hasStoredSession: () => false,
}));

const storageKey = 'torneos-tcg.tournaments.v1';
const errorText = (key: string) => i18n.t(`app.tournament.errors.${key}`);
const auth = { user: null, isSuperAdmin: false } as unknown as AuthStore;

function setup() {
  let store: ReturnType<typeof useTournaments> | undefined;
  function Probe() {
    store = useTournaments();
    return null;
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={auth}>
      <TournamentProvider>{children}</TournamentProvider>
    </AuthContext.Provider>
  );
  render(<Probe />, { wrapper });
  return () => store!;
}

describe('TournamentProvider en modo demo', () => {
  beforeEach(() => localStorage.clear());

  it('guarda cada cambio en el navegador para que sobreviva a una recarga', () => {
    const store = setup();
    const demo = store().tournaments[0];
    expect(demo).toBeDefined();

    act(() => {
      store().addPlayers(demo.id, ['Nueva Jugadora']);
    });

    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as Array<{
      id: string;
      players: Array<{ name: string }>;
    }>;
    const savedDemo = saved.find((tournament) => tournament.id === demo.id);
    expect(savedDemo?.players.map((player) => player.name)).toContain('Nueva Jugadora');
  });

  it('crea torneos con kills activadas y primera sangre desactivada por defecto', async () => {
    const store = setup();
    let created: Awaited<ReturnType<ReturnType<typeof useTournaments>['createTournament']>>;

    await act(async () => {
      created = await store().createTournament({
        name: 'Liga',
        format: 'Commander',
        plannedRounds: 3,
        isPublic: true,
      });
    });

    expect(created!).toMatchObject({ tracksKills: true, tracksFirstBlood: false });
  });

  it('restaura los defaults de reglas al cargar un torneo local anterior', () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify([
        {
          id: 'legacy',
          ownerId: 'owner',
          name: 'Anterior',
          format: 'Commander',
          information: '',
          plannedRounds: 3,
          status: 'activo',
          isPublic: true,
          publicSlug: 'anterior',
          maxPlayers: 32,
          maxTables: 8,
          players: [],
          rounds: [],
          createdAt: '',
        },
      ]),
    );

    const store = setup();
    expect(store().tournaments).toContainEqual(
      expect.objectContaining({
        id: 'legacy',
        tracksKills: true,
        tracksFirstBlood: false,
      }),
    );
  });

  it('guarda la forma de victoria solo en el ganador y si está habilitada', () => {
    const players = ['a', 'b', 'c'].map((id) => ({ id, name: id, active: true, tieBreaker: 0 }));
    const pod = { id: 'pod', number: 1, playerIds: ['a', 'b', 'c'] };
    localStorage.setItem(
      storageKey,
      JSON.stringify([
        {
          id: 'casa',
          ownerId: 'owner',
          name: 'Reglas de la casa',
          format: 'Commander',
          information: '',
          plannedRounds: 3,
          status: 'activo',
          isPublic: true,
          publicSlug: 'casa',
          maxPlayers: 32,
          maxTables: 8,
          tracksKills: true,
          tracksWinMethod: true,
          winMethods: ['combo', 'poison'],
          players,
          rounds: [{ id: 'r1', number: 1, status: 'activa', seed: 1, pods: [pod] }],
          createdAt: '',
        },
      ]),
    );
    const store = setup();
    const save = (winMethod: 'combo' | 'combat') =>
      act(() => {
        store().savePod('casa', 'r1', 'pod', {
          ...pod,
          results: [
            { playerId: 'a', points: 3, kills: 0, outcome: 'win', winMethod },
            { playerId: 'b', points: 0, kills: 0, outcome: 'loss', winMethod: 'combo' },
            { playerId: 'c', points: 0, kills: 0, outcome: 'loss' },
          ],
        });
      });
    const results = () =>
      store().tournaments.find((item) => item.id === 'casa')!.rounds[0].pods[0].results!;

    save('combo');
    expect(results().map((result) => result.winMethod)).toEqual(['combo', undefined, undefined]);

    // "Combate" no está entre las formas habilitadas del torneo: no se guarda.
    save('combat');
    expect(results()[0].winMethod).toBeUndefined();
  });

  it('al terminar la ronda nombra las mesas sin resultado, y la última ronda se puede reabrir', () => {
    const players = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({
      id,
      name: id,
      active: true,
      tieBreaker: 0,
    }));
    const done = (playerIds: string[]) =>
      playerIds.map((playerId, index) => ({
        playerId,
        points: index ? 0 : 3,
        kills: 0,
        outcome: index ? ('loss' as const) : ('win' as const),
      }));
    localStorage.setItem(
      storageKey,
      JSON.stringify([
        {
          id: 'liga',
          ownerId: 'owner',
          name: 'Liga',
          format: 'Commander',
          information: '',
          plannedRounds: 3,
          status: 'activo',
          isPublic: true,
          publicSlug: 'liga',
          maxPlayers: 32,
          maxTables: 8,
          tracksKills: true,
          players,
          rounds: [
            {
              id: 'r1',
              number: 1,
              status: 'activa',
              seed: 1,
              startedAt: new Date().toISOString(),
              pods: [
                { id: 'p1', number: 1, playerIds: ['a', 'b', 'c'], results: done(['a', 'b', 'c']) },
                { id: 'p2', number: 2, playerIds: ['d', 'e', 'f'] },
              ],
            },
          ],
          createdAt: '',
        },
      ]),
    );
    const store = setup();
    const round = () => store().tournaments.find((item) => item.id === 'liga')!.rounds[0];

    let error: string | undefined;
    act(() => {
      error = store().completeRound('liga', 'r1');
    });
    expect(error).toContain('2');
    expect(round().status).toBe('activa');

    act(() => {
      store().savePod('liga', 'r1', 'p2', {
        id: 'p2',
        number: 2,
        playerIds: ['d', 'e', 'f'],
        results: done(['d', 'e', 'f']),
      });
    });
    act(() => {
      error = store().completeRound('liga', 'r1');
    });
    expect(error).toBeUndefined();
    expect(round().status).toBe('completada');

    act(() => {
      error = store().reopenRound('liga', 'r1');
    });
    expect(error).toBeUndefined();
    expect(round().status).toBe('activa');
    expect(round().endedAt).toBeUndefined();
  });
});

describe('Un torneo completo en modo demo', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  /** Gana el primero de cada mesa; los demás pierden. */
  const results = (playerIds: string[]) =>
    playerIds.map((playerId, index) => ({
      playerId,
      points: index ? 0 : 3,
      kills: index ? 0 : 1,
      outcome: index ? ('loss' as const) : ('win' as const),
    }));

  it('crea, inscribe, juega todas las rondas sin repetir rivales y finaliza', async () => {
    const store = setup();
    const names = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Felipe', 'Gabriela', 'Hugo'];
    let id = '';
    await act(async () => {
      id = (
        await store().createTournament({
          name: 'Liga del sábado',
          format: 'Commander',
          plannedRounds: 2,
          isPublic: true,
          players: names,
        })
      ).id;
    });
    const tournament = () => store().tournaments.find((item) => item.id === id)!;
    let message: string | undefined;

    // Inscripción: los repetidos (sin importar mayúsculas) se avisan y no se agregan.
    let added: ReturnType<ReturnType<typeof useTournaments>['addPlayers']>;
    act(() => {
      added = store().addPlayers(id, ['Iván', 'ana', '  ']);
    });
    expect(added!).toMatchObject({ added: 1, duplicate: 'ana' });
    expect(tournament().players).toHaveLength(9);

    const playRound = async (number: number) => {
      await act(async () => {
        message = await store().generateRound(id);
      });
      expect(message).toBeUndefined();
      const round = tournament().rounds[number - 1];
      expect(round).toMatchObject({ number, status: 'borrador' });
      // Todos los activos juegan, una sola vez, en mesas de 3 a 5.
      const seated = round.pods.flatMap((pod) => pod.playerIds);
      expect(new Set(seated).size).toBe(9);
      expect(seated).toHaveLength(9);
      for (const pod of round.pods) expect(pod.playerIds.length).toBeGreaterThanOrEqual(3);

      // No se termina una ronda sin iniciar ni se inicia dos veces.
      act(() => {
        message = store().completeRound(id, round.id);
      });
      expect(message).toBe(errorText('startFirst'));
      act(() => {
        message = store().startRound(id, round.id);
      });
      expect(message).toBeUndefined();
      expect(tournament().rounds[number - 1].startedAt).toBeDefined();
      act(() => {
        message = store().startRound(id, round.id);
      });
      expect(message).toBeDefined();

      // Una mesa sin resultados no se guarda; con resultados, sí.
      const [first, ...rest] = round.pods;
      act(() => {
        message = store().savePod(id, round.id, first.id, { ...first, results: [] });
      });
      expect(tournament().rounds[number - 1].pods[0].results).toBeUndefined();
      for (const pod of [first, ...rest])
        act(() => {
          store().savePod(id, round.id, pod.id, { ...pod, results: results(pod.playerIds) });
        });
      act(() => {
        message = store().completeRound(id, round.id);
      });
      expect(message).toBeUndefined();
      expect(tournament().rounds[number - 1]).toMatchObject({ status: 'completada' });
      return round;
    };

    const first = await playRound(1);
    // Con la ronda 1 cerrada, la 2 se arma sin repetir rivales (con 9 jugadores es posible).
    const second = await playRound(2);
    const rivals = new Set(
      first.pods.flatMap((pod) =>
        pod.playerIds.flatMap((a) => pod.playerIds.filter((b) => a < b).map((b) => `${a}|${b}`)),
      ),
    );
    const repeats = second.pods.flatMap((pod) =>
      pod.playerIds.flatMap((a) =>
        pod.playerIds.filter((b) => a < b && rivals.has(`${a}|${b}`)).map((b) => `${a}|${b}`),
      ),
    );
    expect(repeats).toEqual([]);

    // Terminar la última ronda deja marcado el torneo para ir a la clasificación.
    expect(sessionStorage.getItem('torneos-tcg.completed-tournament')).toBe(id);

    // Clasificación: cada jugador aparece una vez, ordenada por puntos.
    const rows = store().standingsFor(id);
    expect(rows).toHaveLength(9);
    expect(rows.map((row) => row.points)).toEqual(
      [...rows.map((row) => row.points)].sort((a, b) => b - a),
    );
    expect(rows.reduce((total, row) => total + row.points, 0)).toBe(3 * 6);

    // Todas las rondas planificadas: no hay otra; finalizado, es solo de lectura.
    await act(async () => {
      message = await store().generateRound(id);
    });
    expect(message).toBe(errorText('allRounds'));
    act(() => {
      store().updateTournament(id, { status: 'finalizado' });
    });
    await act(async () => {
      message = await store().generateRound(id);
    });
    expect(message).toBe(errorText('readOnly'));

    // Todo queda guardado en el navegador.
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as Array<{
      id: string;
      status: string;
      rounds: unknown[];
    }>;
    expect(saved.find((item) => item.id === id)).toMatchObject({
      status: 'finalizado',
      rounds: [expect.anything(), expect.anything()],
    });
  });

  it('en una ronda en borrador mueve jugadores entre mesas dentro de los límites y la puede borrar', async () => {
    const store = setup();
    let id = '';
    await act(async () => {
      id = (
        await store().createTournament({
          name: 'Mesas',
          format: 'Commander',
          plannedRounds: 3,
          isPublic: true,
          players: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
        })
      ).id;
    });
    const tournament = () => store().tournaments.find((item) => item.id === id)!;
    await act(async () => {
      await store().generateRound(id);
    });
    const round = tournament().rounds[0];
    // 7 jugadores: una mesa de 4 y otra de 3.
    const big = round.pods.find((pod) => pod.playerIds.length === 4)!;
    const small = round.pods.find((pod) => pod.playerIds.length === 3)!;
    let message: string | undefined;

    act(() => {
      message = store().movePlayer(id, round.id, small.playerIds[0], big.id);
    });
    expect(message).toBe(errorText('tableMinimum'));

    act(() => {
      message = store().movePlayer(id, round.id, big.playerIds[0], small.id);
    });
    expect(message).toBeUndefined();
    const pods = tournament().rounds[0].pods;
    expect(pods.find((pod) => pod.id === small.id)!.playerIds).toContain(big.playerIds[0]);
    expect(pods.map((pod) => pod.playerIds.length).sort()).toEqual([3, 4]);

    act(() => {
      message = store().deleteLastRound(id);
    });
    expect(message).toBeUndefined();
    expect(tournament().rounds).toHaveLength(0);
    act(() => {
      message = store().deleteLastRound(id);
    });
    expect(message).toBe(errorText('noRounds'));
  });

  it('no deja quitar a un jugador que ya jugó ni generar rondas con menos de tres activos', async () => {
    const store = setup();
    let id = '';
    await act(async () => {
      id = (
        await store().createTournament({
          name: 'Pocos',
          format: 'Commander',
          plannedRounds: 2,
          isPublic: true,
          players: ['A', 'B', 'C'],
        })
      ).id;
    });
    const tournament = () => store().tournaments.find((item) => item.id === id)!;
    const [a, b, c] = tournament().players;
    let message: string | undefined;

    act(() => {
      store().togglePlayer(id, c.id);
    });
    await act(async () => {
      message = await store().generateRound(id);
    });
    expect(message).toBe(errorText('minimumPlayers'));

    act(() => {
      store().togglePlayer(id, c.id);
    });
    await act(async () => {
      message = await store().generateRound(id);
    });
    expect(message).toBeUndefined();

    act(() => {
      message = store().removePlayer(id, a.id);
    });
    expect(message).toBe(errorText('playerPlayed'));
    expect(tournament().players.map((player) => player.id)).toEqual([a.id, b.id, c.id]);

    // Renombrar respeta los nombres únicos.
    act(() => {
      message = store().renamePlayer(id, b.id, ' a ');
    });
    expect(message).toBe(errorText('nameTaken'));
    act(() => {
      message = store().renamePlayer(id, b.id, 'Beatriz');
    });
    expect(message).toBeUndefined();
    expect(tournament().players[1].name).toBe('Beatriz');
  });

  it('los avisos salen en el idioma de la interfaz', async () => {
    const store = setup();
    const id = store().tournaments[0].id;
    await act(async () => {
      await store().generateRound(id);
    });
    const round = store().tournaments[0].rounds[0];
    const previous = i18n.language;
    try {
      await act(async () => {
        await i18n.changeLanguage('en');
      });
      let message: string | undefined;
      act(() => {
        message = store().completeRound(id, round.id);
      });
      expect(message).toBe('Start the round first.');
    } finally {
      await act(async () => {
        await i18n.changeLanguage(previous);
      });
    }
  });
});
