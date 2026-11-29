import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { AuthContext, type AuthStore } from '@/state/AuthContext';
import { TournamentProvider, useTournaments } from '@/state/TournamentContext';

// Modo demo: sin Supabase, los torneos viven en localStorage.
vi.mock('@/lib/supabase', () => ({
  supabaseConfigured: false,
  loadSupabase: async () => null,
  hasStoredSession: () => false,
}));

const storageKey = 'torneos-tcg.tournaments.v1';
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
});
