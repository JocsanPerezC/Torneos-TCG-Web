import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WIN_METHODS, enabledWinMethods } from '@/domain/winMethods';
import type { Pod } from '@/domain/types';
import {
  HouseRulesFields,
  type HouseRules,
} from '@/features/tournaments/components/HouseRulesFields';
import { PodCard } from '@/features/tournaments/components/PodCard';
import { ShowcaseTournamentProvider } from '@/features/showcase/providers';
import {
  podComplete,
  roundActive,
  roundCompleted,
  showcaseNames,
  showcaseTournament,
} from '@/features/showcase/fixtures';
import { ShowcaseSection, Variant } from '@/features/showcase/ShowcaseSection';
import { TournamentRuleTags } from '@/features/tournaments/components/TournamentRuleTags';

/** La mesa de ejemplo con la forma de victoria del ganador ya guardada. */
const podWithWinMethod: Pod = {
  ...podComplete,
  results: podComplete.results?.map((result) =>
    result.outcome === 'win' ? { ...result, winMethod: 'combo' } : result,
  ),
};

/** Reglas de la casa con los componentes reales: las mesas y el encabezado siguen a los interruptores. */
export function HouseRulesSection() {
  const { t } = useTranslation();
  const [rules, setRules] = useState<HouseRules>({
    tracksKills: true,
    tracksFirstBlood: true,
    tracksWinMethod: true,
    winMethods: [...WIN_METHODS],
    maxBracket: 3,
    ruleTags: ['banlist', 'mulligan'],
  });
  const winMethods = rules.tracksWinMethod ? enabledWinMethods(rules.winMethods) : [];
  // Remonta las mesas al cambiar las reglas, como al volver a abrir la ronda.
  const key = JSON.stringify(rules);

  return (
    <ShowcaseTournamentProvider>
      <ShowcaseSection
        id="house-rules"
        titleKey="app.showcase.houseRules"
        sources={[
          'HouseRulesFields, WinMethodField, PodCard · src/features/tournaments/components/',
          'winMethods · src/domain/winMethods.ts',
        ]}
      >
        <p className="showcase-note">{t('app.showcase.houseRulesNote')}</p>
        <div className="house-rules-mock">
          <Variant label={t('app.showcase.houseRulesForm')}>
            <section className="new-tournament-form__section">
              <h2>{t('app.createTournament.gameRules')}</h2>
              <p>{t('app.createTournament.gameRulesHelp')}</p>
              <HouseRulesFields value={rules} onChange={setRules} />
            </section>
          </Variant>
          <div className="grid gap-5">
            <Variant label={t('app.showcase.houseRulesTable')}>
              <PodCard
                key={key}
                tournamentId={showcaseTournament.id}
                roundId={roundActive.id}
                pod={podWithWinMethod}
                names={showcaseNames}
                readOnly={false}
                editable
                roundStartedAt={roundActive.startedAt}
                tracksKills={rules.tracksKills}
                tracksFirstBlood={rules.tracksFirstBlood}
                winMethods={winMethods}
              />
            </Variant>
            <Variant label={t('app.showcase.houseRulesSaved')}>
              <PodCard
                key={key}
                tournamentId={showcaseTournament.id}
                roundId={roundCompleted.id}
                pod={podWithWinMethod}
                names={showcaseNames}
                readOnly
                editable={false}
                roundStartedAt={roundCompleted.startedAt}
                tracksKills={rules.tracksKills}
                tracksFirstBlood={rules.tracksFirstBlood}
                winMethods={winMethods}
              />
            </Variant>
          </div>
        </div>
        <Variant label={t('app.showcase.tournamentRulesPreview')}>
          <header className="public-scoreboard__masthead">
            <p>{t('app.public.eyebrow')}</p>
            <h1>{showcaseTournament.name}</h1>
            <span>{showcaseTournament.format}</span>
            <TournamentRuleTags tournament={rules} />
          </header>
        </Variant>
      </ShowcaseSection>
    </ShowcaseTournamentProvider>
  );
}
