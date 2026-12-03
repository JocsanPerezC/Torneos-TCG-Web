import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TrialPage } from '@/features/trial/TrialPage';
import i18n from '@/i18n';

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);

describe('TrialPage', () => {
  it('crea el torneo, agrega jugadores, genera la ronda y finaliza solo con rondas cerradas', () => {
    render(
      <MemoryRouter>
        <TrialPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(t('landing.trial.tournamentName')), {
      target: { value: 'Liga de prueba' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.create') }));
    expect(screen.getByRole('heading', { level: 1, name: 'Liga de prueba' })).toBeInTheDocument();

    // Jugadores: uno por línea; los repetidos se ignoran.
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.tabs.players') }));
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.addPlayers') }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'Ana\nBruno\nCarla\nDiego\nana' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t('landing.trial.addPlayers') }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(t('landing.trial.playersAdded', { count: 4 }))).toBeInTheDocument();
    for (const name of ['Ana', 'Bruno', 'Carla', 'Diego'])
      expect(screen.getByText(name)).toBeInTheDocument();

    // Rondas: se genera la primera con una mesa de cuatro.
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.tabs.rounds') }));
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.generateRound') }));
    expect(screen.getByText(t('landing.trial.roundGenerated'))).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: t('app.common.round', { number: 1 }) }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('landing.trial.startRound') })).toBeEnabled();

    // Con la ronda abierta no se puede finalizar.
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.tabs.settings') }));
    expect(screen.getByRole('button', { name: t('landing.trial.finish') })).toBeDisabled();
  });

  it('avisa, sin romperse, si las mesas no alcanzan para todos los jugadores', () => {
    render(
      <MemoryRouter>
        <TrialPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText(t('landing.trial.tournamentName')), {
      target: { value: 'Mesa única' },
    });
    fireEvent.change(screen.getByLabelText(t('landing.trial.maxTables')), {
      target: { value: '1' },
    });
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.create') }));
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.tabs.players') }));
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.addPlayers') }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'A\nB\nC\nD\nE\nF' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t('landing.trial.addPlayers') }));

    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.tabs.rounds') }));
    fireEvent.click(screen.getByRole('button', { name: t('landing.trial.generateRound') }));
    expect(screen.getByText(t('app.tournament.errors.tooFewTables'))).toBeInTheDocument();
    expect(screen.getByText(t('landing.trial.noRounds'))).toBeInTheDocument();
  });
});
