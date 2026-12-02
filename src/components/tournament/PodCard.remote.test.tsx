import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TournamentContext, type TournamentStore } from '@/state/TournamentContext';
import type { PodSaveState } from '@/state/TournamentContext';
import { PodCard } from '@/components/tournament/PodCard';
import i18n from '@/i18n';

// Con Supabase, la mesa dice "guardada" solo cuando la base lo confirma.
vi.mock('@/lib/supabase/client', () => ({
  supabaseConfigured: true,
  loadSupabase: async () => null,
  hasStoredSession: () => false,
}));

const pod = { id: 'pod', number: 1, playerIds: ['a', 'b', 'c'] };
const names = { a: 'Ana', b: 'Bruno', c: 'Carla' };

describe('PodCard con Supabase', () => {
  it('espera la confirmación, ofrece reintentar si falla y se pliega al guardarse', () => {
    // Como el estado real: guardar deja la mesa "guardando" en el mismo paso.
    let state: PodSaveState | undefined;
    const savePod = vi.fn(() => {
      state = 'saving';
      return 'Guardado';
    });
    const card = () => (
      <TournamentContext.Provider
        value={{ savePod, podSaveState: () => state } as unknown as TournamentStore}
      >
        <PodCard tournamentId="t" roundId="r" pod={pod} names={names} readOnly={false} editable />
      </TournamentContext.Provider>
    );
    const view = render(card());
    fireEvent.click(screen.getByRole('radio', { name: 'Ana' }));
    fireEvent.click(screen.getByRole('button', { name: i18n.t('app.tournament.saveTable') }));
    view.rerender(card());
    expect(savePod).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText(i18n.t('app.tournament.saveStatus.saving')).length).toBeGreaterThan(
      0,
    );

    state = 'failed';
    view.rerender(card());
    expect(screen.getByRole('alert')).toHaveTextContent(i18n.t('app.tournament.saveStatus.failed'));
    fireEvent.click(
      screen.getByRole('button', { name: i18n.t('app.tournament.saveStatus.retry') }),
    );
    expect(savePod).toHaveBeenCalledTimes(2);

    view.rerender(card());
    state = undefined;
    view.rerender(card());
    expect(
      screen.getByRole('button', { name: i18n.t('app.tournament.editPod') }),
    ).toBeInTheDocument();
  });
});
