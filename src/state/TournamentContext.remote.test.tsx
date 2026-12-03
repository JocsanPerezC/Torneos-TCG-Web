import { act, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { AuthContext, type AuthStore } from '@/state/AuthContext';
import { TournamentProvider, useTournaments } from '@/state/TournamentContext';
import type { Pod, Tournament } from '@/domain/types';

// Con Supabase: el guardado de cada mesa se sigue hasta que la base lo confirma.
vi.mock('@/lib/supabase/client', () => ({
  supabaseConfigured: true,
  loadSupabase: async () => null,
  hasStoredSession: () => false,
}));

const pod: Pod = { id: 'pod', number: 1, playerIds: ['a', 'b', 'c'] };
const tournament: Tournament = {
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
  players: ['a', 'b', 'c'].map((id) => ({ id, name: id, active: true, tieBreaker: 0 })),
  rounds: [{ id: 'r1', number: 1, status: 'activa', seed: 1, pods: [pod] }],
  createdAt: '',
};

const persistPod = vi.fn();
const insertPlayers = vi.fn(async () => undefined);
vi.mock('@/data/tournamentRepository', () => ({
  loadOwnerTournaments: async () => [structuredClone(tournament)],
  loadAllTournaments: async () => [],
  persistPod: (...args: unknown[]) => persistPod(...args),
  insertPlayers: (...args: unknown[]) => insertPlayers(...(args as [])),
}));

const auth = { user: { id: 'owner' }, isSuperAdmin: false } as unknown as AuthStore;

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

const results = pod.playerIds.map((playerId, index) => ({
  playerId,
  points: index ? 0 : 3,
  kills: 0,
  outcome: index ? ('loss' as const) : ('win' as const),
}));

describe('TournamentProvider con Supabase', () => {
  it('marca la mesa como no guardada si falla, y el reintento quita el error', async () => {
    const store = setup();
    await waitFor(() => expect(store().ready).toBe(true));
    await waitFor(() => expect(store().tournaments).toHaveLength(1));

    let rejectFirst: (error: Error) => void = () => undefined;
    persistPod.mockImplementationOnce(() => new Promise((_, reject) => (rejectFirst = reject)));
    act(() => {
      store().savePod('liga', 'r1', 'pod', { ...pod, results });
    });
    expect(store().podSaveState('pod')).toBe('saving');
    await waitFor(() => expect(persistPod).toHaveBeenCalledTimes(1));

    await act(async () => rejectFirst(new Error('Sin conexión')));
    await waitFor(() => expect(store().podSaveState('pod')).toBe('failed'));
    expect(store().remoteError).toBe('Sin conexión');

    persistPod.mockResolvedValueOnce(undefined);
    act(() => {
      store().savePod('liga', 'r1', 'pod', { ...pod, results });
    });
    await waitFor(() => expect(store().podSaveState('pod')).toBeUndefined());
    expect(store().remoteError).toBeUndefined();
  });

  it('al agregar jugadores los guarda una sola vez y responde con los que agregó', async () => {
    const store = setup();
    await waitFor(() => expect(store().tournaments).toHaveLength(1));
    let result: ReturnType<ReturnType<typeof useTournaments>['addPlayers']> | undefined;
    act(() => {
      result = store().addPlayers('liga', ['Diego', 'a', 'Elena']);
    });
    expect(result).toMatchObject({ added: 2, duplicate: 'a' });
    await waitFor(() => expect(insertPlayers).toHaveBeenCalledTimes(1));
    expect(insertPlayers).toHaveBeenCalledWith(
      'liga',
      result!.addedIds.map((id) => expect.objectContaining({ id })),
    );
    expect(store().tournaments[0].players.map((player) => player.name)).toEqual([
      'a',
      'b',
      'c',
      'Diego',
      'Elena',
    ]);
  });
});
