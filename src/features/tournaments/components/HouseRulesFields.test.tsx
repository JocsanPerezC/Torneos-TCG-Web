import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  HouseRulesFields,
  type HouseRules,
} from '@/features/tournaments/components/HouseRulesFields';
import { TournamentRuleTags } from '@/features/tournaments/components/TournamentRuleTags';
import { cleanRuleTags, isBracket } from '@/domain/tournamentRules';
import { WIN_METHODS } from '@/domain/winMethods';
import i18n from '@/i18n';

const initial: HouseRules = {
  tracksKills: true,
  tracksFirstBlood: false,
  tracksWinMethod: false,
  winMethods: [...WIN_METHODS],
  maxBracket: 2,
  ruleTags: ['proxies'],
};

function Harness({ onRules }: { onRules: (rules: HouseRules) => void }) {
  const [rules, setRules] = useState(initial);
  return (
    <HouseRulesFields
      value={rules}
      onChange={(next) => {
        setRules(next);
        onRules(next);
      }}
    />
  );
}

describe('reglas del torneo', () => {
  it('valida brackets y limpia etiquetas', () => {
    expect(isBracket(5)).toBe(true);
    expect(isBracket(6)).toBe(false);
    expect(isBracket(null)).toBe(false);
    expect(cleanRuleTags(['mulligan', 'otra', 'proxies', 'proxies'])).toEqual([
      'proxies',
      'mulligan',
    ]);
  });

  it('el interruptor maestro apaga bracket y etiquetas y los recupera al encenderlo', () => {
    let latest = initial;
    render(<Harness onRules={(rules) => (latest = rules)} />);
    const master = screen.getByRole('switch', { name: new RegExp(i18n.t('app.houseRules.title')) });

    fireEvent.click(master);
    expect(latest).toMatchObject({ tracksKills: false, maxBracket: null, ruleTags: [] });
    expect(screen.queryByText(i18n.t('app.tournamentRules.bracket'))).not.toBeInTheDocument();

    fireEvent.click(master);
    expect(latest).toMatchObject({ tracksKills: true, maxBracket: 2, ruleTags: ['proxies'] });
  });

  it('muestra las etiquetas solo si el torneo tiene alguna', () => {
    const { container, rerender } = render(
      <TournamentRuleTags tournament={{ maxBracket: null, ruleTags: [] }} />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(<TournamentRuleTags tournament={{ maxBracket: 4, ruleTags: ['banlist'] }} />);
    expect(
      screen.getByText(
        i18n.t('app.tournamentRules.upTo', {
          bracket: 4,
          name: i18n.t('app.tournamentRules.names.4'),
        }),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(i18n.t('app.tournamentRules.banlist'))).toBeInTheDocument();
  });
});
