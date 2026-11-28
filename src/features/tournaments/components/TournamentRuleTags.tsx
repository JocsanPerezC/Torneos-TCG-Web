import { Gauge } from 'lucide-react';
import { cleanRuleTags, isBracket } from '@/domain/tournamentRules';
import type { Tournament } from '@/domain/types';
import { ruleTagIcons } from '@/features/tournaments/components/ruleTagIcons';
import i18n from '@/i18n';

/** Bracket máximo y etiquetas del torneo; no muestra nada si no tiene ninguna. */
export function TournamentRuleTags({
  tournament,
}: {
  tournament: Pick<Tournament, 'maxBracket' | 'ruleTags'>;
}) {
  const bracket = isBracket(tournament.maxBracket) ? tournament.maxBracket : undefined;
  const tags = cleanRuleTags(tournament.ruleTags);
  if (!bracket && !tags.length) return null;
  return (
    <ul className="tournament-rule-tags" aria-label={i18n.t('app.tournamentRules.tagsLabel')}>
      {bracket && (
        <li className="tournament-rule-tags__bracket">
          <Gauge aria-hidden="true" />
          {i18n.t('app.tournamentRules.upTo', {
            bracket,
            name: i18n.t(`app.tournamentRules.names.${bracket}`),
          })}
        </li>
      )}
      {tags.map((tag) => {
        const Icon = ruleTagIcons[tag];
        return (
          <li key={tag}>
            <Icon aria-hidden="true" />
            {i18n.t(`app.tournamentRules.${tag}`)}
          </li>
        );
      })}
    </ul>
  );
}
