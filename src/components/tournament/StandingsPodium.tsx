import type { Standing } from '@/domain/types';
import { Avatar } from '@/components/ui/Avatar';
import i18n from '@/i18n';

/** Los tres primeros de la clasificación; lo usan Clasificación y la vista pública. */
export function StandingsPodium({
  rows,
  tracksKills,
  movedRankIds = [],
}: {
  rows: Standing[];
  tracksKills: boolean;
  movedRankIds?: string[];
}) {
  return (
    <ol className="standings-podium">
      {rows.slice(0, 3).map((row) => (
        <li
          className={`standings-podium__place standings-podium__place--${row.rank} ${
            movedRankIds.includes(row.player.id) ? 'standings-row--moved' : ''
          }`}
          key={row.player.id}
        >
          <span className="standings-podium__rank">#{row.rank}</span>
          <Avatar
            name={row.player.name}
            src={row.player.avatarUrl}
            className="standings-podium__avatar"
          />
          <strong>{row.player.name}</strong>
          <b>
            {row.points} <small>{i18n.t('app.common.points')}</small>
          </b>
          <em>
            {tracksKills && (
              <>
                {i18n.t('app.tournament.podiumKills', { count: row.kills })}
                {' · '}
              </>
            )}
            {i18n.t('app.tournament.podiumWinRate', { rate: Math.round(row.winRate) })}
          </em>
        </li>
      ))}
    </ol>
  );
}
